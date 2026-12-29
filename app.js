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
const dl = t => 'יום ' + new Date(t).toLocaleDateString('he-IL', { weekday: 'long', timeZone: TZ }).replace('יום ', '') + ' בשעה ' + hm(t);
let me = null, H = null, day = null, view = 'home', tab = 'orders', A = null, F = '', P = [], CF = null, sel = null, busy = false, sup = null;

function toast(m) { const t = $('toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 3500); }
const errText = e => /fetch|network/i.test(e?.message || '') ? 'אין חיבור לשרת. כדאי לבדוק אינטרנט ולנסות שוב' : e?.message || 'משהו השתבש, כדאי לנסות שוב';
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; }
const btn = (a, v, t, c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const sw = (a, v, on, l) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-a="${a}" data-v="${esc(v)}"></button>`;
const logo = () => `<img src="${esc(C.logo)}" alt="" width="42" height="42">`;
const ART = {
  pasta: ['#FFE9B8', '<ellipse cx="160" cy="88" rx="104" ry="58" fill="#fff"/><ellipse cx="160" cy="86" rx="78" ry="41" fill="#F3EFE4"/><g fill="none" stroke="#EDB94A" stroke-width="7" stroke-linecap="round"><path d="M102 92c18-34 48 18 66-10s34 12 50-6"/><path d="M106 78c22 22 34-26 58-4s32-18 50 2"/><path d="M112 106c24-22 40 14 62-6s26 6 38-6"/></g><path d="M130 74c10-16 52-18 62 0 6 16-14 20-31 20s-38-4-31-20z" fill="#E2603F"/><path d="M158 72c4-12 16-14 22-10-2 8-12 14-22 10z" fill="#4E9A3B"/>'],
  salad: ['#D9EFC9', '<path d="M64 74h192c0 46-40 74-96 74s-96-28-96-74z" fill="#fff"/><g fill="#6DB651"><circle cx="98" cy="66" r="22"/><circle cx="138" cy="54" r="25"/><circle cx="184" cy="56" r="25"/><circle cx="222" cy="66" r="22"/></g><g fill="#D8433B"><circle cx="118" cy="66" r="11"/><circle cx="206" cy="60" r="11"/></g><g fill="#F08A3C"><rect x="150" y="50" width="30" height="8" rx="4" transform="rotate(-24 165 54)"/><rect x="82" y="58" width="26" height="8" rx="4" transform="rotate(20 95 62)"/></g><circle cx="164" cy="70" r="10" fill="#CDEBB4"/><path d="M64 74h192v8H65z" fill="#EDF0F0"/>'],
  bowl: ['#FBE3CF', '<ellipse cx="160" cy="88" rx="104" ry="58" fill="#fff"/><ellipse cx="160" cy="86" rx="82" ry="43" fill="#EBCF9C"/><path d="M108 88c6-26 98-28 104 0-10 20-94 22-104 0z" fill="#DDB877"/><ellipse cx="160" cy="86" rx="28" ry="14" fill="#C7A23A"/><g fill="#F6E3B8"><circle cx="150" cy="84" r="6"/><circle cx="166" cy="80" r="6"/><circle cx="164" cy="92" r="6"/></g><g fill="#4E9A3B"><circle cx="122" cy="80" r="4"/><circle cx="196" cy="94" r="4"/><circle cx="188" cy="74" r="4"/></g>']
};
const pic = k => ART[k] ? `<svg viewBox="0 0 320 170" aria-hidden="true"><rect width="320" height="170" fill="${ART[k][0]}"/><ellipse cx="160" cy="152" rx="100" ry="9" fill="#000" opacity=".1"/>${ART[k][1]}</svg>` : `<svg viewBox="0 0 320 170" aria-hidden="true"><rect width="320" height="170" fill="${k === 'veg' ? '#D9EFC9' : '#FFDFC2'}"/><ellipse cx="160" cy="152" rx="122" ry="10" fill="#000" opacity=".1"/><rect x="42" y="26" width="236" height="122" rx="22" fill="#fff"/><rect x="54" y="38" width="122" height="98" rx="13" fill="#EDF0F0"/><rect x="186" y="38" width="80" height="44" rx="11" fill="#EDF0F0"/><rect x="186" y="92" width="80" height="44" rx="11" fill="#EDF0F0"/>${k === 'veg'
  ? '<path d="M66 104c0-30 22-52 49-52s49 22 49 52c0 14-98 14-98 0z" fill="#6A3E7C"/><path d="M76 102c2-22 18-38 39-38s37 16 39 38c-10 7-68 7-78 0z" fill="#F0DDA8"/><g fill="#D8433B"><circle cx="100" cy="88" r="7"/><circle cx="124" cy="80" r="7"/><circle cx="136" cy="97" r="6"/></g><g fill="#4E9A3B"><circle cx="112" cy="99" r="5"/><circle cx="90" cy="100" r="4"/><circle cx="110" cy="74" r="4"/></g>'
  : '<path d="M68 92c0-26 24-40 50-38 28 2 46 18 44 38-2 22-24 34-50 32-26-1-44-12-44-32z" fill="#8A4A22"/><path d="M74 88c2-20 22-30 44-28 22 1 38 13 37 27-14 12-60 14-81 1z" fill="#B96A33"/><g stroke="#6B3514" stroke-width="5" stroke-linecap="round"><path d="M92 70l14 18M112 66l14 20M132 68l12 17"/></g>'}<path d="M194 76c2-18 14-28 32-28s30 10 32 28z" fill="#F4E3B0"/><g fill="#D9BE74"><circle cx="214" cy="64" r="2.5"/><circle cx="228" cy="58" r="2.5"/><circle cx="238" cy="68" r="2.5"/></g><g><circle cx="208" cy="116" r="12" fill="#5BAA45"/><circle cx="226" cy="110" r="11" fill="#D8433B"/><circle cx="243" cy="118" r="12" fill="#7CC45F"/><circle cx="226" cy="124" r="7" fill="#F3F7E6"/></g></svg>`;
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
    if (view === 'home') { H = await rpc('app_home'); if (!H.days.some(d => d.day === day)) day = (H.days.find(d => d.open && !d.order) || H.days.find(d => d.open) || H.days[0])?.day; }
    else if (tab === 'orders') { CF = await rpc('admin_config'); if (!A) { let d = CF.today; for (let i = 1; i < 8; i++) { d = addDay(CF.today, i); if (CF.weekdays.includes(dow(d))) break; } A = { day: d }; } A = await rpc('admin_day', { p_day: A.day }); }
    else if (tab === 'people') P = await rpc('admin_people');
    else CF = await rpc('admin_config');
    draw();
  } catch (e) { if (/הרשאה/.test(e.message || '')) { view = 'home'; return start(); } toast(errText(e)); if (!H) app.innerHTML = `<div class="center"><h1>הדף לא נטען</h1>${btn('retry', '', 'ניסיון נוסף')}</div>`; }
}
const topbar = () => `<div class="top"><div class="in ${view === 'home' ? '' : 'wide'}">${logo()}${me.role === 'admin' ? `<button data-a="view" data-v="home" class="${view === 'home' ? 'on' : ''}">הזמנה</button><button data-a="view" data-v="admin" class="${view === 'admin' ? 'on' : ''}">ניהול</button>` : ''}<button data-a="out">התנתקות</button></div></div>`;
const chip = (d, on, extra, has) => `<button class="day ${has ? 'has' : ''}" data-a="day" data-v="${d}" aria-pressed="${on}">${DN[dow(d)]}<b>${dm(d)}</b><small>${extra}</small></button>`;
function draw() {
  const a = document.activeElement?.id, c = document.activeElement?.selectionStart, dx = app.querySelector('.days')?.scrollLeft;
  app.innerHTML = topbar() + `<main class="in ${view === 'home' ? '' : 'wide'}">${view === 'home' ? home() : admin()}</main>`;
  if (dx) app.querySelector('.days')?.scrollTo(dx, 0);
  if (a && $(a)) { $(a).focus(); try { $(a).setSelectionRange(c, c); } catch (e) { } }
}

/* ordering: first the supplier, then the dish */
const bag = '<svg viewBox="0 0 320 130" aria-hidden="true"><rect width="320" height="130" fill="#C9F1FA"/><ellipse cx="160" cy="114" rx="62" ry="7" fill="#000" opacity=".1"/><path d="M138 44c0-28 44-28 44 0" fill="none" stroke="#007A9C" stroke-width="7" stroke-linecap="round"/><path d="M116 42h88l8 70h-104z" fill="#00BEE6"/><path d="M116 42h88l1.5 13h-91z" fill="#007A9C"/><circle cx="160" cy="83" r="17" fill="#fff"/><path d="M153 74v7a4 4 0 0 0 8 0v-7M157 74v19M167 74c-4 4-4 10 0 11v8" fill="none" stroke="#007A9C" stroke-width="2.5" stroke-linecap="round"/></svg>';
const sups = () => [...new Map(H.dishes.map(x => [x.supplier_id, x.supplier]))].map(([id, name]) => ({ id, name }));
const today = () => H.days.find(x => x.day === day);
const NOSUP = 'ספק סגור להזמנות ביום זה', NODISH = 'המנה אינה זמינה';
const card = (a, v, art, name, sub, off) => `<button class="dish ${off ? 'off' : ''}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${art}<span class="t"><h2>${esc(name)}</h2><span class="mut">${esc(sub)}</span>${off ? `<span class="tag r" style="justify-self:start;margin-top:6px">${off}</span>` : ''}</span></button>`;
const supCards = a => `<div class="dishes">${sups().map(s => { const l = H.dishes.filter(x => x.supplier_id === s.id); return card(a, s.id, bag, s.name, l.length > 4 ? l.length + ' מנות, עם תוספות לבחירה' : l.map(x => x.name).join(', '), today().no_suppliers.includes(s.id) && NOSUP); }).join('') || '<p class="mut">אין כרגע מנות פתוחות.</p>'}</div>`;
const dishCards = s => `<div class="dishes ${H.dishes.filter(x => x.supplier_id === s).length > 4 ? 'rows' : ''}">${H.dishes.filter(x => x.supplier_id === s).map(x => card('dish', x.id, pic(x.kind), x.name, x.description, today().no_dishes.includes(x.id) && NODISH)).join('')}</div>`;
const step = (s, a) => { const x = sups().find(y => y.id === s); return x && !today().no_suppliers.includes(s) ? `<div class="row"><h2 class="g">${esc(x.name)}</h2>${btn(a, '', 'חזרה לספקים', 'l s')}</div>${dishCards(s)}` : `<h2>בוחרים ספק</h2>${supCards(a)}`; };

const note = (d, o) => { const m = d.no_suppliers.includes(o.supplier_id) ? NOSUP : d.no_dishes.includes(o.dish_id) || (o.gone && d.open) ? NODISH : d.open && o.missing ? 'לא נבחרו העדפות למנה' : ''; return m ? `<p class="tag r" style="white-space:normal;border-radius:12px;margin-top:6px">${m}.${d.open ? ' כדאי להחליף מנה.' : ' כדאי לפנות לסגל.'}</p>` : ''; };
function home() {
  const d = H.days.find(x => x.day === day), first = esc(H.name.split(' ')[0]);
  if (!d) return `<h1>היי ${first}</h1><p class="mut">אין כרגע ימים פתוחים להזמנה.</p>`;
  const o = d.order, name = d.day === H.today ? 'היום' : 'ביום ' + DN[dow(d.day)];
  const body = o ? `<section class="dish">${pic(o.kind)}<div class="t"><span class="tag k" style="justify-self:start">הוזמן</span><h2>${esc(o.dish)}</h2><p class="mut">${esc(o.supplier)} · מגיע ב-${H.arrival}</p>${o.prefs ? `<p>${esc(o.prefs)}</p>` : ''}${note(d, o)}${d.open ? `<div class="row" style="margin-top:10px">${btn('swap', '', 'החלפת מנה', 'l s')}${btn('cancel', d.day, 'ביטול', 'r s')}</div>` : ''}</div></section>`
    : d.open ? step(sup, 'sup')
      : `<section class="card"><h2>${d.closed !== null ? 'אין משלוח ביום הזה' : H.ordering_open ? 'ההזמנות ליום הזה נסגרו' : 'ההזמנות סגורות כרגע'}</h2><p class="mut">${d.closed ? esc(d.closed) : 'לא רשומה לך הזמנה.'}</p></section>`;
  return `<div><p class="mut">היי ${first}</p><h1>${o ? 'הצהריים שלך ' + name : 'מה אוכלים ' + name + '?'}</h1></div>
  <div class="days" role="group" aria-label="בחירת יום">${H.days.map(x => chip(x.day, x.day === day, x.order ? esc(x.order.dish) : x.open ? 'פתוח' : 'סגור', x.order)).join('')}</div>
  ${body}${d.open ? `<p class="mut sm">אפשר להזמין ולשנות עד ${dl(d.deadline)}.</p>` : ''}`;
}
const need = g => g.min === g.max ? (g.max === 1 ? 'בוחרים אפשרות אחת' : 'בוחרים ' + g.max) : g.min ? `בוחרים ${g.min} עד ${g.max}` : 'אפשר עד ' + g.max;
const ready = x => x.options.every(g => (sel.ch[g.name] || []).length >= g.min);
const groups = x => x.options.map((g, i) => { const c = sel.ch[g.name] || []; return `<div><h3>${esc(g.name)}</h3><p class="mut sm" style="margin-bottom:8px">${need(g)}</p><div class="chips" role="group" aria-label="${esc(g.name)}">${g.items.map((it, j) => { const on = c.includes(it); return `<button data-a="pref" data-v="${i}|${j}" aria-pressed="${on}" ${!on && g.max > 1 && c.length >= g.max ? 'disabled' : ''}>${esc(it)}</button>`; }).join('')}</div></div>`; }).join('');
const selDish = () => (sel.person ? CF : H).dishes.find(y => y.id === sel.dish);
function dishDlg(keep) {
  const x = selDish(), n = sel.days.length;
  if (sel.person) return open(`${X}<div class="pad"><div><h1>${esc(x.name)}</h1><p class="mut">${esc(A.people.find(p => p.id === sel.person).name)}, יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${groups(x)}<button class="btn f" data-a="msave" ${ready(x) ? '' : 'disabled'}>שמירה</button></div>`, keep);
  const days = H.days.filter(y => y.open), off = y => y.no_suppliers.includes(x.supplier_id) || y.no_dishes.includes(x.id);
  open(`${X}<div class="sheetpic">${pic(x.kind)}</div><div class="pad"><div><h1>${esc(x.name)}</h1><p class="mut">${esc(x.supplier)} · ${esc(x.description)}</p></div>${groups(x)}
  <div><h3 style="margin-bottom:8px">לאילו ימים?</h3><div class="chips">${days.map(y => `<button data-a="pick" data-v="${y.day}" aria-pressed="${sel.days.includes(y.day)}" ${off(y) ? 'disabled' : ''}>${DN[dow(y.day)]} ${dm(y.day)}${off(y) ? ' · לא זמין' : y.order && y.day !== day ? ' · יש הזמנה' : ''}</button>`).join('')}</div></div>
  <p class="mut sm">ביום שיש בו הזמנה לא לוקחים פתק.</p><button class="btn f" data-a="order" ${n && ready(x) ? '' : 'disabled'}>${!ready(x) ? 'קודם בוחרים העדפות' : n > 1 ? `הזמנה ל-${n} ימים` : 'הזמנה'}</button></div>`, keep);
}

/* admin */
const OPEN = new Set();
const LS = l => l.map(x => x.dish + '|' + (x.prefs || '') + ':' + x.qty).sort().join();
function admin() {
  const t = `<div class="tabs" role="group" aria-label="ניהול">${[['orders', 'הזמנות'], ['people', 'נרשמים'], ['menu', 'תפריט'], ['settings', 'הגדרות']].map(([v, n]) => `<button data-a="tab" data-v="${v}" aria-pressed="${tab === v}">${n}</button>`).join('')}</div>`;
  return t + { orders, people, menu, settings }[tab]();
}
function orders() {
  const days = []; for (let i = -1; days.length < 8; i++) { const d = addDay(CF.today, i); if (CF.weekdays.includes(dow(d)) || d === A.day) days.push(d); }
  const got = A.people.filter(p => p.dish), miss = A.people.filter(p => !p.dish), f = F.trim(), m = p => !f || p.name.includes(f);
  const row = p => `<button data-a="person" data-v="${p.id}"><span class="g">${esc(p.name)}</span><span class="${p.dish ? 'tag c' : 'mut sm'}">${p.dish ? esc(p.dish) : 'הוספה'}</span></button>`.replace('</span><span', p.prefs ? `<br><span class="mut sm">${esc(p.prefs)}</span></span><span` : '</span><span');
  return `<div class="days">${days.map(d => chip(d, d === A.day, d === CF.today ? 'היום' : '', 0)).join('')}</div>
  <div class="row wrap"><h1 class="g">יום ${DN[dow(A.day)]} ${dm(A.day)}</h1><span class="tag ${A.open ? 'k' : 'r'}">${A.closed !== null ? 'יום ללא משלוח' : A.open ? 'פתוח עד ' + dl(A.deadline) : 'סגור להזמנות'}</span></div>
  <div class="cols">${A.suppliers.map(s => { const n = s.lines.reduce((q, l) => q + l.qty, 0), ch = s.last && LS(s.last.lines) !== LS(s.lines); return `<section class="card"><div class="row"><h2 class="g">${esc(s.name)}</h2><span class="big">${n}</span></div>${s.lines.map(l => `<div class="qty"><b>${l.qty}</b><span>${esc(l.dish)}${l.prefs ? `<br><span class="mut sm">${esc(l.prefs)}</span>` : ''}</span></div>`).join('') || '<p class="mut">עוד אין הזמנות.</p>'}
    ${s.last ? `<p class="tag ${ch ? 'r' : 'k'}" style="white-space:normal;border-radius:12px">${ch ? 'ההזמנות השתנו מאז שנוצר המסמך ב-' : 'המסמך נוצר ב-'}${dm(new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(s.last.at)))} ${hm(s.last.at)}</p>` : ''}
    <button class="btn f" data-a="make" data-v="${s.id}" ${n ? '' : 'disabled'}>צור הזמנה</button>
    <details ${OPEN.has(s.id) ? 'open' : ''} data-s="${s.id}"><summary>${s.blocked ? 'הספק חסום ביום זה' : s.dishes.some(d => d.blocked) ? 'יש מנה חסומה ביום זה' : 'חסימה ליום זה'}</summary><div class="list"><div><span class="g">כל הספק</span>${sw('block', 's|' + s.id, s.blocked, 'חסימת ' + s.name)}</div>${s.dishes.map(d => `<div><span class="g">${esc(d.name)}</span>${sw('block', 'd|' + d.id, d.blocked, 'חסימת ' + d.name)}</div>`).join('')}</div>${n ? '<p class="mut sm">חסימה לא מבטלת הזמנות שכבר נרשמו.</p>' : ''}</details></section>`; }).join('')}
  <section class="card"><h2>${got.length} הזמינו, ${miss.length} לא</h2><label class="fl" for="q">חיפוש לפי שם<input id="q" type="search" value="${esc(F)}"></label><div class="list">${[...got, ...miss].filter(m).map(row).join('') || '<p class="mut">אין שמות להצגה.</p>'}</div></section></div>`;
}
function people() {
  const f = F.trim(), pend = P.filter(p => p.status === 'pending'), rest = P.filter(p => p.status !== 'pending' && (!f || p.name.includes(f) || p.email.includes(f.toLowerCase())));
  return `<h1>${P.filter(p => p.status === 'approved').length} רשומים</h1>${pend.length ? `<section class="card"><h2>${pend.length} מחכים לאישור</h2><div class="list">${pend.map(p => `<div class="wrap"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span>${btn('approve', p.id, 'אישור', 's')}${btn('reject', p.id, 'דחייה', 'r s')}</div>`).join('')}</div></section>` : ''}
  <section class="card"><label class="fl" for="q">חיפוש לפי שם או מייל<input id="q" type="search" value="${esc(F)}"></label><div class="list">${rest.map(p => `<button data-a="edit" data-v="${p.id}"><span class="g">${esc(p.name)}<br><span class="mut sm" dir="ltr">${esc(p.email)}</span></span><span class="tag ${p.status === 'blocked' ? 'r' : p.role === 'admin' ? 'c' : ''}">${p.status === 'blocked' ? 'חסום' : p.role === 'admin' ? 'מנהל' : 'חניך'}</span></button>`).join('') || '<p class="mut">אין שמות להצגה.</p>'}</div></section>`;
}
function menu() {
  return `<div class="row"><p class="mut g">כיבוי כאן מסתיר לגמרי. חסימה ליום אחד נמצאת במסך ההזמנות.</p>${btn('supnew', '', 'ספק חדש', 'l s')}</div>` + CF.suppliers.map(s => `<div class="row wrap"><h1 class="g">${esc(s.name)}</h1>${sw('supon', s.id, s.active, 'הצגת ' + s.name)}${btn('dishnew', s.id, 'מנה חדשה', 's')}</div><div class="dishes">${CF.dishes.filter(d => d.supplier_id === s.id).map(d => `<section class="dish" style="${d.active && s.active ? '' : 'opacity:.65'}">${pic(d.kind)}<div class="t"><div class="row"><h2 class="g">${esc(d.name)}</h2>${sw('dishon', d.id, d.active, 'הצגת ' + d.name)}</div><p class="mut">${esc(d.description)}</p>${d.options.map(g => `<p class="sm"><b>${esc(g.name)}:</b> ${esc(g.items.join(', '))}</p>`).join('')}<p class="mut sm">${d.active && s.active ? 'מוצגת בתפריט' : 'מוסתרת'}</p>${btn('dishedit', d.id, 'עריכה', 'l s')}</div></section>`).join('')}</div>`).join('');
}
function settings() {
  const c = CF;
  return `<h1>איך אפשר להזמין</h1><div class="cols"><section class="card"><div class="row"><div class="g"><h2>הזמנות פתוחות</h2><p class="mut sm">כיבוי עוצר הזמנות חדשות ושינויים לכל הימים.</p></div>${sw('sopen', '', c.ordering_open, 'הזמנות פתוחות')}</div>
  <div><h3 style="margin-bottom:8px">ימי משלוח</h3><div class="chips">${[0, 1, 2, 3, 4, 5].map(i => `<button data-a="swd" data-v="${i}" aria-pressed="${c.weekdays.includes(i)}">${DN[i]}</button>`).join('')}</div></div>
  <label class="fl" for="cut">שעת סגירה, ערב לפני<input id="cut" type="time" value="${c.cutoff}"></label>
  <label class="fl" for="sun">הזמנות ליום ראשון נסגרות<select id="sun">${[[3, 'ביום חמישי'], [2, 'ביום שישי'], [1, 'בשבת']].map(([v, n]) => `<option value="${v}" ${v === c.sunday_days_before ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="fl" for="arr">שעת הגעה למתחם<input id="arr" type="time" value="${c.arrival}"></label>${btn('ssave', '', 'שמירה', 'f')}</section>
  <section class="card"><h2>ימים ללא משלוח</h2><form id="cday" class="card" style="box-shadow:none;padding:0"><label class="fl" for="cd">תאריך<input id="cd" type="date" min="${c.today}" required></label><label class="fl" for="cr">סיבה, תוצג לחניכים<input id="cr" maxlength="80"></label><button class="btn l">סגירת היום</button></form><div class="list">${c.closed_days.map(x => `<div><span class="g">יום ${DN[dow(x.day)]} ${dm(x.day)}<br><span class="mut sm">${esc(x.reason)}</span></span>${btn('cdel', x.day, 'פתיחה', 'l s')}</div>`).join('')}</div></section></div>`;
}
const saveSettings = c => rpc('admin_save_settings', { p_open: c.ordering_open, p_weekdays: c.weekdays, p_cutoff: c.cutoff, p_sunday: c.sunday_days_before, p_arrival: c.arrival });
function readTimes() { if ($('cut')) { CF.cutoff = $('cut').value || CF.cutoff; CF.arrival = $('arr').value || CF.arrival; CF.sunday_days_before = +$('sun').value; } }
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
  dish(v) { const d = today(), x = H.dishes.find(y => y.id === +v); sel = { dish: +v, days: d?.open && !d.no_suppliers.includes(x.supplier_id) && !d.no_dishes.includes(x.id) ? [day] : [], ch: {} }; dishDlg(); }, pick(v) { sel.days = sel.days.includes(v) ? sel.days.filter(x => x !== v) : [...sel.days, v]; dishDlg(true); },
  pref(v) { const [i, j] = v.split('|'), g = selDish().options[i], it = g.items[j], c = sel.ch[g.name] || []; sel.ch[g.name] = c.includes(it) ? c.filter(x => x !== it) : g.max === 1 ? [it] : [...c, it]; dishDlg(true); },
  sup(v) { sup = +v || null; draw(); scrollTo(0, 0); },
  swap(v) { open(`${X}<div class="pad"><h1>החלפת מנה</h1>${step(+v || null, 'swap')}</div>`); },
  async order() { const n = sel.days.length; await rpc('app_order', { p_days: sel.days, p_dish: sel.dish, p_choices: sel.ch }); close(); sup = null; await load(); toast(n > 1 ? `ההזמנה נקלטה ל-${n} ימים` : 'ההזמנה נקלטה'); },
  cancel(v) { open(`<div class="pad"><h2>לבטל את ההזמנה ליום ${DN[dow(v)]}?</h2><p class="mut">אפשר להזמין שוב עד הסגירה.</p>${btn('docancel', v, 'ביטול ההזמנה', 'r f')}${btn('close', '', 'להשאיר', 'l f')}</div>`); },
  async docancel(v) { await rpc('app_cancel', { p_day: v }); close(); await load(); toast('ההזמנה בוטלה'); },
  person(v) { const p = A.people.find(x => x.id === v); if (A.day < CF.today) return toast('אי אפשר לשנות יום שעבר'); open(`${X}<div class="pad"><div><h2>${esc(p.name)}</h2><p class="mut">יום ${DN[dow(A.day)]} ${dm(A.day)}</p></div>${CF.suppliers.filter(s => s.active).map(s => `<h3>${esc(s.name)}</h3>` + CF.dishes.filter(d => d.active && d.supplier_id === s.id).map(d => btn('mdish', v + '|' + d.id, esc(d.name) + (d.id === p.dish_id ? ' · נבחר' : ''), 'l f')).join('')).join('')}${p.dish ? btn('setorder', v + '|', 'ביטול ההזמנה', 'r f') : ''}</div>`); },
  mdish(v) { const [p, d] = v.split('|'); sel = { person: p, dish: +d, days: [], ch: {} }; if (selDish().options.length) dishDlg(); else return ACT.msave(); },
  async msave() { await rpc('admin_set_order', { p_person: sel.person, p_day: A.day, p_dish: sel.dish, p_choices: sel.ch }); close(); await load(); toast('ההזמנה עודכנה'); },
  async setorder(v) { await rpc('admin_set_order', { p_person: v.split('|')[0], p_day: A.day, p_dish: null }); close(); await load(); toast('ההזמנה בוטלה'); },
  async block(v) { const [k, id] = v.split('|'), s = A.suppliers.find(x => k === 's' ? x.id === +id : x.dishes.some(d => d.id === +id)), on = !(k === 's' ? s : s.dishes.find(d => d.id === +id)).blocked; await rpc('admin_block', { p_day: A.day, p_supplier: k === 's' ? +id : null, p_dish: k === 'd' ? +id : null, p_on: on }); await load(); toast(on ? 'נחסם ליום ' + DN[dow(A.day)] + ' ' + dm(A.day) : 'החסימה הוסרה'); },
  supnew() { open(`${X}<form class="pad" id="sform"><h2>ספק חדש</h2><label class="fl" for="sn">שם<input id="sn" required minlength="2" maxlength="40"></label><button class="btn f">שמירה</button></form>`); },
  async supon(v) { const s = CF.suppliers.find(x => x.id === +v); await rpc('admin_save_supplier', { p_id: s.id, p_name: s.name, p_active: !s.active }); await load(); },
  optadd() { $('opts').insertAdjacentHTML('beforeend', optRow()); }, optdel(v, b) { b.closest('.opt').remove(); },
  async make(v) { const o = await rpc('admin_create_order', { p_day: A.day, p_supplier: +v }); file = await makePdf(o); save(file); const sh = navigator.canShare?.({ files: [file] }); open(`${X}<div class="pad"><h2>המסמך מוכן</h2><p>${esc(o.supplier)}, יום ${DN[dow(o.day)]} ${dm(o.day)}. ${o.lines.reduce((s, l) => s + l.qty, 0)} מנות, בלי שמות.</p>${A.open ? '<p class="tag r" style="white-space:normal;border-radius:12px">ההזמנות ליום הזה עוד פתוחות, והכמויות יכולות להשתנות.</p>' : ''}${sh ? btn('share', '', 'שיתוף לספק', 'f') : ''}${btn('again', '', 'הורדה נוספת', 'l f')}</div>`); await load(); },
  async share() { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא זמין כאן. הקובץ כבר ירד למכשיר'); } }, again() { save(file); },
  async approve(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'approved' }); await load(); toast(p.name + ' אושר להזמנות'); },
  async reject(v) { const p = P.find(x => x.id === v); await rpc('admin_set_person', { p_id: v, p_name: p.name, p_role: 'cadet', p_status: 'blocked' }); await load(); toast('הבקשה נדחתה'); },
  edit(v) { const p = P.find(x => x.id === v); open(`${X}<form class="pad" id="pform" data-id="${v}"><div><h2>${esc(p.name)}</h2><p class="mut sm" dir="ltr" style="text-align:right">${esc(p.email)}</p><p class="mut sm">${p.orders} הזמנות עד היום</p></div><label class="fl" for="pn">שם מלא<input id="pn" required minlength="4" maxlength="60" value="${esc(p.name)}"></label><label class="fl" for="pr">הרשאה<select id="pr" ${p.self ? 'disabled' : ''}><option value="cadet">חניך: מזמין לעצמו בלבד</option><option value="admin" ${p.role === 'admin' ? 'selected' : ''}>מנהל: רואה את כולם ומנהל</option></select></label><label class="fl" for="ps">גישה<select id="ps" ${p.self ? 'disabled' : ''}><option value="approved">פעיל</option><option value="blocked" ${p.status === 'blocked' ? 'selected' : ''}>חסום</option></select></label><button class="btn f">שמירה</button>${p.self ? '' : `<button type="button" class="btn r f" data-a="del" data-v="${v}">מחיקת המשתמש</button>`}</form>`); },
  del(v) { const p = P.find(x => x.id === v); open(`<div class="pad"><h2>למחוק את ${esc(p.name)}?</h2><p>השם, המייל וכל ההזמנות שלו יימחקו. אי אפשר לשחזר. מי שנמחק יכול להירשם שוב, וכדי למנוע כניסה צריך לחסום.</p>${btn('dodel', v, 'מחיקה לצמיתות', 'r f')}${btn('close', '', 'חזרה', 'l f')}</div>`); },
  async dodel(v) { await rpc('admin_delete_person', { p_id: v }); close(); await load(); toast('המשתמש נמחק'); },
  dishnew(v) { dishForm({ supplier_id: +v, name: '', description: '', kind: 'meat', active: true, options: [] }); }, dishedit(v) { dishForm(CF.dishes.find(d => d.id === +v)); },
  async dishon(v) { const d = CF.dishes.find(x => x.id === +v); await rpc('admin_save_dish', { p_id: d.id, p_supplier: d.supplier_id, p_name: d.name, p_description: d.description, p_kind: d.kind, p_active: !d.active }); await load(); },
  async sopen() { readTimes(); await saveSettings({ ...CF, ordering_open: !CF.ordering_open }); await load(); toast(CF.ordering_open ? 'ההזמנות נפתחו' : 'ההזמנות נעצרו'); },
  async swd(v) { readTimes(); v = +v; await saveSettings({ ...CF, weekdays: CF.weekdays.includes(v) ? CF.weekdays.filter(x => x !== v) : [...CF.weekdays, v].sort() }); await load(); },
  async ssave() { readTimes(); await saveSettings(CF); await load(); toast('ההגדרות נשמרו'); },
  async cdel(v) { await rpc('admin_close_day', { p_day: v, p_closed: false, p_reason: '' }); await load(); toast('היום נפתח'); }
};
const FORM = {
  async sform() { await rpc('admin_save_supplier', { p_id: null, p_name: $('sn').value, p_active: true }); close(); await load(); toast('הספק נוסף'); },
  async reg() { await rpc('app_register', { p_name: $('nm').value }); return start(); },
  async pform(f) { const p = P.find(x => x.id === f.dataset.id); await rpc('admin_set_person', { p_id: p.id, p_name: $('pn').value, p_role: $('pr').value, p_status: $('ps').value }); close(); await load(); toast('נשמר'); },
  async dform(f) { await rpc('admin_save_dish', { p_id: f.dataset.id ? +f.dataset.id : null, p_supplier: +f.dataset.s, p_name: $('dn').value, p_description: $('dd').value, p_kind: $('dk').value, p_active: f.dataset.on === 'true', p_options: readOpts(f) }); close(); await load(); toast('המנה נשמרה'); },
  async cday() { await rpc('admin_close_day', { p_day: $('cd').value, p_closed: true, p_reason: $('cr').value }); await load(); toast('היום נסגר'); }
};
async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { toast(errText(e)); } busy = false; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) run(() => ACT[b.dataset.a](b.dataset.v, b)); else if (e.target === dlg) close(); });
document.addEventListener('submit', e => { e.preventDefault(); run(() => FORM[e.target.id](e.target)); });
document.addEventListener('input', e => { if (e.target.id === 'q') { F = e.target.value; draw(); } });
dlg.addEventListener('close', () => sel = null);
document.addEventListener('toggle', e => { const s = +e.target.dataset?.s; if (s) OPEN[e.target.open ? 'add' : 'delete'](s); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !dlg.open && !busy && tab !== 'settings') me.status === 'approved' ? load() : start(); });
start();
})();
