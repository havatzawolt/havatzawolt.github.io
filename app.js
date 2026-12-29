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
let me = null, H = null, day = null, view = 'home', tab = 'orders', A = null, F = '', P = [], CF = null, DS = null, OFF = [], M = null, MD = '', sel = null, busy = false;

function toast(m) { const t = $('toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 3500); }
const errText = e => /fetch|network/i.test(e?.message || '') ? 'אין חיבור לשרת. כדאי לבדוק אינטרנט ולנסות שוב' : e?.message || 'משהו השתבש, כדאי לנסות שוב';
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; }
const btn = (a, v, t, c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const sw = (a, v, on, l) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-a="${a}" data-v="${esc(v)}"></button>`;
const logo = () => `<img src="${esc(C.logo)}" alt="" width="42" height="42">`;
const I = { back: '<path d="M5 12h14M13 6l6 6-6 6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-5 4-6 8-6s7 1 8 6"/>', orders: '<path d="M5 8h14l-1 12H6ZM9 8a3 3 0 0 1 6 0"/>', menu: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };
I.people = I.user;
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
// Each supplier has one drawn banner (art.js), chosen by what it sells.
const scene = l => l.length && l.every(d => d.kind === 'meat' || d.kind === 'veg') ? 'trays' : l.some(d => d.kind === 'pasta') ? 'plates' : 'other';
const banner = l => `<div class="im"><img src="${ART(scene(l))}" alt=""></div>`;
const one = kind => `<div class="im one ${kind === 'meat' || kind === 'veg' ? 'y' : ''}"><img src="${ART(kind === 'meat' || kind === 'veg' ? 'tray' : kind)}" alt=""></div>`;
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' ו' + l[l.length - 1] : l.join('');
function open(html, keep) {
  const f = keep && dlg.contains(document.activeElement) ? document.activeElement.dataset : null, y = keep ? dlg.scrollTop : 0;
  dlg.innerHTML = html; dlg.className = html.includes('class="foot"') ? 'page' : ''; if (!dlg.open) dlg.showModal(); dlg.scrollTop = y;
  if (f?.a) [...dlg.querySelectorAll('[data-a]')].find(b => b.dataset.a === f.a && b.dataset.v === f.v)?.focus({ preventScroll: true });
}
const close = () => { if (dlg.open) dlg.close(); sel = null; };
const X = '<button class="x" data-a="close" aria-label="סגירה">×</button>', BACK = `<button class="x" data-a="close" aria-label="חזרה">${ic('back')}</button>`;

/* sign-in */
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
  if (!C.google) { $('gmsg').hidden = false; $('gmsg').textContent = 'הכניסה עם גוגל תיפתח בקרוב.'; return; }
  if (window.google?.accounts) return draw();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = draw; s.onerror = fail; document.head.append(s);
}
async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return login();
  try { me = await rpc('app_me'); } catch (e) { app.innerHTML = `<div class="center"><h1>לא הצלחנו להתחבר</h1><p class="mut">${esc(errText(e))}</p>${btn('retry', '', 'ניסיון נוסף')}${btn('out', '', 'התנתקות', 't')}</div>`; return; }
  if (!me.registered) { app.innerHTML = `<div class="center">${logo()}<form id="reg"><h1>נעים להכיר</h1><label class="fl" for="nm">שם מלא<input id="nm" autocomplete="name" maxlength="60" required></label><button class="btn f">המשך</button></form>${btn('out', '', 'התנתקות', 't s')}</div>`; return; }
  if (me.status !== 'approved') { app.innerHTML = `<div class="center"><h1>${me.status === 'pending' ? 'הבקשה נשלחה לסגל' : 'אין לך גישה למערכת'}</h1><p class="mut">${me.status === 'pending' ? 'אחרי האישור אפשר להזמין. הדף מתעדכן כשחוזרים אליו.' : 'אם זו טעות, כדאי לפנות לסגל.'}</p>${me.status === 'pending' ? btn('retry', '', 'בדיקה אם אושר') : ''}${btn('out', '', 'התנתקות', 't')}</div>`; return; }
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
const topbar = () => view === 'home'
  ? `<header class="top"><div class="in">${logo()}${me.role === 'admin' ? '<button class="lnk" data-a="view" data-v="admin">מעבר לניהול</button>' : ''}<button class="rd" data-a="acct" aria-label="החשבון שלי">${ic('user')}</button></div></header>`
  : `<header class="top adm"><div class="in wide">${logo()}<nav class="tabs" aria-label="ניהול">${[['orders', 'הזמנות'], ['people', 'נרשמים'], ['menu', 'תפריט'], ['settings', 'הגדרות']].map(([v, n]) => `<button data-a="tab" data-v="${v}" aria-pressed="${tab === v}">${ic(v)}${n}</button>`).join('')}</nav><button class="lnk" data-a="view" data-v="home">מעבר להזמנה שלי</button></div></header>`;
const late = d => new Date(d.deadline) <= new Date();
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
const NOSUP = 'ספק סגור להזמנות ביום זה', NODISH = 'המנה אינה זמינה';
const about = l => l.length > 1 && same(l) ? and([main(l), ...l[0].options.map(g => g.name)]) : l.map(d => d.name).join(', ').replace(/, ([^,]*)$/, ' או $1');
const venues = () => `<div class="venues">${sups().map(s => { const l = H.dishes.filter(x => x.supplier_id === s.id), off = today().no_suppliers.includes(s.id); return `<button class="card venue" data-a="sup" data-v="${s.id}" ${off ? 'disabled' : ''}>${banner(l)}<span class="vt"><span><h2>${esc(s.name)}</h2><span class="${off ? 'r' : 'mut'}">${off ? NOSUP : esc(about(l))}</span></span>${off ? '' : when()}</span></button>`; }).join('') || '<p class="mut">אין כרגע מנות פתוחות.</p>'}</div>`;
const when = () => `<span class="tm"><b>${H.arrival}</b>הגעה</span>`;

const note = (d, o) => { const bad = (o.prefs || '').split(/, | · /).filter(i => OFF.some(b => b.s === o.supplier_id && b.i === i && (b.day === null || b.day === d.day))), m = d.no_suppliers.includes(o.supplier_id) ? NOSUP : d.no_dishes.includes(o.dish_id) || (o.gone && d.open) ? NODISH : bad.length ? 'לא זמין ביום זה: ' + esc(bad.join(', ')) : d.open && o.missing ? 'לא נבחרו העדפות למנה' : ''; return m ? `<p class="warn">${m}.${d.open ? ' כדאי להחליף מנה.' : ' כדאי לפנות לסגל.'}</p>` : ''; };
function home() {
  const d = today();
  if (!d) return '<h1>בא לי לאכול</h1><p class="mut">אין כרגע ימים פתוחים להזמנה.</p>';
  const over = H.today > H.days[H.days.length - 1].day, o = d.order;
  const got = o ? (o.prefs || '').split(/, | · /).filter(Boolean) : [], bare = got[0] === 'בלי תוספות', side = o && /עם סלט/.test(o.description || '');
  const what = bare ? (side ? 'סלט, ' : '') + got[0] : and([...got, ...(side ? ['סלט'] : [])]);
  const body = o ? `<section class="card order">${one(o.kind)}<div class="od"><div class="row"><div class="g"><p class="k">הוזמן מ${esc(o.supplier)} ליום ${DN[dow(d.day)]}</p><h1>${esc(o.dish)}</h1>${what ? `<p class="mut">${esc(what)}</p>` : ''}</div>${when()}</div>${note(d, o)}${d.open ? `<div class="two">${btn('swap', '', 'החלפת מנה', 't')}${btn('cancel', d.day, 'ביטול ההזמנה', 'n')}</div>` : ''}</div></section>`
    : d.open ? venues() : `<section class="empty"><h2>${over ? 'השבוע נגמר' : 'יום ' + DN[dow(d.day)] + ' סגור להזמנות'}</h2><p class="mut">${over ? 'ההזמנות לשבוע הבא עוד לא נפתחו.' : 'לא רשומה לך הזמנה ליום הזה.'}</p></section>`;
  return `<h1>${o ? 'הצהריים שלך' : 'בא לי לאכול'}</h1>
  <div class="days" role="group" aria-label="בחירת יום">${H.days.map(x => `<button class="day ${x.order ? 'has' : ''}" data-a="day" data-v="${x.day}" aria-pressed="${x.day === day}">${DN[dow(x.day)]}<b>${dm(x.day)}</b>${st(x.open)}${x.order ? '<i class="ck" role="img" aria-label="הוזמן"></i>' : ''}</button>`).join('')}</div>
  ${body}${d.open ? `<p class="mut">${late(d) ? 'היום פתוח להזמנות עד שהסגל יסגור אותו' : (o ? 'אפשר לשנות עד ' : 'אפשר להזמין ולשנות עד ') + dl(d.deadline)}</p>` : ''}`;
}
const pickTitle = g => `בחר ${g.name}` + (g.max === 1 ? '' : g.min === g.max ? ` (${g.max})` : ` (עד ${g.max})`);
const ready = x => sel.dish && x.options.every(g => (sel.ch[g.name] || []).length >= Math.min(g.min, left(x, g, sel.days).length));
const box = (a, v, on, dis, t, sub) => `<button data-a="${a}" data-v="${v}" aria-pressed="${on}" ${dis ? 'disabled' : ''}><i></i><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
const groups = x => x.options.map((g, i) => { const c = sel.ch[g.name] || [], ok = left(x, g, sel.days); return `<section><h3>${esc(pickTitle(g))}</h3>${ok.length < g.min ? `<p class="mut sm">נשארו ${ok.length}, מספיק לבחור אותן.</p>` : ''}<div class="picks ${g.max > 1 ? 'sq' : ''}" role="group" aria-label="${esc(g.name)}">${g.items.map((it, j) => { const on = c.includes(it), no = !ok.includes(it); return box('pref', i + '|' + j, on, no || (!on && g.max > 1 && c.length >= g.max), it, no && 'לא זמין'); }).join('')}</div></section>`; }).join('');
const selDish = () => list(sel.sup).find(y => y.id === sel.dish);
const mains = l => { const tr = same(l) && l.length > 1; return `<section><h3>בחר ${main(l)}</h3><div class="picks ${tr ? '' : 'long'}" role="group" aria-label="${main(l)}">${l.map(d => { const off = !sel.person && H.days.some(y => sel.days.includes(y.day) && dishOff(d, y)); return box('main', d.id, d.id === sel.dish, off, d.name, off ? NODISH : tr ? '' : d.description); }).join('')}</div></section>`; };
function dishDlg(keep) {
  const l = list(sel.sup), x = selDish(), show = x || (same(l) && l[0]), n = sel.days.length, name = l[0].supplier, ok = x && ready(x);
  const head = sub => `${BACK}${same(l) && l.length > 1 ? one(l[0].kind) : banner(l)}<div class="pad"><div><h1>${esc(name)}</h1><p class="mut">${sub}</p></div>${mains(l)}${show ? groups(show) : ''}`;
  if (sel.person) return open(`${head(`${esc(A.people.find(p => p.id === sel.person).name)}, יום ${DN[dow(A.day)]} ${dm(A.day)}`)}</div><div class="foot"><button class="btn f" data-a="msave" ${ok ? '' : 'disabled'}>${!x ? 'קודם בוחרים מנה' : 'שמירה'}</button></div>`, keep);
  const days = H.days.filter(y => y.open), off = y => y.no_suppliers.includes(sel.sup) || (x && (dishOff(x, y) || (!sel.days.includes(y.day) && x.options.some(g => (sel.ch[g.name] || []).some(i => isOff(y.day, x.supplier_id, g.name, i))))));
  open(`${head((/עם סלט/.test(show?.description || '') ? 'מגיע עם סלט, ' : 'מגיע ') + 'בשעה ' + H.arrival)}
  <section><h3>לאילו ימים?</h3><div class="picks sq">${days.map(y => box('pick', y.day, sel.days.includes(y.day), off(y), DN[dow(y.day)] + ' ' + dm(y.day), off(y) ? 'לא זמין' : y.order && y.day !== day ? 'תחליף את ההזמנה הקיימת' : '')).join('')}</div></section>
  <p class="mut sm">ביום שיש בו הזמנה לא לוקחים פתק.</p></div><div class="foot"><button class="btn f" data-a="order" ${n && ok ? '' : 'disabled'}>${!x ? 'קודם בוחרים מנה' : !ok ? 'קודם בוחרים ' + esc(x.options.find(g => (sel.ch[g.name] || []).length < g.min)?.name || 'העדפות') : !n ? 'קודם בוחרים יום' : n > 1 ? `להזמין ל-${n} ימים` : 'להזמין ליום ' + DN[dow(sel.days[0])]}</button></div>`, keep);
}

/* admin */
const LS = l => l.map(x => x.dish + '|' + (x.prefs || '') + ':' + x.qty).sort().join();
const admin = () => ({ orders, people, menu, settings })[tab]();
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
  const week = `<div class="week">${btn('week', '', 'פתיחת הזמנות לשבוע הבא', DS.next ? '' : 't').replace('data-a', DS.next ? 'data-a' : 'disabled data-a')}${DS.next ? '' : '<p class="mut sm">הכפתור ייפתח כשהשבוע ייגמר, מיום שישי.</p>'}</div>`;
  return `${DS.next ? week : ''}<div class="days adm">${DS.days.map(d => `<div class="dayc"><button class="day" data-a="day" data-v="${d.day}" aria-pressed="${d.day === A.day}"><span class="dn">${DN[dow(d.day)]} <b>${dm(d.day)}</b>${st(d.open)}</span><strong aria-label="${d.n} הזמנות">${d.n}</strong></button>${d.day >= CF.today ? `<button class="btn s ${d.open ? 'x' : 't'}" data-a="dayclose" data-v="${d.day}|${d.open ? 1 : ''}" aria-label="${d.open ? 'סגירת' : 'פתיחת'} יום ${DN[dow(d.day)]}">${d.open ? 'סגירה' : 'פתיחה'}</button>` : ''}</div>`).join('')}</div>
  <div class="ttl"><h1>יום ${DN[dow(A.day)]} ${dm(A.day)}</h1><span class="${A.open ? 'k' : 'r'}">${!A.open ? 'סגור להזמנות' : late(A) ? 'פתוח עד סגירה ידנית' : 'פתוח עד ' + dl(A.deadline)}</span></div>
  <div class="board"><section class="card sum"><h2>הזמינו צהריים</h2><div class="huge">${got}</div><p class="mut">מתוך ${all} רשומים</p>${bar(got, all)}${btn('list', 0, 'הצג שמות', 't f')}</section>
  ${A.suppliers.map(s => { const n = s.lines.reduce((q, l) => q + l.qty, 0), ch = s.last && LS(s.last.lines) !== LS(s.lines); return `<section class="card sup">${banner(CF.dishes.filter(d => d.supplier_id === s.id))}<div class="od"><div class="row"><h2 class="g">${esc(s.name)}</h2><span class="tm big"><b>${n}</b>${n === 1 ? 'הזמנה' : 'הזמנות'}</span></div>
    ${s.last && !A.open ? `<p class="${ch ? 'warn' : 'k'}">${ch ? (n ? 'ההזמנות השתנו מאז שנוצר המסמך ב-' : 'אין יותר הזמנות. קיים מסמך קודם מ-') : 'המסמך נוצר ב-'}${dm(new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(s.last.at)))} ${hm(s.last.at)}</p>` : ''}
    <div class="two"><button class="btn" data-a="make" data-v="${s.id}" ${n && !A.open ? '' : 'disabled'}>צור הזמנה</button><button class="btn t" data-a="list" data-v="${s.id}" ${n ? '' : 'disabled'}>הצג הזמנות</button></div>${n && A.open ? '<p class="mut sm">אפשר ליצור הזמנה אחרי שהיום נסגר.</p>' : ''}</div></section>`; }).join('')}</div>${DS.next ? '' : week}`;
}
function people() {
  const f = F.trim(), pend = P.filter(p => p.status === 'pending'), rest = P.filter(p => p.status !== 'pending' && (!f || p.name.includes(f) || p.email.includes(f.toLowerCase())));
  return `<h1>${P.filter(p => p.status === 'approved').length} רשומים</h1>${pend.length ? `<section class="card form"><h2>${pend.length} מחכים לאישור</h2><div class="list">${pend.map(p => `<div class="wrap"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span>${btn('approve', p.id, 'אישור', 's')}${btn('reject', p.id, 'דחייה', 'x s')}</div>`).join('')}</div></section>` : ''}
  <section class="card form"><label class="fl" for="q">חיפוש לפי שם או מייל<input id="q" type="search" value="${esc(F)}"></label><div class="list">${rest.map(p => `<button data-a="edit" data-v="${p.id}"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span><span class="tag ${p.status === 'blocked' ? 'r' : p.role === 'admin' ? 'c' : ''}">${p.status === 'blocked' ? 'חסום' : p.role === 'admin' ? 'מנהל' : 'חניך'}</span></button>`).join('') || '<p class="mut">אין שמות להצגה.</p>'}</div></section>`;
}
function menu() {
  const per = MD && M, days = DS.days.filter(d => d.day >= CF.today);
  const line = (name, on, v, gen) => `<div class="${on ? '' : 'na'}"><span class="g">${esc(name)}</span><span class="st">${gen ? 'לא זמין בכל הימים' : on ? 'זמין' : 'לא זמין'}</span>${gen ? '' : sw('avail', JSON.stringify(v), on, name + ' זמין')}</div>`;
  return `<h1>תפריט</h1><div class="chips" role="group" aria-label="לאילו ימים"><button data-a="mday" data-v="" aria-pressed="${!MD}">כל הימים</button>${days.map(d => `<button data-a="mday" data-v="${d.day}" aria-pressed="${MD === d.day}">${DN[dow(d.day)]} ${dm(d.day)}</button>`).join('')}</div>
  <p class="mut sm">${MD ? 'השינויים כאן חלים רק על יום ' + DN[dow(MD)] + ' ' + dm(MD) + '.' : 'השינויים כאן חלים על כל הימים.'} הזמנות שכבר נרשמו לא מתבטלות.</p>
  <div class="cols">${CF.suppliers.map(s => { const l = CF.dishes.filter(d => d.supplier_id === s.id), ps = per && M.suppliers.find(x => x.id === s.id), son = per ? s.active && !ps?.blocked : s.active;
    return `<section class="card menu">${banner(l)}<div class="od"><div class="row"><h2 class="g">${esc(s.name)}</h2><span class="st ${son ? '' : 'no'}">${son ? 'זמין' : 'לא זמין'}</span>${per && !s.active ? '' : sw('avail', JSON.stringify(['s', s.id, !son]), son, s.name + ' זמין')}</div>
    <div class="list ${son ? '' : 'dim'}"><h3>${l.length && l.every(d => d.kind === 'meat') ? 'מנות בשריות' : 'מנות'}</h3>${l.map(d => { const on = d.active && !(per && ps?.dishes.find(x => x.id === d.id)?.blocked); return line(d.name, on, ['d', d.id, !on], per && !d.active); }).join('')}
    ${allOpts(s.id).map(g => `<h3>${esc(g.name)}</h3>` + g.items.map(i => { const gen = isOff(null, s.id, g.name, i), on = !isOff(MD || null, s.id, g.name, i); return line(i, on, ['o', s.id, !on, g.name, i], per && gen); }).join('')).join('')}</div></div></section>`; }).join('')}</div>`;
}
function settings() {
  const c = CF;
  return `<h1>הגדרות</h1><section class="card form">
  <label class="fl" for="cut">שעת סגירה, ערב לפני, ימי שני עד חמישי<input id="cut" type="time" value="${c.cutoff}"></label>
  <label class="fl" for="sun">הזמנות ליום ראשון נסגרות במוצאי שבת בשעה<input id="sun" type="time" value="${DS.sunday_cutoff}"></label>
  <label class="fl" for="arr">שעת הגעה למתחם<input id="arr" type="time" value="${c.arrival}"></label>${btn('ssave', '', 'שמירה', 'f')}</section>`;
}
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
  view(v) { close(); view = v; F = ''; return load(); }, tab(v) { tab = v; F = ''; return load(); },
  day(v) { if (view === 'home') { day = v; draw(); } else { A.day = v; return load(); } },
  acct() { open(`${X}<div class="pad"><h2>${esc(H?.name || '')}</h2>${me.role === 'admin' ? btn('view', 'admin', 'מעבר לניהול', 't f') : ''}${btn('out', '', 'התנתקות', 'n f')}</div>`); },
  pick(v) { sel.days = sel.days.includes(v) ? sel.days.filter(x => x !== v) : [...sel.days, v]; dishDlg(true); },
  pref(v) { const [i, j] = v.split('|'), g = (selDish() || list(sel.sup)[0]).options[i], it = g.items[j], c = sel.ch[g.name] || []; sel.ch[g.name] = c.includes(it) ? c.filter(x => x !== it) : g.max === 1 ? [it] : [...c, it]; dishDlg(true); },
  main(v) { sel.dish = +v; const x = selDish(); sel.ch = Object.fromEntries(x.options.map(g => [g.name, (sel.ch[g.name] || []).filter(i => g.items.includes(i))])); dishDlg(true); },
  sup(v) { sel = { sup: +v, dish: null, days: today()?.open ? [day] : [], ch: {} }; dishDlg(); },
  swap() { open(`${X}<div class="pad"><h1>החלפת מנה</h1>${venues()}</div>`); },
  async order() {
    const n = sel.days.length, d = sel.days[0], x = selDish(), c = x.options.flatMap(g => g.items.filter(i => (sel.ch[g.name] || []).includes(i)));
    await rpc('app_order', { p_days: sel.days, p_dish: sel.dish, p_choices: sel.ch }); close(); if (!H.days.some(y => y.day === day && y.order)) day = d; await load();
    open(`${one(x.kind)}<div class="pad"><div><h1>ההזמנה נקלטה</h1><p>${esc(x.name)}${c.length ? ' עם ' + esc(and(c)) : ''}</p><p class="mut">${n > 1 ? n + ' ימים' : 'יום ' + DN[dow(d)] + ' ' + dm(d)}, מגיע בשעה ${H.arrival}</p></div>${btn('close', '', 'סגירה', 'f')}</div>`);
  },
  cancel(v) { open(`<div class="pad"><h2>לבטל את ההזמנה ליום ${DN[dow(v)]}?</h2><p class="mut">אפשר להזמין שוב עד הסגירה.</p>${btn('docancel', v, 'ביטול ההזמנה', 'x f')}${btn('close', '', 'להשאיר', 't f')}</div>`); },
  async docancel(v) { await rpc('app_cancel', { p_day: v }); close(); await load(); toast('ההזמנה בוטלה'); },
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
  async make(v) { const o = await rpc('admin_create_order', { p_day: A.day, p_supplier: +v }); file = await makePdf(o); save(file); const sh = navigator.canShare?.({ files: [file] }); open(`${X}<div class="pad"><h2>המסמך מוכן</h2><p>${esc(o.supplier)}, יום ${DN[dow(o.day)]} ${dm(o.day)}. ${o.lines.reduce((s, l) => s + l.qty, 0)} מנות, בלי שמות.</p>${A.open ? '<p class="warn">ההזמנות ליום הזה עוד פתוחות, והכמויות יכולות להשתנות.</p>' : ''}${sh ? btn('share', '', 'שיתוף לספק', 'f') : ''}${btn('again', '', 'הורדה נוספת', 't f')}</div>`); await load(); },
  async share() { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא זמין כאן. הקובץ כבר ירד למכשיר'); } }, again() { save(file); },
  async approve(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'approved' }); await load(); toast(p.name + ' אושר להזמנות'); },
  async reject(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'blocked' }); await load(); toast('הבקשה נדחתה'); },
  edit(v) { const p = P.find(x => x.id === v); open(`${X}<form class="pad" id="pform" data-id="${v}"><div><h2>${esc(p.name)}</h2><p class="mut sm" dir="ltr" style="text-align:right">${esc(p.email)}</p><p class="mut sm">${p.orders} הזמנות עד היום</p></div><label class="fl" for="pn">שם מלא<input id="pn" required minlength="4" maxlength="60" value="${esc(p.name)}"></label><label class="fl" for="pr">הרשאה<select id="pr" ${p.self ? 'disabled' : ''}><option value="cadet">חניך: מזמין לעצמו בלבד</option><option value="admin" ${p.role === 'admin' ? 'selected' : ''}>מנהל: רואה את כולם ומנהל</option></select></label><label class="fl" for="ps">גישה<select id="ps" ${p.self ? 'disabled' : ''}><option value="approved">פעיל</option><option value="blocked" ${p.status === 'blocked' ? 'selected' : ''}>חסום</option></select></label><button class="btn f">שמירה</button>${p.self ? '' : `<button type="button" class="btn x f" data-a="del" data-v="${v}">מחיקת המשתמש</button>`}</form>`); },
  del(v) { const p = P.find(x => x.id === v); open(`<div class="pad"><h2>למחוק את ${esc(p.name)}?</h2><p>השם, המייל וכל ההזמנות שלו יימחקו. אי אפשר לשחזר. מי שנמחק יכול להירשם שוב, וכדי למנוע כניסה צריך לחסום.</p>${btn('dodel', v, 'מחיקה לצמיתות', 'x f')}${btn('close', '', 'חזרה', 't f')}</div>`); },
  async dodel(v) { await rpc('admin_delete_person', { p_id: v }); close(); await load(); toast('המשתמש נמחק'); },
  async ssave() { await rpc('admin_save_settings', { p_cutoff: $('cut').value || CF.cutoff, p_sunday: $('sun').value || DS.sunday_cutoff, p_arrival: $('arr').value || CF.arrival }); await load(); toast('ההגדרות נשמרו'); },
  week() { const n = DS.next; open(`${X}<div class="pad"><div><h2>פתיחת הזמנות לשבוע הבא</h2><p>ההזמנות לימים ${dm(n)} עד ${dm(addDay(n, 4))} ייפתחו לכולם.</p></div><p class="warn">כל ההזמנות של השבוע שנגמר יימחקו לצמיתות, כולל ההזמנות שנוצרו לספקים. אי אפשר לשחזר אותן.</p><p class="mut">הנרשמים, הספקים, התפריט וההגדרות נשארים.</p>${btn('weekgo', n, 'מחיקה ופתיחת השבוע', 'x f')}${btn('close', '', 'חזרה', 't f')}</div>`); },
  async weekgo(v) { await rpc('admin_open_week', { p_week: v }); A = null; close(); await load(); toast('ההזמנות לשבוע הבא נפתחו'); },
  async dayclose(v) { const [d, c] = v.split('|'); await rpc('admin_close_day', { p_day: d, p_closed: !!c }); await load(); toast(`יום ${DN[dow(d)]} ${dm(d)} ${c ? 'נסגר' : 'נפתח'}`); }
};
const FORM = {
  async reg() { await rpc('app_register', { p_name: $('nm').value }); return start(); },
  async pform(f) { const p = P.find(x => x.id === f.dataset.id); await rpc('admin_set_person', { p_id: p.id, p_name: $('pn').value, p_role: $('pr').value, p_status: $('ps').value }); close(); await load(); toast('נשמר'); }
};
async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { toast(errText(e)); } busy = false; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) run(() => ACT[b.dataset.a](b.dataset.v, b)); else if (e.target === dlg) close(); });
document.addEventListener('submit', e => { e.preventDefault(); run(() => FORM[e.target.id](e.target)); });
document.addEventListener('input', e => { if (e.target.id === 'q') { F = e.target.value; draw(); } if (e.target.id === 'dq') { const f = e.target.value.trim(); for (const b of $('dl').children) b.hidden = !b.textContent.includes(f); } });
dlg.addEventListener('close', () => sel = null);

document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !dlg.open && !busy && tab !== 'settings') me.status === 'approved' ? load() : start(); });
start();
})();
