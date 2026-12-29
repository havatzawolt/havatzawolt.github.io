(() => {
'use strict';
const C = window.CFG;
const sb = supabase.createClient(C.url, C.key);
const $ = id => document.getElementById(id), app = $('app'), dlg = $('dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TZ = 'Asia/Jerusalem', DN = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const dow = d => new Date(d + 'T12:00:00Z').getUTCDay();
const dm = d => { const [, m, x] = d.split('-'); return +x + '.' + +m; };
const addDay = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const hm = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
const dl = t => hm(t) === '00:00' ? 'חצות, בלילה שבין שבת לראשון' : 'יום ' + new Date(t).toLocaleDateString('he-IL', { weekday: 'long', timeZone: TZ }).replace('יום ', '') + ' בשעה ' + hm(t);
let me = null, H = null, day = null, view = 'home', tab = 'orders', A = null, F = '', P = [], CF = null, DS = null, OFF = [], M = null, MD = '', sel = null, busy = false, sup = null;

function toast(m) { const t = $('toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 3500); }
const errText = e => /fetch|network/i.test(e?.message || '') ? 'אין חיבור לשרת. כדאי לבדוק אינטרנט ולנסות שוב' : e?.message || 'משהו השתבש, כדאי לנסות שוב';
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; }
const btn = (a, v, t, c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const sw = (a, v, on, l) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-a="${a}" data-v="${esc(v)}"></button>`;
const logo = () => `<img src="${esc(C.logo)}" alt="" width="42" height="42">`;
// Icons: Microsoft Fluent Emoji (MIT), kept in icons/.
const BG = { poultry: '#FFE8CC', meat: '#FFDFD9', pasta: '#FFF0C2', salad: '#DDF3D0', bowl: '#F6E7D3', coffee: '#E9E2FA', plate: '#D5F3FB' };
const tile = (f, c = '') => `<span class="ic ${c}" style="background:${BG[f]}"><img src="icons/${f}.svg" alt=""></span>`;
const icon = d => d.kind === 'veg' ? 'salad' : BG[d.kind] && d.kind !== 'meat' ? d.kind : /עוף|פרגי|כרע|שוק|שניצל/.test(d.dish || d.name) ? 'poultry' : 'meat';
const supIcon = l => l.some(d => d.kind === 'pasta') ? 'coffee' : l.length && l.every(d => d.kind === 'meat' || d.kind === 'veg') ? 'poultry' : 'plate';
function open(html, keep) {
  const f = keep && dlg.contains(document.activeElement) ? document.activeElement.dataset : null, y = keep ? dlg.scrollTop : 0;
  dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = y;
  if (f?.a) [...dlg.querySelectorAll('[data-a]')].find(b => b.dataset.a === f.a && b.dataset.v === f.v)?.focus({ preventScroll: true });
}
const close = () => { if (dlg.open) dlg.close(); sel = null; };
const X = '<button class="x" data-a="close" aria-label="סגירה">×</button>';

/* sign-in */
async function login() {
  app.innerHTML = `<div class="login"><div class="art"><img src="${esc(C.logo)}" alt="Havatzawolt"></div><div class="box"><h1>צהריים עד המתחם</h1><p class="mut">נכנסים פעם אחת ונשארים מחוברים</p><div id="g" style="min-height:44px"></div><p class="mut sm" id="gmsg" hidden></p></div></div>`;
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))), b => b.toString(16).padStart(2, '0')).join('');
  const fail = () => { const m = $('gmsg'); if (m) { m.hidden = false; m.textContent = 'כפתור הכניסה לא נטען. אם פתחת מתוך וואטסאפ, כדאי לפתוח את הקישור בדפדפן.'; } };
  const draw = () => {
    google.accounts.id.initialize({ client_id: C.google, nonce: hash, callback: async r => {
      const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token: r.credential, nonce: raw });
      if (error) toast(errText(error)); else start();
    } });
    google.accounts.id.renderButton($('g'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'he', width: 280 });
  };
  if (!C.google) { $('gmsg').hidden = false; $('gmsg').textContent = 'הכניסה עם גוגל תיפתח בקרוב.'; return; }
  if (window.google?.accounts) return draw();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = draw; s.onerror = fail; document.head.append(s);
}
async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return login();
  try { me = await rpc('app_me'); } catch (e) { app.innerHTML = `<div class="center"><h1>לא הצלחנו להתחבר</h1><p class="mut">${esc(errText(e))}</p>${btn('retry', '', 'ניסיון נוסף')}${btn('out', '', 'התנתקות', 'l')}</div>`; return; }
  if (!me.registered) { app.innerHTML = `<div class="center"><form id="reg" style="display:grid;gap:16px;width:min(340px,86vw)"><h1>נעים להכיר</h1><label class="fl" for="nm">שם מלא<input id="nm" autocomplete="name" maxlength="60" required></label><button class="btn f">המשך</button></form>${btn('out', '', 'התנתקות', 'l s')}</div>`; return; }
  if (me.status !== 'approved') { app.innerHTML = `<div class="center"><h1>${me.status === 'pending' ? 'הבקשה נשלחה לסגל' : 'אין לך גישה למערכת'}</h1><p class="mut">${me.status === 'pending' ? 'אחרי האישור אפשר להזמין. הדף מתעדכן כשחוזרים אליו.' : 'אם זו טעות, כדאי לפנות לסגל.'}</p>${me.status === 'pending' ? btn('retry', '', 'בדיקה אם אושר') : ''}${btn('out', '', 'התנתקות', 'l')}</div>`; return; }
  load();
}
async function load() {
  try {
    if (view === 'home') { [H, OFF] = await Promise.all([rpc('app_home'), rpc('app_off')]); if (!H.days.some(d => d.day === day)) day = (H.days.find(d => d.open && !d.order) || H.days.find(d => d.open) || H.days.find(d => d.day >= H.today) || H.days[4]).day; }
    else if (tab === 'orders') { [CF, DS, OFF] = await Promise.all([rpc('admin_config'), rpc('admin_week'), rpc('app_off')]); if (!DS.days.some(d => d.day === A?.day)) A = DS.days.find(d => d.open) || DS.days.find(d => d.day >= CF.today) || DS.days[4]; A = await rpc('admin_day', { p_day: A.day }); }
    else if (tab === 'people') P = await rpc('admin_people');
    else { [CF, DS, OFF] = await Promise.all([rpc('admin_config'), rpc('admin_week'), rpc('app_off')]); if (!DS.days.some(d => d.day === MD && d.day >= CF.today)) MD = ''; M = MD && tab === 'menu' ? await rpc('admin_day', { p_day: MD }) : null; }
    draw();
  } catch (e) { if (/הרשאה/.test(e.message || '')) { view = 'home'; return start(); } toast(errText(e)); if (!H) app.innerHTML = `<div class="center"><h1>הדף לא נטען</h1>${btn('retry', '', 'ניסיון נוסף')}</div>`; }
}
const topbar = () => `<div class="top"><div class="in ${view === 'home' ? '' : 'wide'}">${logo()}${me.role === 'admin' ? `<button data-a="view" data-v="home" class="${view === 'home' ? 'on' : ''}">הזמנה</button><button data-a="view" data-v="admin" class="${view === 'admin' ? 'on' : ''}">ניהול</button>` : ''}<button data-a="out">התנתקות</button></div></div>`;
const late = d => new Date(d.deadline) <= new Date();
const chip = (d, on, open, extra, has) => `<button class="day ${has ? 'has' : ''}" data-a="day" data-v="${d}" aria-pressed="${on}">${DN[dow(d)]}<b>${dm(d)}</b><span class="tag ${open ? 'k' : 'r'}">${open ? 'פתוח' : 'סגור'}</span>${extra ? `<small>${extra}</small>` : ''}</button>`;
function draw() {
  const a = document.activeElement?.id, c = document.activeElement?.selectionStart, dx = app.querySelector('.days')?.scrollLeft;
  app.innerHTML = topbar() + `<main class="in ${view === 'home' ? '' : 'wide'}">${view === 'home' ? home() : admin()}</main>`;
  if (dx) app.querySelector('.days')?.scrollTo(dx, 0);
  if (a && $(a)) { $(a).focus(); try { $(a).setSelectionRange(c, c); } catch (e) { } }
}

/* ordering: first the supplier, then the dish */

const sups = () => [...new Map(H.dishes.map(x => [x.supplier_id, x.supplier]))].map(([id, name]) => ({ id, name }));
const today = () => H.days.find(x => x.day === day);
const isOff = (d, s, g, i) => OFF.some(b => b.s === s && b.g === g && b.i === i && (b.day === null || b.day === d));
const left = (x, g, days) => sel?.person ? g.items : g.items.filter(i => !days.some(d => isOff(d, x.supplier_id, g.name, i)));
const dishOff = (x, d) => d.no_dishes.includes(x.id) || x.options.some(g => g.min && g.items.every(i => isOff(d.day, x.supplier_id, g.name, i)));
const allOpts = s => Object.values(CF.dishes.filter(d => d.supplier_id === s).flatMap(d => d.options).reduce((m, g) => { m[g.name] ||= { name: g.name, items: [] }; g.items.forEach(i => m[g.name].items.includes(i) || m[g.name].items.push(i)); return m; }, {}));
// A supplier whose dishes are all trays (Eco) is ordered on one screen: pick the main, then the sides.
const tray = (src, s) => { const l = src.dishes.filter(d => d.supplier_id === s && d.active !== false); return l.length > 1 && l.every(d => d.kind === 'meat' || d.kind === 'veg') ? l : null; };
const main = l => l.every(d => d.kind === 'meat') ? 'מנה בשרית' : 'מנה';
const NOSUP = 'ספק סגור להזמנות ביום זה', NODISH = 'המנה אינה זמינה';
const card = (a, v, ic, name, sub, off) => `<button class="pick ${off ? 'off' : ''}" style="background:${BG[ic]}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}><img src="icons/${ic}.svg" alt=""><span class="g"><h2>${esc(name)}</h2>${sub ? `<span class="mut">${esc(sub)}</span>` : ''}${off ? `<span class="tag r">${off}</span>` : ''}</span></button>`;
const supCards = a => `<div class="dishes">${sups().map(s => { const l = H.dishes.filter(x => x.supplier_id === s.id); return card(a, s.id, supIcon(l), s.name, tray(H, s.id) ? [main(l), ...new Set(l.flatMap(x => x.options.map(g => g.name)))].join(', ') : l.map(x => x.name).join(', '), today().no_suppliers.includes(s.id) && NOSUP); }).join('') || '<p class="mut">אין כרגע מנות פתוחות.</p>'}</div>`;
const dishCards = s => `<div class="dishes">${H.dishes.filter(x => x.supplier_id === s).map(x => card('dish', x.id, icon(x), x.name, x.description, dishOff(x, today()) && NODISH)).join('')}</div>`;
const step = (s, a) => { const x = sups().find(y => y.id === s); return x && !today().no_suppliers.includes(s) ? `<div class="row"><h2 class="g">${esc(x.name)}</h2>${btn(a, '', 'חזרה לספקים', 'l s')}</div>${dishCards(s)}` : `<h2>בא לי לאכול</h2>${supCards(a)}`; };

const note = (d, o) => { const bad = (o.prefs || '').split(/, | · /).filter(i => OFF.some(b => b.s === o.supplier_id && b.i === i && (b.day === null || b.day === d.day))), m = d.no_suppliers.includes(o.supplier_id) ? NOSUP : d.no_dishes.includes(o.dish_id) || (o.gone && d.open) ? NODISH : bad.length ? 'לא זמין ביום זה: ' + esc(bad.join(', ')) : d.open && o.missing ? 'לא נבחרו העדפות למנה' : ''; return m ? `<p class="tag r" style="white-space:normal;border-radius:12px;margin-top:6px">${m}.${d.open ? ' כדאי להחליף מנה.' : ' כדאי לפנות לסגל.'}</p>` : ''; };
function home() {
  const d = H.days.find(x => x.day === day), first = esc(H.name.split(' ')[0]);
  if (!d) return `<h1>היי ${first}</h1><p class="mut">אין כרגע ימים פתוחים להזמנה.</p>`;
  const over = H.today > H.days[H.days.length - 1].day, o = d.order, name = d.day === H.today ? 'היום' : 'ביום ' + DN[dow(d.day)];
  const body = o ? `<section class="card order" style="background:linear-gradient(to left,#fff 50%,${BG[icon(o)]})"><img src="icons/${icon(o)}.svg" alt=""><div class="t"><span class="tag k">הוזמן</span><h2>${esc(o.dish)}</h2>${o.prefs ? `<p>${esc(o.prefs)}</p>` : ''}<p class="mut">${esc(o.supplier)}, מגיע ב-${H.arrival}</p>${note(d, o)}${d.open ? `<div class="row" style="margin-top:10px">${btn('swap', '', 'החלפת מנה', 'l s')}${btn('cancel', d.day, 'ביטול', 'r s')}</div>` : ''}</div></section>`
    : d.open ? step(sup, 'sup')
      : `<section class="card empty"><img src="icons/plate.svg" alt=""><h2>${over ? 'השבוע נגמר' : 'היום סגור להזמנות'}</h2><p class="mut">${over ? 'ההזמנות לשבוע הבא עוד לא נפתחו.' : 'לא רשומה לך הזמנה.'}</p></section>`;
  return `<div class="hero"><div><p>היי ${first}</p><h1>${o ? 'הצהריים שלך ' + name : 'מה אוכלים ' + name + '?'}</h1></div><img src="icons/plate.svg" alt=""></div>
  <div class="days" role="group" aria-label="בחירת יום">${H.days.map(x => chip(x.day, x.day === day, x.open, x.order ? `<img src="icons/${icon(x.order)}.svg" alt="">${esc(x.order.dish)}` : '', x.order)).join('')}</div>
  ${body}${d.open ? `<p class="mut sm">${late(d) ? 'היום פתוח להזמנות עד שהסגל יסגור אותו' : 'אפשר להזמין ולשנות עד ' + dl(d.deadline)}.</p>` : ''}`;
}
const pickTitle = g => `בחר ${g.name}` + (g.max === 1 ? '' : g.min === g.max ? ` (${g.max})` : ` (עד ${g.max})`);
const ready = x => sel.dish && x.options.every(g => (sel.ch[g.name] || []).length >= Math.min(g.min, left(x, g, sel.days).length));
const groups = x => x.options.map((g, i) => { const c = sel.ch[g.name] || [], ok = left(x, g, sel.days); return `<div><h3>${esc(pickTitle(g))}</h3>${ok.length < g.min ? `<p class="mut sm">נשארו ${ok.length}, מספיק לבחור אותן.</p>` : ''}<div class="picks" role="group" aria-label="${esc(g.name)}">${g.items.map((it, j) => { const on = c.includes(it), no = !ok.includes(it); return `<button data-a="pref" data-v="${i}|${j}" aria-pressed="${on}" ${no || (!on && g.max > 1 && c.length >= g.max) ? 'disabled' : ''}>${esc(it)}${no ? ' · לא זמין' : ''}</button>`; }).join('')}</div></div>`; }).join('');
const selDish = () => { const src = sel.person ? CF : H; return src.dishes.find(y => y.id === sel.dish) || tray(src, sel.sup)[0]; };
const mains = () => { const l = sel.sup && tray(sel.person ? CF : H, sel.sup); return l ? `<div><h3>בחר ${main(l)}</h3><div class="picks" role="group" aria-label="${main(l)}">${l.map(d => { const off = !sel.person && H.days.some(y => sel.days.includes(y.day) && dishOff(d, y)); return `<button data-a="main" data-v="${d.id}" aria-pressed="${d.id === sel.dish}" ${off ? 'disabled' : ''}>${esc(d.name)}${off ? ' · ' + NODISH : ''}</button>`; }).join('')}</div></div>` : ''; };
function dishDlg(keep) {
  const x = selDish(), n = sel.days.length, name = sel.sup ? x.supplier : x.name, picks = mains() + groups(x), ic = sel.sup && !sel.dish ? 'poultry' : icon(x);
  if (sel.person) return open(`${X}<div class="pad"><div><h1>${esc(name)}</h1><p class="mut">${esc(A.people.find(p => p.id === sel.person).name)}, יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${picks}<button class="btn f" data-a="msave" ${ready(x) ? '' : 'disabled'}>שמירה</button></div>`, keep);
  const days = H.days.filter(y => y.open), off = y => y.no_suppliers.includes(x.supplier_id) || (sel.dish && dishOff(x, y)) || (!sel.days.includes(y.day) && x.options.some(g => (sel.ch[g.name] || []).some(i => isOff(y.day, x.supplier_id, g.name, i))));
  open(`${X}<div class="band" style="background:${BG[ic]}"><img src="icons/${ic}.svg" alt=""></div><div class="pad"><div><h1>${esc(name)}</h1><p class="mut">${sel.sup ? '' : esc(x.supplier) + ' · '}${esc(x.description)}</p></div>${picks}
  <div><h3 style="margin-bottom:8px">לאילו ימים?</h3><div class="chips">${days.map(y => `<button data-a="pick" data-v="${y.day}" aria-pressed="${sel.days.includes(y.day)}" ${off(y) ? 'disabled' : ''}>${DN[dow(y.day)]} ${dm(y.day)}${off(y) ? ' · לא זמין' : y.order && y.day !== day ? ' · יש הזמנה' : ''}</button>`).join('')}</div></div>
  <p class="mut sm">ביום שיש בו הזמנה לא לוקחים פתק.</p><button class="btn f" data-a="order" ${n && ready(x) ? '' : 'disabled'}>${!sel.dish ? 'קודם בוחרים מנה' : !ready(x) ? 'קודם בוחרים העדפות' : n > 1 ? `הזמנה ל-${n} ימים` : 'הזמנה'}</button></div>`, keep);
}

/* admin */
const LS = l => l.map(x => x.dish + '|' + (x.prefs || '') + ':' + x.qty).sort().join();
function admin() {
  const t = `<div class="tabs" role="group" aria-label="ניהול">${[['orders', 'הזמנות'], ['people', 'נרשמים'], ['menu', 'תפריט'], ['settings', 'הגדרות']].map(([v, n]) => `<button data-a="tab" data-v="${v}" aria-pressed="${tab === v}">${n}</button>`).join('')}</div>`;
  const h = { orders: ['הזמנות', 'plate'], people: ['נרשמים', 'coffee'], menu: ['תפריט', 'pasta'], settings: ['הגדרות', 'bowl'] }[tab];
  return `<div class="hero"><div><p>ניהול</p><h1>${h[0]}</h1></div><img src="icons/${h[1]}.svg" alt=""></div>` + t + { orders, people, menu, settings }[tab]();
}
const bar = (n, max) => `<span class="bar"><i style="width:${max ? Math.round(n / max * 100) : 0}%"></i></span>`;
// Orders of one supplier (id) or everyone (0): totals first, names below with a search, so it stays usable with hundreds of people.
function listDlg(id) {
  const s = A.suppliers.find(x => x.id === id), who = A.people.filter(p => !s || p.supplier === s.name), sum = l => Object.entries(l.reduce((m, [k, n]) => { m[k] = (m[k] || 0) + n; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const rows = l => { const top = l[0]?.[1]; return l.map(([k, n]) => `<div class="stat"><span>${esc(k)}</span>${bar(n, top)}<b>${n}</b></div>`).join(''); };
  const part = s ? `<div><h3>לפי מנה</h3>${rows(sum(s.lines.map(l => [l.dish, l.qty])))}</div>` + (x => x.length ? `<div><h3>לפי תוספות ואפשרויות</h3>${rows(x)}</div>` : '')(sum(s.lines.flatMap(l => (l.prefs || '').split(/, | · /).filter(Boolean).map(i => [i, l.qty])))) : '';
  const list = who.sort((a, b) => !!b.dish - !!a.dish || a.name.localeCompare(b.name, 'he'));
  open(`${X}<div class="pad"><div><h2>${s ? 'הזמנות מ' + esc(s.name) : 'מי הזמין'}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${part}<label class="fl" for="dq">חיפוש לפי שם או מנה<input id="dq" type="search"></label><div class="list" id="dl">${list.map(p => `<button data-a="person" data-v="${p.id}"><span class="g">${esc(p.name)}</span>${p.dish ? `<span class="got"><b>${esc(p.dish)}</b>${p.prefs ? `<span class="mut sm">${esc(p.prefs)}</span>` : ''}</span>` : '<span class="mut sm">לא הזמין</span>'}</button>`).join('')}</div></div>`);
}
function orders() {
  const got = A.people.filter(p => p.dish).length, all = A.people.length;
  return `<div class="days">${DS.days.map(d => `<div class="dayc">${chip(d.day, d.day === A.day, d.open, d.n === 1 ? 'הזמנה אחת' : d.n + ' הזמנות', 0)}${d.day >= CF.today ? `<button class="btn s ${d.open ? 'r' : 'ok'}" data-a="dayclose" data-v="${d.day}|${d.open ? 1 : ''}" aria-label="${d.open ? 'סגירת' : 'פתיחת'} יום ${DN[dow(d.day)]}">${d.open ? 'סגירה' : 'פתיחה'}</button>` : ''}</div>`).join('')}</div>
  <div><button class="btn l f" data-a="week" ${DS.next ? '' : 'disabled'}>פתיחת הזמנות לשבוע הבא</button>${DS.next ? '' : '<p class="mut sm" style="margin-top:6px">הכפתור ייפתח כשהשבוע ייגמר, מיום שישי.</p>'}</div>
  <div class="row wrap"><h1 class="g" style="flex-basis:auto;min-width:max-content">יום ${DN[dow(A.day)]} ${dm(A.day)}</h1><span class="tag ${A.open ? 'k' : 'r'}">${!A.open ? 'סגור' : late(A) ? 'פתוח עד סגירה ידנית' : 'פתוח עד ' + dl(A.deadline)}</span></div>
  <section class="card"><div class="row"><h2 class="g">${got} מתוך ${all} הזמינו</h2>${btn('list', 0, 'הצג שמות', 'l s')}</div>${bar(got, all)}</section>
  <div class="cols">${A.suppliers.map(s => { const n = s.lines.reduce((q, l) => q + l.qty, 0), ch = s.last && LS(s.last.lines) !== LS(s.lines); return `<section class="card"><div class="row">${tile(supIcon(CF.dishes.filter(d => d.supplier_id === s.id)))}<h2 class="g">${esc(s.name)}</h2><span class="big">${n}</span></div>
    ${s.last && !A.open ? `<p class="tag ${ch ? 'r' : 'k'}" style="white-space:normal;border-radius:12px">${ch ? (n ? 'ההזמנות השתנו מאז שנוצר המסמך ב-' : 'אין יותר הזמנות. קיים מסמך קודם מ-') : 'המסמך נוצר ב-'}${dm(new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(s.last.at)))} ${hm(s.last.at)}</p>` : ''}
    <div class="row"><button class="btn g" data-a="make" data-v="${s.id}" ${n && !A.open ? '' : 'disabled'}>צור הזמנה</button><button class="btn l g" data-a="list" data-v="${s.id}" ${n ? '' : 'disabled'}>הצג הזמנות</button></div>${n && A.open ? '<p class="mut sm">אפשר ליצור הזמנה אחרי שהיום נסגר.</p>' : ''}</section>`; }).join('')}</div>`;
}
function people() {
  const f = F.trim(), pend = P.filter(p => p.status === 'pending'), rest = P.filter(p => p.status !== 'pending' && (!f || p.name.includes(f) || p.email.includes(f.toLowerCase())));
  return `<h2>${P.filter(p => p.status === 'approved').length} רשומים</h2>${pend.length ? `<section class="card"><h2>${pend.length} מחכים לאישור</h2><div class="list">${pend.map(p => `<div class="wrap"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span>${btn('approve', p.id, 'אישור', 's')}${btn('reject', p.id, 'דחייה', 'r s')}</div>`).join('')}</div></section>` : ''}
  <section class="card"><label class="fl" for="q">חיפוש לפי שם או מייל<input id="q" type="search" value="${esc(F)}"></label><div class="list">${rest.map(p => `<button data-a="edit" data-v="${p.id}"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span><span class="tag ${p.status === 'blocked' ? 'r' : p.role === 'admin' ? 'c' : ''}">${p.status === 'blocked' ? 'חסום' : p.role === 'admin' ? 'מנהל' : 'חניך'}</span></button>`).join('') || '<p class="mut">אין שמות להצגה.</p>'}</div></section>`;
}
function menu() {
  const per = MD && M, days = DS.days.filter(d => d.day >= CF.today);
  const line = (name, on, v, x = {}) => `<div class="${on ? '' : 'na'}">${x.edit ? `<button class="g nm" data-a="dishedit" data-v="${x.edit}" aria-label="עריכת ${esc(name)}">${esc(name)}<small>עריכה</small></button>` : `<span class="g">${esc(name)}</span>`}<span class="st">${x.gen ? 'לא זמין בכל הימים' : on ? 'זמין' : 'לא זמין'}</span>${x.gen ? '' : sw('avail', JSON.stringify(v), on, name + ' זמין')}</div>`;
  return `<div class="chips" role="group" aria-label="לאילו ימים"><button data-a="mday" data-v="" aria-pressed="${!MD}">כל הימים</button>${days.map(d => `<button data-a="mday" data-v="${d.day}" aria-pressed="${MD === d.day}">${DN[dow(d.day)]} ${dm(d.day)}</button>`).join('')}</div>
  <p class="mut sm">${MD ? 'השינויים כאן חלים רק על יום ' + DN[dow(MD)] + ' ' + dm(MD) + '.' : 'השינויים כאן חלים על כל הימים.'} הזמנות שכבר נרשמו לא מתבטלות.</p>
  <div class="cols">${CF.suppliers.map(s => { const l = CF.dishes.filter(d => d.supplier_id === s.id), ps = per && M.suppliers.find(x => x.id === s.id), son = per ? s.active && !ps?.blocked : s.active;
    return `<section class="card menu"><div class="row">${tile(supIcon(l))}<h2 class="g">${esc(s.name)}</h2><span class="st">${son ? 'זמין' : 'לא זמין'}</span>${per && !s.active ? '' : sw('avail', JSON.stringify(['s', s.id, !son]), son, s.name + ' זמין')}</div>
    <div class="list ${son ? '' : 'dim'}"><h3>${l.length && l.every(d => d.kind === 'meat') ? 'מנות בשריות' : 'מנות'}</h3>${l.map(d => { const on = d.active && !(per && ps?.dishes.find(x => x.id === d.id)?.blocked); return line(d.name, on, ['d', d.id, !on], { edit: d.id, gen: per && !d.active }); }).join('')}
    ${allOpts(s.id).map(g => `<h3>${esc(g.name)}</h3>` + g.items.map(i => { const gen = isOff(null, s.id, g.name, i), on = !isOff(MD || null, s.id, g.name, i); return line(i, on, ['o', s.id, !on, g.name, i], { gen: per && gen }); }).join('')).join('')}</div>${btn('dishnew', s.id, 'מנה חדשה', 'l s')}</section>`; }).join('')}</div>
  <div>${btn('supnew', '', 'ספק חדש', 'l s')}</div>`;
}
function settings() {
  const c = CF;
  return `<section class="card">
  <label class="fl" for="cut">שעת סגירה, ערב לפני, ימי שני עד חמישי<input id="cut" type="time" value="${c.cutoff}"></label>
  <label class="fl" for="sun">הזמנות ליום ראשון נסגרות במוצאי שבת בשעה<input id="sun" type="time" value="${DS.sunday_cutoff}"></label>
  <label class="fl" for="arr">שעת הגעה למתחם<input id="arr" type="time" value="${c.arrival}"></label>${btn('ssave', '', 'שמירה', 'f')}</section>`;
}
const KIND = { meat: 'מגש בשרי', veg: 'מגש צמחוני', pasta: 'פסטה', salad: 'סלט', bowl: 'קערה' };
const optRow = (g = { name: '', min: 1, max: 1, items: [] }) => `<fieldset class="opt"><label class="fl">שם ההעדפה<input class="on" maxlength="40" required placeholder="רוטב" value="${esc(g.name)}"></label><label class="fl">אפשרויות, עם פסיק ביניהן<input class="oi" required value="${esc(g.items.join(', '))}"></label><div class="row"><label class="fl g">לפחות<input class="ol" type="number" min="0" max="40" required value="${g.min}"></label><label class="fl g">לכל היותר<input class="oh" type="number" min="1" max="40" required value="${g.max}"></label></div><button type="button" class="btn r s" data-a="optdel">הסרת ההעדפה</button></fieldset>`;
const readOpts = f => [...f.querySelectorAll('.opt')].map(o => ({ name: o.querySelector('.on').value, items: o.querySelector('.oi').value.split(',').map(x => x.trim()).filter(Boolean), min: +o.querySelector('.ol').value, max: +o.querySelector('.oh').value }));
const dishForm = d => open(`${X}<form class="pad" id="dform" data-id="${d.id || ''}" data-s="${d.supplier_id}" data-on="${d.active}"><h2>${d.id ? 'עריכת מנה' : 'מנה חדשה'}</h2><label class="fl" for="dn">שם<input id="dn" required minlength="2" maxlength="60" value="${esc(d.name)}"></label><label class="fl" for="dd">תיאור<input id="dd" maxlength="160" value="${esc(d.description)}"></label><label class="fl" for="dk">איור<select id="dk">${Object.entries(KIND).map(([k, n]) => `<option value="${k}" ${d.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><h3>העדפות במנה</h3><div id="opts" style="display:grid;gap:14px">${d.options.map(optRow).join('')}</div><button type="button" class="btn l" data-a="optadd">הוספת העדפה</button><button class="btn f">שמירה</button></form>`);

/* The order document: drawn on a canvas so Hebrew always renders, then wrapped as an A4 file. */
async function makePdf(o) {
  await document.fonts.ready; const W = 1240, Hh = 1754, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = Hh;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#111'; g.direction = 'rtl'; g.textAlign = 'right';
  const T = (s, x, y, z, w = 400) => { g.font = `${w} ${z}px Rubik, Arial, sans-serif`; g.fillText(s, x, y); }, R = W - 110;
  const total = o.lines.reduce((s, l) => s + l.qty, 0);
  T('הזמנת צהריים', R, 190, 76, 700); T('ספק: ' + o.supplier, R, 290, 46);
  T(`יום ${DN[dow(o.day)]}, ${dm(o.day)}.${o.day.slice(0, 4)}`, R, 360, 46); T('שעת הגעה: ' + o.arrival, R, 430, 46);
  const jpgs = [], flush = async () => jpgs.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .92))).arrayBuffer()));
  const wrap = (s, z, w) => { g.font = `${w} ${z}px Rubik, Arial, sans-serif`; const out = []; let cur = ''; for (const x of s.split(' ')) { const nx = cur ? cur + ' ' + x : x; if (cur && g.measureText(nx).width > 850) { out.push(cur); cur = x; } else cur = nx; } return [...out, cur]; };
  const head = y => { g.fillRect(110, y, W - 220, 4); g.textAlign = 'right'; T('מנה', R, y + 60, 36); g.textAlign = 'left'; T('כמות', 110, y + 60, 36); return y + 82; };
  let y = head(490);
  for (const l of [...o.lines, { dish: 'סך הכול', qty: total, sum: 1 }]) {
    const a = wrap(l.dish, 46, l.sum ? 700 : 600), b = l.prefs ? wrap(l.prefs, 36, 400) : [], h = 34 + a.length * 56 + b.length * 46;
    if (y + h > Hh - 90) { await flush(); g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#111'; g.textAlign = 'right'; T(`הזמנת צהריים, ${o.supplier}, ${dm(o.day)}, המשך`, R, 120, 40, 600); y = head(160); }
    g.fillRect(110, y, W - 220, l.sum ? 4 : 1.5); g.textAlign = 'left'; T(String(l.qty), 110, y + 62, 54, 700); g.textAlign = 'right'; let q = y + 58;
    for (const s of a) { T(s, R, q, 46, l.sum ? 700 : 600); q += 56; } q -= 8; for (const s of b) { T(s, R, q, 36); q += 46; } y += h;
  }
  await flush();
  const E = new TextEncoder(), parts = [], off = []; let n = 0; const put = x => { const b = typeof x === 'string' ? E.encode(x) : x; parts.push(b); n += b.length; };
  const obj = (i, s) => { off[i] = n; put(`${i} 0 obj\n${s}\nendobj\n`); }, cs = 'q 595 0 0 842 0 0 cm /I Do Q', N = 3 + jpgs.length * 2;
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Kids[${jpgs.map((_, i) => 4 + i * 2 + ' 0 R').join(' ')}]/Count ${jpgs.length}>>`); obj(3, `<</Length ${cs.length}>>\nstream\n${cs}\nendstream`);
  jpgs.forEach((jpg, i) => {
    const k = 4 + i * 2; obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents 3 0 R>>`);
    off[k + 1] = n; put(`${k + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${Hh}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); put(jpg); put('\nendstream\nendobj\n');
  });
  const x = n; put(`xref\n0 ${N + 1}\n0000000000 65535 f \n` + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${N + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new File(parts, `הזמנה ${o.supplier} ${dm(o.day)}.pdf`, { type: 'application/pdf' });
}
let file = null;
const save = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

const ACT = {
  retry: () => start(), async out() { await sb.auth.signOut(); me = H = A = null; view = 'home'; P = []; close(); login(); }, close,
  view(v) { view = v; F = ''; sup = null; return load(); }, tab(v) { tab = v; F = ''; return load(); },
  day(v) { if (view === 'home') { day = v; draw(); } else { A.day = v; return load(); } },
  dish(v) { const d = today(), x = H.dishes.find(y => y.id === +v); sel = { dish: +v, days: d?.open && !d.no_suppliers.includes(x.supplier_id) && !dishOff(x, d) ? [day] : [], ch: {} }; dishDlg(); }, pick(v) { sel.days = sel.days.includes(v) ? sel.days.filter(x => x !== v) : [...sel.days, v]; dishDlg(true); },
  pref(v) { const [i, j] = v.split('|'), g = selDish().options[i], it = g.items[j], c = sel.ch[g.name] || []; sel.ch[g.name] = c.includes(it) ? c.filter(x => x !== it) : g.max === 1 ? [it] : [...c, it]; dishDlg(true); },
  main(v) { sel.dish = +v; const x = selDish(); sel.ch = Object.fromEntries(x.options.map(g => [g.name, (sel.ch[g.name] || []).filter(i => g.items.includes(i))])); dishDlg(true); },
  tray(s) { sel = { sup: s, dish: null, days: today()?.open ? [day] : [], ch: {} }; dishDlg(); },
  sup(v) { if (tray(H, +v)) return ACT.tray(+v); sup = +v || null; draw(); scrollTo(0, 0); },
  swap(v) { if (tray(H, +v)) return ACT.tray(+v); open(`${X}<div class="pad"><h1>החלפת מנה</h1>${step(+v || null, 'swap')}</div>`); },
  async order() {
    const n = sel.days.length, d = sel.days[0], x = selDish(), ic = icon(x), pr = x.options.flatMap(g => g.items.filter(i => (sel.ch[g.name] || []).includes(i))).join(', ');
    await rpc('app_order', { p_days: sel.days, p_dish: sel.dish, p_choices: sel.ch }); close(); sup = null; if (!sel) day = d; await load();
    open(`<div class="done" style="background:${BG[ic]}"><span class="pop"><img src="icons/${ic}.svg" alt=""><i>✓</i></span></div><div class="pad" style="text-align:center"><div><h1>ההזמנה נקלטה</h1><p><b>${esc(x.name)}</b>${pr ? ', ' + esc(pr) : ''}</p><p class="mut">${n > 1 ? n + ' ימים' : 'יום ' + DN[dow(d)] + ' ' + dm(d)}, מגיע ב-${H.arrival}</p></div>${btn('close', '', 'מעולה', 'f')}</div>`);
  },
  cancel(v) { open(`<div class="pad"><h2>לבטל את ההזמנה ליום ${DN[dow(v)]}?</h2><p class="mut">אפשר להזמין שוב עד הסגירה.</p>${btn('docancel', v, 'ביטול ההזמנה', 'r f')}${btn('close', '', 'להשאיר', 'l f')}</div>`); },
  async docancel(v) { await rpc('app_cancel', { p_day: v }); close(); await load(); toast('ההזמנה בוטלה'); },
  person(v) { const p = A.people.find(x => x.id === v); if (A.day < CF.today) return toast('אי אפשר לשנות יום שעבר'); open(`${X}<div class="pad"><div><h2>${esc(p.name)}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${CF.suppliers.filter(s => s.active).map(s => `<h3>${esc(s.name)}</h3>` + (tray(CF, s.id) ? btn('mtray', v + '|' + s.id, p.supplier === s.name ? esc(p.dish) + ' · נבחר' : 'בחירת ' + main(tray(CF, s.id)), 'l f') : CF.dishes.filter(d => d.active && d.supplier_id === s.id).map(d => btn('mdish', v + '|' + d.id, esc(d.name) + (d.id === p.dish_id ? ' · נבחר' : ''), 'l f')).join(''))).join('')}${p.dish ? btn('setorder', v + '|', 'ביטול ההזמנה', 'r f') : ''}</div>`); },
  mtray(v) { const [p, s] = v.split('|'); sel = { person: p, sup: +s, dish: null, days: [], ch: {} }; dishDlg(); },
  mdish(v) { const [p, d] = v.split('|'); sel = { person: p, dish: +d, days: [], ch: {} }; if (selDish().options.length) dishDlg(); else return ACT.msave(); },
  async msave() { await rpc('admin_set_order', { p_person: sel.person, p_day: A.day, p_dish: sel.dish, p_choices: sel.ch }); close(); await load(); toast('ההזמנה עודכנה'); },
  async setorder(v) { await rpc('admin_set_order', { p_person: v.split('|')[0], p_day: A.day, p_dish: null }); close(); await load(); toast('ההזמנה בוטלה'); },
  list(v) { listDlg(+v); }, mday(v) { MD = v; return load(); },
  async avail(v) {
    const [k, id, on, g, i] = JSON.parse(v), s = CF.suppliers.find(x => x.id === id), d = CF.dishes.find(x => x.id === id);
    if (k === 'o') await rpc('admin_block_option', { p_day: MD || null, p_supplier: id, p_group: g, p_item: i, p_on: !on });
    else if (MD) await rpc('admin_block', { p_day: MD, p_supplier: k === 's' ? id : null, p_dish: k === 'd' ? id : null, p_on: !on });
    else if (k === 's') await rpc('admin_save_supplier', { p_id: id, p_name: s.name, p_active: on });
    else await rpc('admin_save_dish', { p_id: id, p_supplier: d.supplier_id, p_name: d.name, p_description: d.description, p_kind: d.kind, p_active: on });
    await load(); toast(`${i || (k === 's' ? s : d).name}: ${on ? 'זמין' : 'לא זמין'} ${MD ? 'ביום ' + DN[dow(MD)] + ' ' + dm(MD) : 'בכל הימים'}`);
  },
  supnew() { open(`${X}<form class="pad" id="sform"><h2>ספק חדש</h2><label class="fl" for="sn">שם<input id="sn" required minlength="2" maxlength="40"></label><button class="btn f">שמירה</button></form>`); },
  optadd() { $('opts').insertAdjacentHTML('beforeend', optRow()); }, optdel(v, b) { b.closest('.opt').remove(); },
  async make(v) { const o = await rpc('admin_create_order', { p_day: A.day, p_supplier: +v }); file = await makePdf(o); save(file); const sh = navigator.canShare?.({ files: [file] }); open(`${X}<div class="pad"><h2>המסמך מוכן</h2><p>${esc(o.supplier)}, יום ${DN[dow(o.day)]} ${dm(o.day)}. ${o.lines.reduce((s, l) => s + l.qty, 0)} מנות, בלי שמות.</p>${A.open ? '<p class="tag r" style="white-space:normal;border-radius:12px">ההזמנות ליום הזה עוד פתוחות, והכמויות יכולות להשתנות.</p>' : ''}${sh ? btn('share', '', 'שיתוף לספק', 'f') : ''}${btn('again', '', 'הורדה נוספת', 'l f')}</div>`); await load(); },
  async share() { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא זמין כאן. הקובץ כבר ירד למכשיר'); } }, again() { save(file); },
  async approve(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'approved' }); await load(); toast(p.name + ' אושר להזמנות'); },
  async reject(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'blocked' }); await load(); toast('הבקשה נדחתה'); },
  edit(v) { const p = P.find(x => x.id === v); open(`${X}<form class="pad" id="pform" data-id="${v}"><div><h2>${esc(p.name)}</h2><p class="mut sm" dir="ltr" style="text-align:right">${esc(p.email)}</p><p class="mut sm">${p.orders} הזמנות עד היום</p></div><label class="fl" for="pn">שם מלא<input id="pn" required minlength="4" maxlength="60" value="${esc(p.name)}"></label><label class="fl" for="pr">הרשאה<select id="pr" ${p.self ? 'disabled' : ''}><option value="cadet">חניך: מזמין לעצמו בלבד</option><option value="admin" ${p.role === 'admin' ? 'selected' : ''}>מנהל: רואה את כולם ומנהל</option></select></label><label class="fl" for="ps">גישה<select id="ps" ${p.self ? 'disabled' : ''}><option value="approved">פעיל</option><option value="blocked" ${p.status === 'blocked' ? 'selected' : ''}>חסום</option></select></label><button class="btn f">שמירה</button>${p.self ? '' : `<button type="button" class="btn r f" data-a="del" data-v="${v}">מחיקת המשתמש</button>`}</form>`); },
  del(v) { const p = P.find(x => x.id === v); open(`<div class="pad"><h2>למחוק את ${esc(p.name)}?</h2><p>השם, המייל וכל ההזמנות שלו יימחקו. אי אפשר לשחזר. מי שנמחק יכול להירשם שוב, וכדי למנוע כניסה צריך לחסום.</p>${btn('dodel', v, 'מחיקה לצמיתות', 'r f')}${btn('close', '', 'חזרה', 'l f')}</div>`); },
  async dodel(v) { await rpc('admin_delete_person', { p_id: v }); close(); await load(); toast('המשתמש נמחק'); },
  dishnew(v) { dishForm({ supplier_id: +v, name: '', description: '', kind: 'meat', active: true, options: [] }); }, dishedit(v) { dishForm(CF.dishes.find(d => d.id === +v)); },
  async ssave() { await rpc('admin_save_settings', { p_cutoff: $('cut').value || CF.cutoff, p_sunday: $('sun').value || DS.sunday_cutoff, p_arrival: $('arr').value || CF.arrival }); await load(); toast('ההגדרות נשמרו'); },
  week() { const n = DS.next; open(`${X}<div class="pad"><div><h2>פתיחת הזמנות לשבוע הבא</h2><p>ההזמנות לימים ${dm(n)} עד ${dm(addDay(n, 4))} ייפתחו לכולם.</p></div><p class="tag r" style="white-space:normal;border-radius:12px;padding:12px">כל ההזמנות של השבוע שנגמר יימחקו לצמיתות, כולל ההזמנות שנוצרו לספקים. אי אפשר לשחזר אותן.</p><p class="mut">הנרשמים, הספקים, התפריט וההגדרות נשארים.</p>${btn('weekgo', n, 'מחיקה ופתיחת השבוע', 'r f')}${btn('close', '', 'חזרה', 'l f')}</div>`); },
  async weekgo(v) { await rpc('admin_open_week', { p_week: v }); A = null; close(); await load(); toast('ההזמנות לשבוע הבא נפתחו'); },
  async dayclose(v) { const [d, c] = v.split('|'); await rpc('admin_close_day', { p_day: d, p_closed: !!c }); await load(); toast(`יום ${DN[dow(d)]} ${dm(d)} ${c ? 'נסגר' : 'נפתח'}`); }
};
const FORM = {
  async sform() { await rpc('admin_save_supplier', { p_id: null, p_name: $('sn').value, p_active: true }); close(); await load(); toast('הספק נוסף'); },
  async reg() { await rpc('app_register', { p_name: $('nm').value }); return start(); },
  async pform(f) { const p = P.find(x => x.id === f.dataset.id); await rpc('admin_set_person', { p_id: p.id, p_name: $('pn').value, p_role: $('pr').value, p_status: $('ps').value }); close(); await load(); toast('נשמר'); },
  async dform(f) { await rpc('admin_save_dish', { p_id: f.dataset.id ? +f.dataset.id : null, p_supplier: +f.dataset.s, p_name: $('dn').value, p_description: $('dd').value, p_kind: $('dk').value, p_active: f.dataset.on === 'true', p_options: readOpts(f) }); close(); await load(); toast('המנה נשמרה'); }
};
async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { toast(errText(e)); } busy = false; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) run(() => ACT[b.dataset.a](b.dataset.v, b)); else if (e.target === dlg) close(); });
document.addEventListener('submit', e => { e.preventDefault(); run(() => FORM[e.target.id](e.target)); });
document.addEventListener('input', e => { if (e.target.id === 'q') { F = e.target.value; draw(); } if (e.target.id === 'dq') { const f = e.target.value.trim(); for (const b of $('dl').children) b.hidden = !b.textContent.includes(f); } });
dlg.addEventListener('close', () => sel = null);

document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !dlg.open && !busy && tab !== 'settings') me.status === 'approved' ? load() : start(); });
start();
})();
