// Keeps the site's own files on the device, so a slow network cannot hold up opening it. Orders and people are never kept here: they always come live from the database.
// The page itself: the network gets 2.5 seconds, then the kept copy opens and the new one waits for the next opening. To upload a new version just raise ?v= in index.html as usual.
const BOX = 'site', LIB = 'https://cdn.jsdelivr.net/';
const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(u); return r; });
const refs = html => [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m => new URL(m[1], self.location).href);
async function keep(r) { // a page is kept only once every file it needs is kept
  const box = await caches.open(BOX), html = await r.clone().text(), need = refs(html);
  if (!need.length) return;
  await Promise.all(need.map(async u => { if (!await box.match(u)) await box.put(u, await get(u)); }));
  await box.put('/', r);
  for (const q of await box.keys()) { const u = new URL(q.url); if (u.search && !need.includes(u.href) && need.some(n => new URL(n).pathname === u.pathname)) await box.delete(q); }
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(get('/').then(keep)); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate') {
    if (u.origin !== location.origin || !/^\/(index\.html)?$/.test(u.pathname)) return;
    const net = get('/');
    e.waitUntil(net.then(r => keep(r.clone())).catch(() => { }));
    e.respondWith((async () => {
      const old = await (await caches.open(BOX)).match('/');
      if (!old) return net.then(r => r.clone());
      return Promise.race([net.then(r => r.clone()).catch(() => old), new Promise(ok => setTimeout(() => ok(old), 2500))]);
    })());
    return;
  }
  if (u.href.startsWith(LIB) || (u.origin === location.origin && u.search)) // a versioned file never changes
    e.respondWith(caches.open(BOX).then(b => b.match(q.url)).then(r => r || fetch(q)));
  else if (u.origin === location.origin && /\.(svg|png|webmanifest)$/.test(u.pathname))
    e.respondWith(caches.open(BOX).then(async b => {
      const old = await b.match(q.url), net = fetch(q).then(async r => { if (r.ok) await b.put(q.url, r.clone()); return r; });
      if (old) { e.waitUntil(net.catch(() => { })); return old; }
      return net;
    }));
});
