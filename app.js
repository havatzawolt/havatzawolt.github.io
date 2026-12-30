(() => {
'use strict';
const C = window.CFG;
// Every request gives up after 12 seconds instead of hanging. The lock: iOS can leave the browser-wide one held after the home-screen app was in the background, and then sign-in waits forever.
const timed = (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
const sb = supabase.createClient(C.url, C.key, { global: { fetch: timed }, auth: { lock: (n, t, f) => f() } });
const $ = id => document.getElementById(id), app = $('app'), dlg = $('dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TZ = 'Asia/Jerusalem', DN = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const dow = d => new Date(d + 'T12:00:00Z').getUTCDay();
const dm = d => { const [, m, x] = d.split('-'); return +x + '.' + +m; };
const addDay = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const hm = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
const dl = t => hm(t) === '00:00' ? 'חצות, בלילה שבין שבת לראשון' : 'יום ' + new Date(t).toLocaleDateString('he-IL', { weekday: 'long', timeZone: TZ }).replace('יום ', '') + ' בשעה ' + hm(t);
let me = null, H = null, day = null, view = 'home', tab = 'orders', A = null, F = '', P = [], CF = null, DS = null, OFF = [], M = null, MD = '', ED = false, CO = '', sel = null, busy = false;

function toast(m) { const t = $('toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 3500); }
const errText = e => /fetch|network|abort/i.test(e?.message || '') ? 'אין חיבור לשרת. כדאי לבדוק אינטרנט ולנסות שוב' : e?.message || 'משהו השתבש, כדאי לנסות שוב';
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; }
const btn = (a, v, t, c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const sw = (a, v, on, l) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-a="${a}" data-v="${esc(v)}"></button>`;
const logo = () => `<img src="${esc(C.logo)}" alt="Havatzawolt">`;
const mark = '<img class="mark" src="mark.svg" alt="Havatzawolt" width="360" height="202">';
const I = { back: '<path d="M5 12h14M13 6l6 6-6 6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-5 4-6 8-6s7 1 8 6"/>', orders: '<path d="M5 8h14l-1 12H6ZM9 8a3 3 0 0 1 6 0"/>', menu: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };
I.people = I.user;
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const NETO = 'קפה נטו';
// Each supplier has one drawn banner (art.js): its own when there is one, otherwise by what it sells.
const scene = l => l[0]?.supplier === NETO ? 'neto' : l.length && l.every(d => d.kind === 'meat' || d.kind === 'veg') ? 'trays' : l.some(d => d.kind === 'pasta') ? 'plates' : 'other';
const banner = l => `<div class="im"><img src="${ART(scene(l))}" alt=""></div>`;
const one = (kind, sup) => sup === NETO ? banner([{ supplier: sup }]) : `<div class="im one ${kind === 'meat' || kind === 'veg' ? 'y' : ''}"><img src="${ART(kind === 'meat' || kind === 'veg' ? 'tray' : kind)}" alt=""></div>`;
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' ו' + l[l.length - 1] : l.join('');
function open(html, keep) {
  const f = keep && dlg.contains(document.activeElement) ? document.activeElement.dataset : null, y = keep ? dlg.scrollTop : 0;
  if (dlg.contains($('toast'))) document.body.append($('toast')); // a message shown inside the window must survive its next content
  dlg.innerHTML = html; dlg.className = html.includes('class="foot"') ? 'page' : ''; if (!dlg.open) dlg.showModal(); dlg.scrollTop = y;
  if (f?.a) [...dlg.querySelectorAll('[data-a]')].find(b => b.dataset.a === f.a && b.dataset.v === f.v)?.focus({ preventScroll: true });
}
const close = () => { if (dlg.open) dlg.close(); sel = null; };
const X = '<button class="x" data-a="close" aria-label="סגירה">×</button>', BACK = `<button class="x" data-a="close" aria-label="חזרה">${ic('back')}</button>`;

/* sign-in */
// Opened from a home-screen icon as an app: Google's pop-up cannot answer back there, so the whole page goes to Google and returns with the token.
const INSTALLED = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const KEY = 'signin';
async function comeBack() {
  const q = new URLSearchParams(location.hash.slice(1)); if (!q.has('id_token') && !q.has('error')) return;
  history.replaceState(null, '', location.pathname);
  let k = null; try { k = JSON.parse(localStorage.getItem(KEY)); localStorage.removeItem(KEY); } catch (e) { }
  if (!q.has('id_token') || !k || k.state !== q.get('state')) return 'הכניסה לא הושלמה, כדאי לנסות שוב';
  const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token: q.get('id_token'), nonce: k.raw });
  return error && errText(error);
}
async function login() {
  app.innerHTML = `<div class="login">${one('meat')}<div class="box"><img class="lg" src="${esc(C.logo)}" alt="Havatzawolt"><h1>צהריים עד המתחם</h1><p class="mut">נכנסים פעם אחת ונשארים מחוברים</p><div id="g"></div><p class="mut sm" id="gmsg" hidden></p></div></div>`;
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
  if (INSTALLED && C.google) {
    $('g').innerHTML = btn('google', '', 'המשך עם גוגל', 'f'); const state = crypto.randomUUID();
    ACT.google = () => { localStorage.setItem(KEY, JSON.stringify({ raw, state })); location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: C.google, redirect_uri: location.origin + '/', response_type: 'id_token', scope: 'openid email profile', nonce: hash, state, prompt: 'select_account', hl: 'he' })); };
    return;
  }
  if (!C.google) { $('gmsg').hidden = false; $('gmsg').textContent = 'הכניסה עם גוגל תיפתח בקרוב.'; return; }
  if (window.google?.accounts) return draw();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = draw; s.onerror = fail; document.head.append(s);
}
async function start() {
  const bad = await comeBack(); if (bad) toast(bad);
  try {
    const { data: { session }, error } = await sb.auth.getSession();
    if (!session && /Retryable/.test(error?.name || '')) throw error; // no connection: still signed in, so not the sign-in page
    if (!session) return login();
    me = await rpc('app_me');
  } catch (e) { app.innerHTML = `<div class="center"><h1>לא הצלחנו להתחבר</h1><p class="mut">${esc(errText(e))}</p>${btn('retry', '', 'ניסיון נוסף')}${btn('out', '', 'התנתקות', 't')}</div>`; return; }
  if (!me.registered) { app.innerHTML = `<div class="center">${logo()}<form id="reg"><h1>נעים להכיר</h1><label class="fl" for="nm">שם מלא<input id="nm" autocomplete="name" maxlength="60" required></label><fieldset class="coh"><legend>מחזור</legend><div>${me.cohorts.map(c => `<label><input type="radio" name="co" value="${esc(c)}" required><span>${esc(c)}</span></label>`).join('')}</div></fieldset><button class="btn f">המשך</button></form>${btn('out', '', 'התנתקות', 't s')}</div>`; return; }
  if (me.status !== 'approved') { app.innerHTML = `<div class="center"><h1>${me.status === 'pending' ? 'הבקשה נשלחה לסגל' : 'אין לך גישה למערכת'}</h1><p class="mut">${me.status === 'pending' ? 'אחרי האישור אפשר להזמין. הדף מתעדכן כשחוזרים אליו.' : 'אם זו טעות, כדאי לפנות לסגל.'}</p>${me.status === 'pending' ? btn('retry', '', 'בדיקה אם אושר') : ''}${btn('out', '', 'התנתקות', 't')}</div>`; return; }
  load();
}
async function load() {
  try {
    if (view === 'home') { [H, OFF] = await Promise.all([rpc('app_home'), rpc('app_off')]); if (!H.days.some(d => d.day === day)) day = (H.days.find(d => d.open && !d.order) || H.days.find(d => d.open) || H.days.find(d => d.day >= H.today) || H.days[4]).day; }
    else if (tab === 'orders') { [CF, DS, OFF] = await Promise.all([rpc('admin_config'), rpc('admin_week'), rpc('app_off')]); if (!DS.days.some(d => d.day === A?.day)) A = DS.days.find(d => d.open) || DS.days.find(d => d.day >= CF.today) || DS.days[4]; A = await rpc('admin_day', { p_day: A.day }); }
    else if (tab === 'people') [P, CF] = await Promise.all([rpc('admin_people'), rpc('admin_config')]);
    else { [CF, DS, OFF] = await Promise.all([rpc('admin_config'), rpc('admin_week'), rpc('app_off')]); if (!DS.days.some(d => d.day === MD && !d.served)) MD = ''; M = MD && tab === 'menu' ? await rpc('admin_day', { p_day: MD }) : null; }
    draw();
  } catch (e) { if (/הרשאה/.test(e.message || '')) { view = 'home'; return start(); } toast(errText(e)); if (!H) app.innerHTML = `<div class="center"><h1>הדף לא נטען</h1>${btn('retry', '', 'ניסיון נוסף')}</div>`; }
}
const topbar = () => { const h = view === 'home', nav = [['orders', 'הזמנות'], ['people', 'נרשמים'], ['menu', 'תפריט'], ['settings', 'הגדרות']];
  return `<header class="top"><div class="in ${h ? '' : 'wide'}">${me.role === 'admin' ? `<button class="go" data-a="view" data-v="${h ? 'admin' : 'home'}">${h ? 'ניהול' : 'להזמין'}</button>` : ''}${mark}<button class="rd" data-a="acct" aria-label="החשבון שלי">${ic('user')}</button></div></header>`
    + (h ? '' : `<nav class="tabs" aria-label="ניהול"><div class="in wide">${nav.map(([v, n]) => `<button data-a="tab" data-v="${v}" aria-pressed="${tab === v}">${ic(v)}${n}</button>`).join('')}</div></nav>`); };
const late = d => (view === 'home' ? H : CF).auto === false || new Date(d.deadline) <= new Date(); // no closing hour ahead: open until a manager closes it
const st = o => `<span class="${o ? 'k' : 'r'}">${o ? 'פתוח' : 'סגור'}</span>`;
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
// Every supplier is ordered on one screen: the dish first, then its choices.
const list = s => (sel?.person ? CF : H).dishes.filter(d => d.supplier_id === s && d.active !== false);
const same = l => l.every(d => JSON.stringify(d.options) === JSON.stringify(l[0].options));
const main = l => l.every(d => d.kind === 'meat') ? 'מנה בשרית' : 'מנה';
const NOSUP = 'הספק סגור להזמנות ליום זה', NODISH = 'המנה אינה זמינה';
const about = l => l.length > 1 && same(l) ? and([main(l), ...l[0].options.map(g => g.name)]) : l.map(d => d.name).join(', ').replace(/, ([^,]*)$/, ' או $1');
const venues = () => `<div class="venues">${sups().map(s => { const l = H.dishes.filter(x => x.supplier_id === s.id), off = today().no_suppliers.includes(s.id); return `<button class="card venue" data-a="sup" data-v="${s.id}" ${off ? 'disabled' : ''}>${banner(l)}<span class="vt"><span><h2>${esc(s.name)}</h2><span class="mut">${off ? NOSUP : esc(about(l))}</span></span>${off ? '' : when()}</span></button>`; }).join('') || '<p class="mut">אין כרגע מנות פתוחות.</p>'}</div>`;
const when = () => `<span class="tm"><b>${H.arrival}</b>הגעה</span>`;

const note = (d, o) => { const bad = (o.prefs || '').split(/, | · /).filter(i => OFF.some(b => b.s === o.supplier_id && b.i === i && (b.day === null || b.day === d.day))), m = d.no_suppliers.includes(o.supplier_id) ? NOSUP : d.no_dishes.includes(o.dish_id) || (o.gone && d.open) ? NODISH : bad.length ? 'לא זמין ביום זה: ' + esc(bad.join(', ')) : d.open && o.missing ? 'לא נבחרו העדפות למנה' : ''; return m ? `<p class="warn">${m}.${d.open ? ' כדאי להחליף מנה.' : ' כדאי לפנות לסגל.'}</p>` : ''; };
function home() {
  const d = today();
  if (!d) return '<h1>בא לי לאכול</h1><p class="mut">אין כרגע ימים פתוחים להזמנה.</p>';
  const over = H.today > H.days[H.days.length - 1].day, o = d.order;
  const got = o ? (o.prefs || '').split(/, | · /).filter(Boolean) : [], bare = got[0] === 'בלי תוספות', side = o && /עם סלט/.test(o.description || '');
  const what = bare ? (side ? 'סלט, ' : '') + got[0] : and([...got, ...(side ? ['סלט'] : [])]);
  const body = o ? `<section class="card order">${one(o.kind, o.supplier)}<div class="od"><div class="row"><div class="g"><p class="k">הוזמן מ${esc(o.supplier)} ליום ${DN[dow(d.day)]}</p><h1>${esc(o.dish)}</h1>${what ? `<p class="mut">${esc(what)}</p>` : ''}</div>${when()}</div>${note(d, o)}${d.open ? `<div class="two">${btn('swap', '', 'החלפת מנה', 't')}${btn('cancel', d.day, 'ביטול ההזמנה', 'n')}</div>` : ''}</div></section>`
    : d.open ? venues() : `<section class="empty"><h2>${over ? 'השבוע נגמר' : 'יום ' + DN[dow(d.day)] + ' סגור להזמנות'}</h2><p class="mut">${over ? 'ההזמנות לשבוע הבא עוד לא נפתחו.' : 'לא רשומה לך הזמנה ליום הזה.'}</p></section>`;
  return `<h1>${o ? 'הצהריים שלך' : 'בא לי לאכול'}</h1>
  <div class="days" role="group" aria-label="בחירת יום">${H.days.map(x => `<button class="day ${x.order ? 'has' : ''}" data-a="day" data-v="${x.day}" aria-pressed="${x.day === day}">${DN[dow(x.day)]}<b>${dm(x.day)}</b>${st(x.open)}${x.order ? '<i class="ck" role="img" aria-label="הוזמן"></i>' : ''}</button>`).join('')}</div>
  ${body}${d.open ? `<p class="mut">${H.auto === false ? 'אפשר להזמין ולשנות כל עוד היום פתוח (עד השעה 22:00 בערך של הערב לפני)' : late(d) ? 'אפשר להזמין ולשנות עד שהסגל יסגור את היום, ולא יאוחר מיום ' + DN[dow(d.day)] + ' בשעה ' + H.arrival : (o ? 'אפשר לשנות עד ' : 'אפשר להזמין ולשנות עד ') + dl(d.deadline)}</p>` : ''}`;
}
const pickTitle = g => `בחר ${g.name}` + (g.max === 1 ? '' : g.min === g.max ? ` (${g.max})` : ` (עד ${g.max})`);
const ready = x => sel.dish && x.options.every(g => (sel.ch[g.name] || []).length >= Math.min(g.min, left(x, g, sel.days).length));
const box = (a, v, on, dis, t, sub) => `<button data-a="${a}" data-v="${v}" aria-pressed="${on}" ${dis ? 'disabled' : ''}><i></i><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
const groups = x => x.options.map((g, i) => { const c = sel.ch[g.name] || [], ok = left(x, g, sel.days); return `<section><h3>${esc(pickTitle(g))}</h3>${ok.length < g.min ? `<p class="mut sm">נשארו ${ok.length}, מספיק לבחור אותן.</p>` : ''}<div class="picks ${g.max > 1 ? 'sq' : ''}" role="group" aria-label="${esc(g.name)}">${g.items.map((it, j) => { const on = c.includes(it), no = !ok.includes(it); return box('pref', i + '|' + j, on, no || (!on && g.max > 1 && c.length >= g.max), it, no && 'לא זמין'); }).join('')}</div></section>`; }).join('');
const selDish = () => list(sel.sup).find(y => y.id === sel.dish);
const mains = l => { const tr = same(l) && l.length > 1; return `<section><h3>בחר ${main(l)}</h3><div class="picks ${tr ? '' : 'long'}" role="group" aria-label="${main(l)}">${l.map(d => { const off = !sel.person && H.days.some(y => sel.days.includes(y.day) && dishOff(d, y)); return box('main', d.id, d.id === sel.dish, off, d.name, off ? NODISH : tr ? '' : d.description); }).join('')}</div></section>`; };
function dishDlg(keep) {
  const l = list(sel.sup), x = selDish(), show = x || (same(l) && l[0]), n = sel.days.length, name = l[0].supplier, ok = x && ready(x);
  const head = sub => `${BACK}${same(l) && l.length > 1 ? one(l[0].kind, name) : banner(l)}<div class="pad"><div><h1>${esc(name)}</h1><p class="mut">${sub}</p></div>${mains(l)}${show ? groups(show) : ''}`;
  if (sel.spare) return open(`${head(`מנות ספייר ליום ${DN[dow(A.day)]} ${dm(A.day)}`)}<section><h3>כמה מנות?</h3><div class="qty"><button type="button" class="rd" data-a="qty" data-v="-1" aria-label="פחות" ${sel.spare < 2 ? 'disabled' : ''}>−</button><b aria-live="polite">${sel.spare}</b><button type="button" class="rd" data-a="qty" data-v="1" aria-label="עוד" ${sel.spare > 49 ? 'disabled' : ''}>+</button></div></section></div><div class="foot"><button class="btn f" data-a="spsave" ${ok ? '' : 'disabled'}>${!x ? 'קודם בוחרים מנה' : !ok ? 'קודם בוחרים ' + esc(x.options.find(g => (sel.ch[g.name] || []).length < g.min)?.name || 'העדפות') : sel.spare > 1 ? `הוספת ${sel.spare} מנות ספייר` : 'הוספת מנת ספייר'}</button></div>`, keep);
  if (sel.person) return open(`${head(`${esc(A.people.find(p => p.id === sel.person).name)}, יום ${DN[dow(A.day)]} ${dm(A.day)}`)}</div><div class="foot"><button class="btn f" data-a="msave" ${ok ? '' : 'disabled'}>${!x ? 'קודם בוחרים מנה' : 'שמירה'}</button></div>`, keep);
  const days = H.days.filter(y => y.open), off = y => y.no_suppliers.includes(sel.sup) || (x && (dishOff(x, y) || (!sel.days.includes(y.day) && x.options.some(g => (sel.ch[g.name] || []).some(i => isOff(y.day, x.supplier_id, g.name, i))))));
  open(`${head((/^עם /.test(show?.description || '') ? `מגיע ${esc(show.description)}, ` : 'מגיע ') + 'בשעה ' + H.arrival)}
  <section><h3>לאילו ימים?</h3><div class="picks sq">${days.map(y => box('pick', y.day, sel.days.includes(y.day), off(y), DN[dow(y.day)] + ' ' + dm(y.day), off(y) ? 'לא זמין' : y.order && y.day !== day ? 'תחליף את ההזמנה הקיימת' : '')).join('')}</div></section>
  <p class="mut sm">ביום שיש בו הזמנה לא לוקחים פתק.</p></div><div class="foot"><button class="btn f" data-a="order" ${n && ok ? '' : 'disabled'}>${!x ? 'קודם בוחרים מנה' : !ok ? 'קודם בוחרים ' + esc(x.options.find(g => (sel.ch[g.name] || []).length < g.min)?.name || 'העדפות') : !n ? 'קודם בוחרים יום' : n > 1 ? `להזמין ל-${n} ימים` : 'להזמין ליום ' + DN[dow(sel.days[0])]}</button></div>`, keep);
}

/* admin */
const admin = () => ({ orders, people, menu, settings })[tab]();
const bar = (n, max) => `<span class="bar"><i style="width:${max ? Math.round(n / max * 100) : 0}%"></i></span>`;
// Orders of one supplier (id) or everyone (0): totals first, names below with a search, so it stays usable with hundreds of people.
function listDlg(id) {
  const s = A.suppliers.find(x => x.id === id), who = A.people.filter(p => !s || p.supplier === s.name), sum = l => Object.entries(l.reduce((m, [k, n]) => { m[k] = (m[k] || 0) + n; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const rows = l => { const top = l[0]?.[1]; return l.map(([k, n]) => `<div class="stat"><span>${esc(k)}</span>${bar(n, top)}<b>${n}</b></div>`).join(''); };
  const part = s ? `<div><h3>לפי מנה</h3>${rows(sum(s.lines.map(l => [l.dish, l.qty])))}</div>` : '';
  const list = who.sort((a, b) => !!b.dish - !!a.dish || a.name.localeCompare(b.name, 'he'));
  open(`${X}<div class="pad"><div><h2>${s ? 'הזמנות מ' + esc(s.name) : 'מי הזמין'}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${part}<label class="fl" for="dq">חיפוש לפי שם או מנה<input id="dq" type="search"></label><div class="list" id="dl">${list.map(p => `<button data-a="person" data-v="${p.id}"><span class="g">${esc(p.name)}</span>${p.dish ? `<span class="got"><b>${esc(p.dish)}</b>${p.prefs ? `<span class="mut sm">${esc(p.prefs)}</span>` : ''}</span>` : '<span class="mut sm">לא הזמין</span>'}</button>`).join('')}${s ? s.spares.map(p => `<button data-a="spare" data-v="${s.id}"><span class="g">${esc(p.name)} ${SPARE}</span><span class="got"><b>${esc(p.dish)}</b>${p.prefs ? `<span class="mut sm">${esc(p.prefs)}</span>` : ''}</span></button>`).join('') : ''}</div></div>`);
}
const SPARE = '<span class="tag k sp">ספייר</span>', served = () => DS.days.find(d => d.day === A.day)?.served, spareN = n => n === 1 ? 'מנת ספייר אחת' : n + ' מנות ספייר';
function orders() {
  const got = A.people.filter(p => p.dish).length, all = A.people.length, extra = A.suppliers.reduce((q, s) => q + s.spares.length, 0);
  const week = `<div class="week">${btn('week', '', 'פתיחת הזמנות לשבוע הבא', DS.next ? '' : 't').replace('data-a', DS.next ? 'data-a' : 'disabled data-a')}${DS.next ? '' : '<p class="mut sm">הכפתור ייפתח כשהשבוע ייגמר, מיום שישי.</p>'}</div>`;
  return `${DS.next ? week : ''}<div class="days adm">${DS.days.map(d => `<div class="dayc"><button class="day" data-a="day" data-v="${d.day}" aria-pressed="${d.day === A.day}"><span class="dn">${DN[dow(d.day)]} <b>${dm(d.day)}</b>${st(d.open)}</span><strong aria-label="${d.n} הזמנות">${d.n}</strong></button>${!d.served ? `<button class="btn s ${d.open ? 'x' : 't'}" data-a="dayclose" data-v="${d.day}|${d.open ? 1 : ''}" aria-label="${d.open ? 'סגירת' : 'פתיחת'} יום ${DN[dow(d.day)]}">${d.open ? 'סגירה' : 'פתיחה'}</button>` : ''}</div>`).join('')}</div>
  <div class="ttl"><h1>יום ${DN[dow(A.day)]} ${dm(A.day)}</h1><span class="${A.open ? 'k' : 'r'}">${!A.open ? 'סגור להזמנות' : late(A) ? 'פתוח עד סגירה ידנית, ולא יאוחר משעת ההגעה, ' + CF.arrival : 'פתוח עד ' + dl(A.deadline)}</span></div>
  <div class="board"><section class="card sum"><h2>הזמינו צהריים</h2><div class="huge">${got}</div><p class="mut">מתוך ${all} רשומים</p>${bar(got, all)}${extra ? `<p class="mut">ועוד ${spareN(extra)}</p>` : ''}${btn('list', 0, 'הצג שמות', 't f')}</section>
  ${A.suppliers.map(s => { const n = s.lines.reduce((q, l) => q + l.qty, 0), ch = s.last?.changed; return `<section class="card sup">${banner(CF.dishes.filter(d => d.supplier_id === s.id))}<div class="od"><div class="row"><h2 class="g">${esc(s.name)}</h2><span class="tm big"><b>${n}</b>${n === 1 ? 'הזמנה' : 'הזמנות'}</span></div>
    ${s.last && !A.open ? `<p class="${ch ? 'warn' : 'k'}">${ch ? (n ? 'ההזמנות השתנו מאז שנוצר המסמך ב-' : 'אין יותר הזמנות. קיים מסמך קודם מ-') : 'המסמך נוצר ב-'}${dm(new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(s.last.at)))} ${hm(s.last.at)}</p>` : ''}
    <div class="two"><button class="btn" data-a="make" data-v="${s.id}" ${n && !A.open ? '' : 'disabled'}>צור הזמנה</button><button class="btn t" data-a="list" data-v="${s.id}" ${n ? '' : 'disabled'}>הצג הזמנות</button></div>${s.spares.length ? `<p class="spn">${SPARE} כולל ${spareN(s.spares.length)}</p>` : ''}${served() && !s.spares.length ? '' : btn('spare', s.id, 'מנות ספייר', 't f')}${n && A.open ? '<p class="mut sm">אפשר ליצור הזמנה אחרי שהיום נסגר.</p>' : ''}</div></section>`; }).join('')}</div>${DS.next ? '' : week}`;
}
const NONE = '?';
const tone = (c, n = CF.tones[c]) => 'k' + (n ?? 0) % 12, coh = (c, n) => `<span class="tag k ${c ? tone(c, n) : 'kx'}">${c ? esc(c) : 'חסר מחזור'}</span>`; // the server keeps each cohort's colour number
function people() {
  if (CO && !P.some(p => p.status !== 'pending' && (CO === NONE ? !p.cohort : p.cohort === CO))) CO = ''; // the last one was just filled in
  const f = F.trim(), pend = P.filter(p => p.status === 'pending'), rest = P.filter(p => p.status !== 'pending' && (!f || p.name.includes(f) || p.email.includes(f.toLowerCase())) && (!CO || (CO === NONE ? !p.cohort : p.cohort === CO))), has = P.filter(p => p.status !== 'pending'), miss = has.filter(p => !p.cohort).length, ch = (v, t) => `<button data-a="co" data-v="${esc(v)}" aria-pressed="${CO === v}">${v ? `<i class="dot ${v === NONE ? 'kx' : tone(v)}"></i>` : ''}${esc(t)}</button>`;
  return `<h1>${P.filter(p => p.status === 'approved').length} רשומים</h1>${pend.length ? `<section class="card form"><h2>${pend.length} מחכים לאישור</h2><div class="list">${pend.map(p => `<div class="wrap"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span>${btn('approve', p.id, 'אישור', 's')}${btn('reject', p.id, 'דחייה', 'x s')}</div>`).join('')}</div></section>` : ''}
  <section class="card form"><label class="fl" for="q">חיפוש לפי שם או מייל<input id="q" type="search" value="${esc(F)}"></label><div class="chips" role="group" aria-label="סינון לפי מחזור">${ch('', 'כולם')}${miss ? ch(NONE, `חסר מחזור (${miss})`) : ''}${[...new Set([...CF.cohorts, ...has.map(p => p.cohort)])].filter(c => c && has.some(p => p.cohort === c)).map(c => ch(c, `${c} (${has.filter(p => p.cohort === c).length})`)).join('')}</div><div class="list">${rest.map(p => `<button data-a="edit" data-v="${p.id}"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span>${p.status === 'blocked' ? '<span class="tag r">חסום</span>' : p.role === 'admin' ? '<span class="tag c">מנהל</span>' : ''}${coh(p.cohort)}</button>`).join('') || '<p class="mut">אין שמות להצגה.</p>'}</div></section>`;
}
function menu() {
  if (ED) return editor();
  const per = MD && M, days = DS.days.filter(d => !d.served);
  const line = (name, on, v, gen) => `<div class="${on ? '' : 'na'}"><span class="g">${esc(name)}</span><span class="st">${gen ? 'לא זמין בכל הימים' : on ? 'זמין' : 'לא זמין'}</span>${gen ? '' : sw('avail', JSON.stringify(v), on, name + ' זמין')}</div>`;
  return `<div class="row"><h1 class="g">תפריט</h1>${btn('ed', 1, 'עריכת התפריט', 't s')}</div><div class="chips" role="group" aria-label="לאילו ימים"><button data-a="mday" data-v="" aria-pressed="${!MD}">כל הימים</button>${days.map(d => `<button data-a="mday" data-v="${d.day}" aria-pressed="${MD === d.day}">${DN[dow(d.day)]} ${dm(d.day)}</button>`).join('')}</div>
  <p class="mut sm">${MD ? 'השינויים כאן חלים רק על יום ' + DN[dow(MD)] + ' ' + dm(MD) + '.' : 'השינויים כאן חלים על כל הימים.'} הזמנות שכבר נרשמו לא מתבטלות.</p>
  <div class="cols">${CF.suppliers.map(s => { const l = CF.dishes.filter(d => d.supplier_id === s.id), ps = per && M.suppliers.find(x => x.id === s.id), son = per ? s.active && !ps?.blocked : s.active;
    return `<section class="card menu">${banner(l)}<div class="od"><div class="row"><h2 class="g">${esc(s.name)}</h2><span class="st ${son ? '' : 'no'}">${son ? 'זמין' : 'לא זמין'}</span>${per && !s.active ? '' : sw('avail', JSON.stringify(['s', s.id, !son]), son, s.name + ' זמין')}</div>
    <div class="list ${son ? '' : 'dim'}"><h3>${l.length && l.every(d => d.kind === 'meat') ? 'מנות בשריות' : 'מנות'}</h3>${l.map(d => { const on = d.active && !(per && ps?.dishes.find(x => x.id === d.id)?.blocked); return line(d.name, on, ['d', d.id, !on], per && !d.active); }).join('')}
    ${allOpts(s.id).map(g => `<h3>${esc(g.name)}</h3>` + g.items.map(i => { const gen = isOff(null, s.id, g.name, i), on = !isOff(MD || null, s.id, g.name, i); return line(i, on, ['o', s.id, !on, g.name, i], per && gen); }).join('')).join('')}</div></div></section>`; }).join('')}</div>`;
}
/* menu editor: every row opens one short form, and each save goes live at once */
const KINDS = [['meat', 'בשרית, במגש'], ['veg', 'צמחונית, במגש'], ['pasta', 'פסטה, בצלחת'], ['salad', 'סלט, בצלחת'], ['bowl', 'קערה']];
const SUP = id => CF.suppliers.find(s => s.id === +id), DISH = id => CF.dishes.find(d => d.id === +id), dishesOf = s => CF.dishes.filter(d => d.supplier_id === +s);
const uses = (d, name) => d.options.some(g => g.name === name), howMany = g => g.max === 1 ? 'בוחרים אחת' : 'בוחרים עד ' + g.max;
const saved = n => n ? `<p class="warn">${n === 1 ? 'יש כבר הזמנה אחת' : `יש כבר ${n} הזמנות`} מהיום והלאה. ${n === 1 ? 'היא נשארת' : 'הן נשארות'}, והספק יקבל אותן כרגיל.</p>` : '';
function editor() {
  const row = (a, v, t, sub, off) => `<button data-a="${a}" data-v="${esc(v)}"><span class="g">${esc(t)}${sub ? `<br><span class="mut sm">${esc(sub)}</span>` : ''}</span>${off ? '<span class="tag r">לא זמין</span>' : ''}<span class="lnk sm">עריכה</span></button>`;
  return `<div class="row"><h1 class="g">עריכת התפריט</h1>${btn('ed', '', 'סיום', 's')}</div><p class="mut">לוחצים על שורה כדי לשנות או להסיר אותה. כל שינוי נשמר ומופיע מיד לכולם, והזמנות שכבר נרשמו לא משתנות.</p>
  <div class="cols">${CF.suppliers.map(s => { const l = dishesOf(s.id); return `<section class="card ed"><div class="od"><div class="row"><h2 class="g">${esc(s.name)}</h2><button class="lnk" data-a="esup" data-v="${s.id}" aria-label="עריכת הספק ${esc(s.name)}">עריכת הספק</button></div>
    <div><h3>מנות</h3><div class="list">${l.map(d => row('edish', s.id + '|' + d.id, d.name, d.options.length ? 'עם בחירה של ' + and(d.options.map(g => g.name)) : '', !d.active)).join('') || '<p class="mut">עוד אין מנות. הספק יופיע לחניכים אחרי שמוסיפים לו מנה.</p>'}</div>${btn('edish', s.id + '|', 'הוספת מנה', 't f')}</div>
    <div><h3>תוספות ובחירות</h3><p class="mut sm">מה שבוחרים בתוך מנה, למשל תוספות, רוטב או מרכיבים.</p><div class="list">${s.lists.map((g, i) => row('elist', s.id + '|' + i, g.name, howMany(g) + ': ' + g.items.join(', '))).join('')}</div>${l.length ? btn('elist', s.id + '|', 'הוספת רשימה לבחירה', 't f') : ''}</div></div></section>`; }).join('')}
  <section class="card ed"><div class="od"><h2>ספק חדש</h2><p class="mut">קודם מוסיפים את הספק, ואז את המנות שלו.</p>${btn('esup', '', 'הוספת ספק', 'f')}</div></section></div>`;
}
const chk = (n, v, on, t) => `<label class="ch"><input type="checkbox" name="${n}" value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(t)}</span></label>`;
const item = (v, was) => `<div class="row it"><input data-was="${esc(was ?? '')}" value="${esc(v)}" maxlength="40" aria-label="אפשרות"><button type="button" class="rd" data-a="itdel" aria-label="הסרת האפשרות ${esc(v)}">×</button></div>`;
const items = () => [...dlg.querySelectorAll('.it input')].map(i => ({ name: i.value.trim(), was: i.dataset.was || null })).filter(i => i.name);
function counts(max) { const e = $('lmax'); if (!e) return; if (max) e.dataset.want = max; const n = Math.max(1, items().length), v = Math.min(+e.dataset.want, n); e.innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 === v ? 'selected' : ''}>${i ? 'עד ' + (i + 1) : 'אחת בלבד'}</option>`).join(''); }

function settings() {
  const c = CF;
  return `<h1>הגדרות</h1><section class="card form">
  <div><div class="row"><h2 class="g">סגירה אוטומטית</h2><span class="st ${c.auto ? '' : 'no'}">${c.auto ? 'דלוקה' : 'כבויה'}</span>${sw('auto', c.auto ? '' : 1, c.auto, 'סגירה אוטומטית')}</div><p class="mut sm">${c.auto ? 'הימים נסגרים לבד לפי השעות כאן. אפשר גם לסגור ולפתוח יום ידנית.' : 'כל יום נשאר פתוח עד שמנהל סוגר אותו, ולא יאוחר משעת ההגעה.'}</p></div>
  <label class="fl" for="cut">שעת סגירה, ערב לפני, ימי שני עד חמישי<input id="cut" type="time" value="${c.cutoff}" ${c.auto ? '' : 'disabled'}></label>
  <label class="fl" for="sun">הזמנות ליום ראשון נסגרות במוצאי שבת בשעה<input id="sun" type="time" value="${DS.sunday_cutoff}" ${c.auto ? '' : 'disabled'}></label>
  <label class="fl" for="arr">שעת הגעה למתחם<input id="arr" type="time" value="${c.arrival}"></label>
  <div><h2>פרטים להזמנה לספק</h2><p class="mut sm">מופיעים בראש ההזמנה. שדה ריק לא מופיע.</p></div>
  <label class="fl" for="con">איש קשר<input id="con" maxlength="60" autocomplete="off" value="${esc(c.contact)}"></label>
  <label class="fl" for="tel">טלפון<input id="tel" type="tel" dir="ltr" style="text-align:right" maxlength="30" autocomplete="off" value="${esc(c.phone)}"></label>
  <label class="fl" for="plc">יעד למשלוח<input id="plc" maxlength="120" autocomplete="off" value="${esc(c.place)}"></label>${btn('ssave', '', 'שמירה', 'f')}</section>
  <section class="card form"><div><h2>מחזורים</h2><p class="mut sm">מי שנרשם בוחר אחד מהם.</p></div><div class="cohs">${c.cohorts.map(x => coh(x)).join('')}</div>${btn('coed', '', 'עריכת המחזורים', 't f')}</section>`;
}
/* The order document, as a PDF or a Word file with the same content. Empty details are left out. */
const docTop = o => [[['ספק: ' + o.supplier]], [[`יום ${DN[dow(o.day)]}, ${dm(o.day)}.${o.day.slice(0, 4)}. שעת הגעה: ${o.arrival}`]], ...(o.contact ? [[['איש קשר: ' + o.contact]]] : []), ...(o.phone ? [[['טלפון: '], [o.phone, 1]]] : []), ...(o.place ? [[['יעד למשלוח: ' + o.place]]] : [])];
const docSpare = o => o.people.filter(p => p.spare).length, docSum = o => `סך הכול ${o.people.length === 1 ? 'מנה אחת' : o.people.length + ' מנות'}${docSpare(o) ? `, מתוכן ${docSpare(o)} ספייר` : ''}`;
const docName = (o, x) => `הזמנה ${o.supplier} ${dm(o.day)}.${x}`;
/* PDF: drawn on a canvas so Hebrew always renders, then wrapped as an A4 file. */
async function makePdf(o) {
  await document.fonts.ready; const W = 1240, Hh = 1754, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = Hh;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#111'; g.direction = 'rtl'; g.textAlign = 'right';
  const T = (s, x, y, z, w = 400) => { g.font = `${w} ${z}px Rubik, Arial, sans-serif`; g.fillText(s, x, y); }, R = W - 110;
  const jpgs = [], flush = async () => jpgs.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer()));
  const wrap = (s, z, w, max) => { g.font = `${w} ${z}px Rubik, Arial, sans-serif`; const out = []; let cur = ''; for (const x of s.split(' ')) { const nx = cur ? cur + ' ' + x : x; if (cur && g.measureText(nx).width > max) { out.push(cur); cur = x; } else cur = nx; } return [...out, cur]; };
  // The total, then one row per order: name, dish and choices.
  const DX = R - 390;
  const rows = o.people.map(p => { const n = wrap(p.name, 36, 700, 360), a = wrap(p.dish, 36, 600, 610), b = p.prefs ? wrap(p.prefs, 32, 400, 620) : []; g.font = '600 36px Rubik, Arial, sans-serif'; const w = g.measureText(a[0]).width + 26; g.font = '400 32px Rubik, Arial, sans-serif'; const one = b.length && a.length === 1 && w + g.measureText(p.prefs).width <= 640; return { spare: p.spare, n, a, b, one: one && w, h: 20 + Math.max(n.length * 44, a.length * 44 + (one ? 0 : b.length * 40)) }; });
  const at = rows.findIndex(r => r.spare); if (at >= 0) rows.splice(at, 0, { sec: `מנות ספייר (${docSpare(o)})`, h: 66 }); // spare meals: a heading of their own and a grey background
  const head = y => { g.fillRect(110, y, W - 220, 4); T('שם', R, y + 48, 32); T('מנה', DX, y + 48, 32); return y + 66; };
  const pages = [[]]; let y;
  T('הזמנת צהריים', R, 170, 68, 700); y = 250;
  for (const l of docTop(o)) for (const t of wrap(l.map(([t, ltr]) => ltr ? '\u2066' + t + '\u2069' : t).join(''), 42, 400, W - 220)) { T(t, R, y, 42); y += 60; }
  T(docSum(o), R, y + 40, 46, 700); const first = y + 80; y = first + 66;
  for (const [i, r] of rows.entries()) { if (y + r.h + (r.sec ? rows[i + 1].h : 0) > Hh - 110) { pages.push([]); y = 216; } pages[pages.length - 1].push(r); y += r.h; }
  for (const [i, page] of pages.entries()) {
    if (i) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#111'; T(`הזמנת צהריים, ${o.supplier}, ${dm(o.day)}`, R, 110, 38, 600); }
    y = head(i ? 150 : first);
    for (const r of page) { if (r.sec || r.spare) { g.fillStyle = r.sec ? '#D5D8DC' : '#F1F2F4'; g.fillRect(110, y, W - 220, r.h); g.fillStyle = '#111'; } g.fillRect(110, y, W - 220, 1.5); if (r.sec) { T(r.sec, R, y + 46, 36, 700); y += r.h; continue; } r.n.forEach((t, q) => T(t, R, y + 44 + q * 44, 36, 700)); r.a.forEach((t, q) => T(t, DX, y + 44 + q * 44, 36, 600)); r.b.forEach((t, q) => r.one ? T(t, DX - r.one, y + 44, 32) : T(t, DX, y + 42 + r.a.length * 44 + q * 40, 32)); y += r.h; }
    if (pages.length > 1) { g.textAlign = 'center'; T(`עמוד ${i + 1} מתוך ${pages.length}`, W / 2, Hh - 50, 30); g.textAlign = 'right'; }
    await flush();
  }
  const E = new TextEncoder(), parts = [], off = []; let n = 0; const put = x => { const b = typeof x === 'string' ? E.encode(x) : x; parts.push(b); n += b.length; };
  const obj = (i, s) => { off[i] = n; put(`${i} 0 obj\n${s}\nendobj\n`); }, cs = 'q 595 0 0 842 0 0 cm /I Do Q', N = 3 + jpgs.length * 2;
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Kids[${jpgs.map((_, i) => 4 + i * 2 + ' 0 R').join(' ')}]/Count ${jpgs.length}>>`); obj(3, `<</Length ${cs.length}>>\nstream\n${cs}\nendstream`);
  jpgs.forEach((jpg, i) => {
    const k = 4 + i * 2; obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents 3 0 R>>`);
    off[k + 1] = n; put(`${k + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${Hh}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); put(jpg); put('\nendstream\nendobj\n');
  });
  const x = n; put(`xref\n0 ${N + 1}\n0000000000 65535 f \n` + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${N + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new File(parts, docName(o, 'pdf'), { type: 'application/pdf' });
}
/* Word: the smallest valid document, right to left, packed as an uncompressed zip. */
function makeDocx(o) {
  const x = t => esc(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''), run = (t, z, b, ltr) => `<w:r><w:rPr>${b ? '<w:b/><w:bCs/>' : ''}<w:sz w:val="${z}"/><w:szCs w:val="${z}"/>${ltr ? '' : '<w:rtl/>'}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const par = (runs, after = 0, extra = '') => `<w:p><w:pPr>${extra}<w:bidi/><w:spacing w:before="0" w:after="${after}"/></w:pPr>${runs}</w:p>`;
  const cell = (w, runs, bg, span) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span ? '<w:gridSpan w:val="2"/>' : ''}${bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${bg}"/>` : ''}</w:tcPr>${par(runs, 0, span ? '<w:keepNext/>' : '')}</w:tc>`, A = 3300, B = 6338;
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const fld = n => `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${n} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${run('1', 18)}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const files = {
    '[Content_Types].xml': `${h}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${M}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${M}styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${M}footer+xml"/></Types>`,
    '_rels/.rels': `${h}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `${h}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/footer" Target="footer1.xml"/></Relationships>`,
    'word/styles.xml': `${h}<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="he-IL" w:bidi="he-IL"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
    'word/footer1.xml': `${h}<w:ftr ${ns}><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>${run('עמוד ', 18)}${fld('PAGE')}${run(' מתוך ', 18)}${fld('NUMPAGES')}</w:p></w:ftr>`,
    'word/document.xml': `${h}<w:document ${ns}><w:body>${par(run('הזמנת צהריים', 40, 1), 120)}${docTop(o).map(l => par(l.map(([t, ltr]) => run(t, 24, 0, ltr)).join(''), 60)).join('')}${par(run(docSum(o), 28, 1), 160, '<w:keepNext/>')}<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="${A + B}" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="12" w:space="0" w:color="111111"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="111111"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="111111"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${A}"/><w:gridCol w:w="${B}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${cell(A, run('שם', 20))}${cell(B, run('מנה', 20))}</w:tr>${o.people.map((p, i) => `${p.spare && !o.people[i - 1]?.spare ? `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(A + B, run(`מנות ספייר (${docSpare(o)})`, 22, 1), 'D5D8DC', 1)}</w:tr>` : ''}<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(A, run(p.name, 22, 1), p.spare && 'F1F2F4')}${cell(B, run(p.dish, 22, 1) + (p.prefs ? run('   ' + p.prefs, 20) : ''), p.spare && 'F1F2F4')}</w:tr>`).join('')}</w:tbl>${par('')}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1134" w:bottom="1000" w:left="1134" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`
  };
  const E = new TextEncoder(), crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }, le = (...v) => new Uint8Array(v.flatMap(([n, z]) => Array.from({ length: z }, (_, i) => n >>> 8 * i & 255)));
  const out = [], dir = []; let at = 0, dirLen = 0; const list = Object.entries(files);
  for (const [n, t] of list) {
    const N = E.encode(n), d = E.encode(t), meta = [[20, 2], [2048, 2], [0, 2], [0, 2], [33, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [N.length, 2], [0, 2]], a = le([0x04034b50, 4], ...meta), c = le([0x02014b50, 4], [20, 2], ...meta, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]);
    out.push(a, N, d); dir.push(c, N); at += a.length + N.length + d.length; dirLen += c.length + N.length;
  }
  return new File([...out, ...dir, le([0x06054b50, 4], [0, 2], [0, 2], [list.length, 2], [list.length, 2], [dirLen, 4], [at, 4], [0, 2])], docName(o, 'docx'), { type: M + 'document' });
}
let file = null, made = null;
const save = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

const ACT = {
  retry: () => start(), async out() { await sb.auth.signOut(); me = H = A = null; view = 'home'; P = []; close(); login(); }, close,
  view(v) { close(); view = v; F = ''; return load(); }, tab(v) { tab = v; ED = false; F = ''; CO = ''; return load(); },
  day(v) { if (view === 'home') { day = v; draw(); } else { A.day = v; return load(); } },
  async acct() { const m = await rpc('app_me'); if (m.registered) me = m; open(`${X}<div class="pad"><div class="who"><h2>${esc(me.name || '')}</h2>${me.cohort ? coh(me.cohort, me.tone) : ''}</div>${btn('hist', '', 'היסטוריית הזמנות', 't f')}${me.role === 'admin' && view === 'home' ? btn('view', 'admin', 'מעבר לניהול', 't f') : ''}${btn('out', '', 'התנתקות', 'n f')}</div>`); },
  async hist() { const l = await rpc('app_history'); open(`${X}<div class="pad hist"><h2>היסטוריית הזמנות</h2>${l.length ? `<div class="list">${l.map(o => `<div><b>${o.day.slice(8)}/${o.day.slice(5, 7)}</b><span class="g">${esc(o.supplier)} - ${esc(o.dish)}</span></div>`).join('')}</div>` : '<p class="mut">עדיין לא הזמנת אוכל בחבצוולט...</p>'}</div>`); },
  pick(v) { sel.days = sel.days.includes(v) ? sel.days.filter(x => x !== v) : [...sel.days, v]; dishDlg(true); },
  pref(v) { const [i, j] = v.split('|'), g = (selDish() || list(sel.sup)[0]).options[i], it = g.items[j], c = sel.ch[g.name] || []; sel.ch[g.name] = c.includes(it) ? c.filter(x => x !== it) : g.max === 1 ? [it] : [...c, it]; dishDlg(true); },
  main(v) { sel.dish = +v; const x = selDish(); sel.ch = Object.fromEntries(x.options.map(g => [g.name, (sel.ch[g.name] || []).filter(i => g.items.includes(i))])); dishDlg(true); },
  sup(v) { sel = { sup: +v, dish: null, days: today()?.open ? [day] : [], ch: {} }; dishDlg(); },
  swap() { open(`${X}<div class="pad"><h1>החלפת מנה</h1>${venues()}</div>`); },
  async order() {
    const n = sel.days.length, d = sel.days[0], x = selDish(), c = x.options.flatMap(g => g.items.filter(i => (sel.ch[g.name] || []).includes(i)));
    await rpc('app_order', { p_days: sel.days, p_dish: sel.dish, p_choices: sel.ch }); close(); if (!H.days.some(y => y.day === day && y.order)) day = d; await load();
    open(`${one(x.kind, x.supplier)}<div class="pad"><div><h1>ההזמנה נקלטה</h1><p>${esc(x.name)}${c.length ? ' עם ' + esc(and(c)) : ''}</p><p class="mut">${n > 1 ? n + ' ימים' : 'יום ' + DN[dow(d)] + ' ' + dm(d)}, מגיע בשעה ${H.arrival}</p></div>${btn('close', '', 'סגירה', 'f')}</div>`);
  },
  cancel(v) { open(`<div class="pad"><h2>לבטל את ההזמנה ליום ${DN[dow(v)]}?</h2><p class="mut">אפשר להזמין שוב עד הסגירה.</p>${btn('docancel', v, 'ביטול ההזמנה', 'x f')}${btn('close', '', 'להשאיר', 't f')}</div>`); },
  async docancel(v) { await rpc('app_cancel', { p_day: v }); close(); await load(); toast('ההזמנה בוטלה'); },
  // Spare meals of one supplier on the day shown. sel.person is set so that the dish window works as it does for a manager.
  spare(v) { const s = A.suppliers.find(x => x.id === +v), can = !served(); open(`${X}<div class="pad"><div><h2>מנות ספייר, ${esc(s.name)}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${s.spares.length ? `<div class="list">${s.spares.map(x => `<div><span class="g"><b>${esc(x.name)}</b><br>${esc(x.dish)}${x.prefs ? `<span class="mut sm"> ${esc(x.prefs)}</span>` : ''}</span>${can ? `<button class="rd" data-a="spdel" data-v="${s.id}|${x.id}" aria-label="הסרת ${esc(x.name)}">×</button>` : ''}</div>`).join('')}</div>` : '<p class="mut">עוד אין מנות ספייר ליום הזה.</p>'}${!can ? '<p class="mut sm">אפשר לשנות מנות ספייר רק עד שעת ההגעה.</p>' : CF.dishes.some(d => d.active && d.supplier_id === s.id) && CF.suppliers.some(x => x.active && x.id === s.id) ? btn('spadd', s.id, 'הוספת מנות ספייר', 'f') : '<p class="mut sm">הספק לא זמין, ולכן אי אפשר להוסיף ממנו מנות.</p>'}</div>`); },
  spadd(v) { sel = { person: 'spare', spare: 1, sup: +v, dish: null, days: [], ch: {} }; dishDlg(); },
  qty(v) { sel.spare = Math.min(50, Math.max(1, sel.spare + +v)); dishDlg(true); },
  async spsave() { const { sup, spare: n } = sel; await rpc('admin_add_spares', { p_day: A.day, p_dish: sel.dish, p_choices: sel.ch, p_qty: n }); await load(); ACT.spare(sup); toast(n > 1 ? `${n} מנות ספייר נוספו` : 'מנת ספייר נוספה'); },
  async spdel(v) { const [s, i] = v.split('|'); await rpc('admin_remove_spares', { p_ids: [+i] }); await load(); A.suppliers.some(x => x.id === +s) ? ACT.spare(s) : close(); toast('מנת הספייר הוסרה'); },
  person(v) { const p = A.people.find(x => x.id === v); if (A.day < CF.today) return toast('אי אפשר לשנות יום שעבר'); open(`${X}<div class="pad"><div><h2>${esc(p.name)}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p>${p.dish ? `<p>${esc(p.dish)}${p.prefs ? ', ' + esc(p.prefs) : ''}</p>` : ''}</div>${CF.suppliers.filter(s => s.active && CF.dishes.some(d => d.active && d.supplier_id === s.id)).map(s => btn('msup', v + '|' + s.id, p.supplier === s.name ? 'החלפת מנה מ' + esc(s.name) : 'הזמנה מ' + esc(s.name), 't f')).join('')}${p.dish ? btn('setorder', v + '|', 'ביטול ההזמנה', 'x f') : ''}</div>`); },
  msup(v) { const [p, s] = v.split('|'); sel = { person: p, sup: +s, dish: null, days: [], ch: {} }; dishDlg(); },
  async msave() { await rpc('admin_set_order', { p_person: sel.person, p_day: A.day, p_dish: sel.dish, p_choices: sel.ch }); close(); await load(); toast('ההזמנה עודכנה'); },
  async setorder(v) { await rpc('admin_set_order', { p_person: v.split('|')[0], p_day: A.day, p_dish: null }); close(); await load(); toast('ההזמנה בוטלה'); },
  list(v) { listDlg(+v); }, mday(v) { MD = v; return load(); },
  async avail(v) {
    const [k, id, on, g, i] = JSON.parse(v), s = CF.suppliers.find(x => x.id === id), d = CF.dishes.find(x => x.id === id);
    if (k === 'o') await rpc('admin_block_option', { p_day: MD || null, p_supplier: id, p_group: g, p_item: i, p_on: !on });
    else if (MD) await rpc('admin_block', { p_day: MD, p_supplier: k === 's' ? id : null, p_dish: k === 'd' ? id : null, p_on: !on });
    else await rpc('admin_set_active', { p_supplier: k === 's' ? id : null, p_dish: k === 'd' ? id : null, p_on: on });
    await load(); toast(`${i || (k === 's' ? s : d).name}: ${on ? 'זמין' : 'לא זמין'} ${MD ? 'ביום ' + DN[dow(MD)] + ' ' + dm(MD) : 'בכל הימים'}`);
  },
  ed(v) { ED = !!v; MD = ''; scrollTo(0, 0); return load(); },
  esup(v) { const s = v && SUP(v); open(`${X}<form class="pad" id="sform" data-id="${v}"><h2>${s ? 'עריכת הספק' : 'ספק חדש'}</h2><label class="fl" for="sn">שם הספק<input id="sn" required minlength="2" maxlength="40" value="${esc(s?.name)}"></label><button class="btn f">${s ? 'שמירה' : 'הוספת הספק'}</button>${s ? `<button type="button" class="btn n f" data-a="erm" data-v="${v}||">הסרת הספק מהתפריט</button>` : ''}</form>`); },
  edish(v) {
    const [sid, id] = v.split('|'), s = SUP(sid), d = id && DISH(id), l = dishesOf(sid), all = f => l.length && l.every(x => f(x) === f(l[0])) ? f(l[0]) : null;
    const kind = d ? d.kind : all(x => x.kind) || '', desc = d ? d.description : l.length > 1 && all(x => x.description) || '';
    open(`${X}<form class="pad" id="dform" data-sup="${sid}" data-id="${id}"><div><h2>${d ? 'עריכת מנה' : 'מנה חדשה'}</h2><p class="mut">${esc(s.name)}</p></div><label class="fl" for="dn">שם המנה<input id="dn" required minlength="2" maxlength="60" value="${esc(d?.name)}"></label>
    ${d?.n ? '<p class="mut sm">מי שכבר הזמין יישאר רשום עם השם הקודם.</p>' : ''}<label class="fl" for="dk">סוג המנה<select id="dk" required><option value="">בוחרים סוג</option>${KINDS.map(([k, n]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="fl" for="dd">תיאור קצר, לא חובה<input id="dd" maxlength="160" value="${esc(desc)}"></label>
    ${s.lists.length ? `<fieldset><legend>מה בוחרים במנה הזאת?</legend>${s.lists.map(g => chk('dl', g.name, d ? uses(d, g.name) : l.length && l.every(x => uses(x, g.name)), g.name)).join('')}</fieldset>` : '<p class="mut sm">אפשר להוסיף למנה תוספות או רוטב לבחירה, אחרי ששומרים אותה.</p>'}
    <button class="btn f">${d ? 'שמירה' : 'הוספת המנה'}</button>${d ? `<button type="button" class="btn n f" data-a="erm" data-v="${sid}|${id}|">הסרת המנה מהתפריט</button>` : ''}</form>`);
  },
  elist(v) {
    const [sid, i] = v.split('|'), s = SUP(sid), g = i !== '' && s.lists[i], l = dishesOf(sid);
    open(`${X}<form class="pad" id="lform" data-sup="${sid}" data-was="${esc(g ? g.name : '')}" data-min="${g ? g.min : 0}"><div><h2>${g ? 'עריכת ' + esc(g.name) : 'רשימה חדשה לבחירה'}</h2><p class="mut">${esc(s.name)}</p></div><label class="fl" for="ln">מה בוחרים? למשל תוספות או רוטב<input id="ln" required minlength="2" maxlength="40" value="${esc(g ? g.name : '')}"></label>
    <fieldset><legend>האפשרויות</legend><div id="its">${(g ? g.items : ['', '', '']).map(x => item(x, g ? x : '')).join('')}</div><button type="button" class="btn t f s" data-a="itadd">עוד אפשרות</button></fieldset>
    <label class="fl" for="lmax">כמה אפשר לבחור?<select id="lmax"></select></label>${chk('must', 1, g && g.min > 0, 'חובה לבחור')}
    <fieldset><legend>באילו מנות?</legend>${l.length > 3 ? '<button type="button" class="lnk sm" data-a="allon">סימון כל המנות</button>' : ''}<div class="chs">${l.map(d => chk('ld', d.id, g ? uses(d, g.name) : l.length === 1, d.name)).join('')}</div></fieldset>
    <button class="btn f">${g ? 'שמירה' : 'הוספת הרשימה'}</button>${g ? `<button type="button" class="btn n f" data-a="erm" data-v="${sid}||${i}">הסרת הרשימה</button>` : ''}</form>`); counts(g ? g.max : 1);
  },
  itadd() { $('its').insertAdjacentHTML('beforeend', item('')); $('its').lastElementChild.firstElementChild.focus(); },
  itdel(v, b) { b.closest('.it').remove(); counts(); }, allon() { for (const c of dlg.querySelectorAll('[name=ld]')) c.checked = true; },
  erm(v) {
    const [sid, id, i] = v.split('|'), s = SUP(sid), d = id && DISH(id), g = i !== '' && s.lists[i], n = d ? d.n : g ? 0 : dishesOf(sid).reduce((q, x) => q + x.n, 0);
    open(`<div class="pad"><h2>להסיר את ${esc(d ? d.name : g ? g.name : s.name)}?</h2><p>${d ? 'המנה לא תופיע יותר בתפריט. אפשר להוסיף אותה שוב בכל רגע.' : g ? 'במנות של ' + esc(s.name) + ' לא יבחרו יותר ' + esc(g.name) + '. הזמנות שכבר נרשמו לא משתנות.' : 'הספק וכל המנות שלו לא יופיעו יותר. אם מוסיפים שוב ספק באותו השם, המנות חוזרות איתו.'}</p>${saved(n)}${btn('ermgo', v, 'הסרה', 'x f')}${btn('close', '', 'להשאיר', 't f')}</div>`);
  },
  async ermgo(v) { const [sid, id, i] = v.split('|'), g = i !== '' && SUP(sid).lists[i]; await rpc('admin_remove', { p_supplier: +sid, p_dish: id ? +id : null, p_list: g ? g.name : null }); close(); await load(); toast('הוסר מהתפריט'); },
  async make(v) { const o = made = await rpc('admin_create_order', { p_day: A.day, p_supplier: +v }); file = await makePdf(o); const sh = navigator.canShare?.({ files: [file] }); open(`${X}<div class="pad"><div><h2>ההזמנה מוכנה</h2><p>${esc(o.supplier)}, יום ${DN[dow(o.day)]} ${dm(o.day)}. ${o.people.length === 1 ? 'מנה אחת' : o.people.length + ' מנות'}${docSpare(o) ? `, מתוכן ${docSpare(o)} ספייר` : ''}, עם השם של מי שהזמין ליד כל מנה.</p></div>${A.open ? '<p class="warn">ההזמנות ליום הזה עוד פתוחות, והכמויות יכולות להשתנות.</p>' : ''}<div class="two">${btn('dl', 'pdf', 'הורד PDF')}${btn('dl', 'docx', 'הורד DOCX')}</div>${sh ? btn('share', '', 'שיתוף לספק', 't f') : ''}${o.contact || o.phone || o.place ? '' : '<p class="mut sm">אפשר להוסיף איש קשר, טלפון ויעד למשלוח בהגדרות.</p>'}</div>`); await load(); },
  dl(v) { save(v === 'pdf' ? file : makeDocx(made)); },
  async share() { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא זמין כאן. אפשר להוריד את הקובץ'); } },
  async approve(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'approved' }); await load(); toast(p.name + ' אושר להזמנות'); },
  async reject(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'blocked' }); await load(); toast('הבקשה נדחתה'); },
  edit(v) { const p = P.find(x => x.id === v); open(`${X}<form class="pad" id="pform" data-id="${v}"><div><h2>${esc(p.name)}</h2><p class="mut sm" dir="ltr" style="text-align:right">${esc(p.email)}</p><p class="mut sm">${p.orders} הזמנות עד היום</p></div><label class="fl" for="pn">שם מלא<input id="pn" required minlength="4" maxlength="60" value="${esc(p.name)}"></label><label class="fl" for="pc">מחזור<select id="pc"><option value="">לא הוזן</option>${[...new Set([...CF.cohorts, ...(p.cohort ? [p.cohort] : [])])].map(c => `<option value="${esc(c)}" ${c === p.cohort ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label class="fl" for="pr">הרשאה<select id="pr" ${p.self ? 'disabled' : ''}><option value="cadet">רגילה: הזמנה לעצמו בלבד</option><option value="admin" ${p.role === 'admin' ? 'selected' : ''}>ניהול: רואה את כולם ומנהל</option></select></label><label class="fl" for="ps">גישה<select id="ps" ${p.self ? 'disabled' : ''}><option value="approved">פעיל</option><option value="blocked" ${p.status === 'blocked' ? 'selected' : ''}>חסום</option></select></label><button class="btn f">שמירה</button>${p.self ? '' : `<button type="button" class="btn x f" data-a="del" data-v="${v}">מחיקת המשתמש</button>`}</form>`); },
  del(v) { const p = P.find(x => x.id === v); open(`<div class="pad"><h2>למחוק את ${esc(p.name)}?</h2><p>השם, המייל וכל ההזמנות שלו יימחקו. אי אפשר לשחזר. מי שנמחק יכול להירשם שוב, וכדי למנוע כניסה צריך לחסום.</p>${btn('dodel', v, 'מחיקה לצמיתות', 'x f')}${btn('close', '', 'חזרה', 't f')}</div>`); },
  async dodel(v) { await rpc('admin_delete_person', { p_id: v }); close(); await load(); toast('המשתמש נמחק'); },
  co(v) { CO = v; draw(); },
  coed() { open(`${X}<form class="pad" id="cform"><div><h2>עריכת המחזורים</h2><p class="mut">אם משנים שם של מחזור, הוא משתנה גם אצל מי שכבר רשום בו. אם מסירים מחזור, נרשמים חדשים לא יראו אותו, ומי שכבר רשום בו נשאר.</p></div><div id="its">${CF.cohorts.map(x => item(x, x)).join('')}</div><button type="button" class="btn t f s" data-a="itadd">עוד מחזור</button><button class="btn f">שמירה</button></form>`); },
  async auto(v) { await rpc('admin_auto_close', { p_on: !!v }); await reload(); toast(v ? 'סגירה אוטומטית דלוקה' : 'סגירה אוטומטית כבויה'); },
  async ssave() { await rpc('admin_save_settings', { p_cutoff: $('cut').value || CF.cutoff, p_sunday: $('sun').value || DS.sunday_cutoff, p_arrival: $('arr').value || CF.arrival, p_contact: $('con').value, p_phone: $('tel').value, p_place: $('plc').value }); await load(); toast('ההגדרות נשמרו'); },
  week() { const n = DS.next; open(`${X}<div class="pad"><div><h2>פתיחת הזמנות לשבוע הבא</h2><p>ההזמנות לימים ${dm(n)} עד ${dm(addDay(n, 4))} ייפתחו לכולם.</p></div><p class="warn">כל ההזמנות של השבוע שנגמר יימחקו לצמיתות, כולל ההזמנות שנוצרו לספקים. אי אפשר לשחזר אותן.</p><p class="mut">הנרשמים, הספקים, התפריט וההגדרות נשארים, וגם היסטוריית ההזמנות שכל אחד רואה בפרופיל שלו.</p>${btn('weekgo', n, 'מחיקה ופתיחת השבוע', 'x f')}${btn('close', '', 'חזרה', 't f')}</div>`); },
  async weekgo(v) { await rpc('admin_open_week', { p_week: v }); A = null; close(); await load(); toast('ההזמנות לשבוע הבא נפתחו'); },
  async dayclose(v) { const [d, c] = v.split('|'); await rpc('admin_close_day', { p_day: d, p_closed: !!c }); await load(); toast(`יום ${DN[dow(d)]} ${dm(d)} ${c ? 'נסגר' : 'נפתח'}`); }
};
// The settings page is drawn again after a change made beside its form: what was typed and not saved yet stays.
async function reload() { const f = ['cut', 'sun', 'arr', 'con', 'tel', 'plc'], t = f.map(i => $(i).value); await load(); f.forEach((i, k) => $(i).value = t[k]); }
const FORM = {
  async cform() { await rpc('admin_save_cohorts', { p_items: items() }); close(); await reload(); toast('המחזורים נשמרו'); },
  async sform(f) { await rpc('admin_edit_supplier', { p_id: f.dataset.id ? +f.dataset.id : null, p_name: $('sn').value }); close(); await load(); toast(f.dataset.id ? 'נשמר' : 'הספק נוסף. עכשיו מוסיפים לו מנות'); },
  async dform(f) { await rpc('admin_edit_dish', { p_id: f.dataset.id ? +f.dataset.id : null, p_supplier: +f.dataset.sup, p_name: $('dn').value, p_description: $('dd').value, p_kind: $('dk').value, p_options: [...f.querySelectorAll('[name=dl]:checked')].map(c => c.value) }); const n = $('dn').value.trim(); close(); await load(); toast(n + (f.dataset.id ? ': נשמר' : ': נוסף לתפריט')); },
  async lform(f) {
    const it = items(), ds = [...f.querySelectorAll('[name=ld]:checked')].map(c => +c.value), must = f.querySelector('[name=must]').checked, max = +$('lmax').value;
    if (!it.length) return toast('צריך לכתוב לפחות אפשרות אחת'); if (!ds.length) return toast('צריך לסמן לפחות מנה אחת');
    if (new Set(it.map(x => x.name)).size < it.length) return toast('אותה אפשרות כתובה פעמיים');
    await rpc('admin_edit_list', { p_supplier: +f.dataset.sup, p_was: f.dataset.was || null, p_options: { name: $('ln').value, min: must ? Math.min(max, Math.max(1, +f.dataset.min)) : 0, max, items: it }, p_dishes: ds }); close(); await load(); toast('נשמר');
  },
  async reg(f) { await rpc('app_register', { p_name: $('nm').value, p_cohort: f.co.value }); return start(); },
  async pform(f) { const p = P.find(x => x.id === f.dataset.id); await rpc('admin_set_person', { p_id: p.id, p_name: $('pn').value, p_role: $('pr').value, p_status: $('ps').value, p_cohort: $('pc').value }); close(); await load(); toast('נשמר'); }
};
async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { toast(errText(e)); } busy = false; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) run(() => ACT[b.dataset.a](b.dataset.v, b)); else if (e.target === dlg && !dlg.querySelector('#sform,#dform,#lform,#cform')) close(); });
document.addEventListener('submit', e => { e.preventDefault(); run(() => FORM[e.target.id](e.target)); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest?.('.it') && e.target.tagName === 'INPUT') { e.preventDefault(); ACT.itadd(); } });
document.addEventListener('input', e => { if (e.target.id === 'lmax') e.target.dataset.want = e.target.value; if (e.target.closest('.it')) counts(); if (e.target.id === 'q') { F = e.target.value; draw(); } if (e.target.id === 'dq') { const f = e.target.value.trim(); for (const b of $('dl').children) b.hidden = !b.textContent.includes(f); } });
dlg.addEventListener('close', () => sel = null);

document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !dlg.open && !busy && tab !== 'settings') me.status === 'approved' ? load() : start(); });
start();
navigator.serviceWorker?.register('sw.js').catch(() => { }); // keeps the site's files on the device, see sw.js
})();
