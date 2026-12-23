// PG Screen Time Survey page. Questions, checks and totals come from logic.js, which build.js copies from
// DPS_Survey.gs, so this page and the workbook can never disagree. A link with &pilot=1 marks answers as pilot; &debug=1 sends test answers to the DEBUG tab only. Answers stay on this phone only until they are
// sent; nothing is kept after a successful send except a mark that this phone has answered.
'use strict';
const BUILD_ID = '7668a5c4723a';

// ---------------------------------------------------------------- storage (every key starts with sts-; dps- keys of the old survey are ignored)
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: the page still works while open */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
const jget = (k) => { try { return JSON.parse(LS.get(k) || 'null'); } catch (e) { return null; } };
const QS = new URLSearchParams(location.search);
const okD = (d) => /^[A-Za-z0-9_-]{20,120}$/.test(d || '');
let D = okD(QS.get('d')) ? QS.get('d') : (okD(LS.get('sts-d')) ? LS.get('sts-d') : '');
if (okD(QS.get('d'))) LS.set('sts-d', D);
const DEBUG = QS.get('debug') === '1' && QS.get('pilot') !== '1';
// Debug runs keep their own storage, so testing never marks this phone as having answered the real survey.
const K = (n) => 'sts-' + n + (DEBUG ? '-dbg' : '') + '-' + D.slice(-16);
const PILOT = QS.get('pilot') === '1';
const API = () => 'https://script.google.com/macros/s/' + D + '/exec';
const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ('0' + b.toString(16)).slice(-2)).join('');
function device() { let d = LS.get('sts-dev'); if (!/^[0-9a-f]{32}$/.test(d || '')) { d = hex(16); LS.set('sts-dev', d); } return d; }

const STEPS = ['screen', 'consent', 's1', 's2', 's3', 's4', 's4b', 's5', 'review'];
// Section 4 question 5 (reading the phone's own screen time) has its own screen, 's4b', with step-by-step help.
const PHONE_KEYS = ['q5a_dev_acad', 'q5b_dev_total'];
const secOf = (f) => (PHONE_KEYS.indexOf(f.key) >= 0 ? 's4b' : f.sec);
const valSec = (step) => (step === 's4b' ? 's4' : step);
// Checks for one screen: the shared section check, kept to the questions on this screen.
function stepErrors(step, c) {
  const all = validate_(clean_(T.a, c), c, valSec(step)), e = {};
  Object.keys(all).forEach((k) => { const f = fieldOf_(k); if (!f || secOf(f) === step) e[k] = all[k]; });
  return e;
}
const T = { cfg: jget(K('cfg')) || { names: false, live: true, test: false }, a: {}, step: 0, started: null, errors: {}, screen: 'form', msg: '', busy: false, result: null };
const draft = jget(K('draft'));
if (draft && draft.a) { T.a = draft.a; T.step = Math.min(Math.max(0, draft.step | 0), STEPS.length - 1); T.started = draft.started || null; }
const ctx = () => ({ names: !!T.cfg.names });
function saveDraft() { LS.set(K('draft'), JSON.stringify({ a: T.a, step: T.step, started: T.started })); }

// ---------------------------------------------------------------- tiny DOM helper (no inline styles: CSP)
function el(tag, attrs, kids) {
  const e = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  });
  (Array.isArray(kids) ? kids : kids === undefined ? [] : [kids]).forEach((c) => { if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
const main = () => document.getElementById('app');

// ---------------------------------------------------------------- server
async function post(body, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 20000);
  try {
    const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ac.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function hello() {
  try {
    const r = await post({ op: 'hello' }, 10000);
    if (r && r.ok) { T.cfg = { names: !!r.names, live: !!r.live, test: !!r.test, version: r.version }; LS.set(K('cfg'), JSON.stringify(T.cfg)); }
  } catch (e) { /* offline: use the copy from the last visit */ }
}

// ---------------------------------------------------------------- fields
function setVal(key, v) { if (v === '' || v === null || v === undefined) delete T.a[key]; else T.a[key] = v; delete T.errors[key]; saveDraft(); }
function rerender() { const y = window.scrollY; render(); window.scrollTo(0, y); }
function errBox(key) { return T.errors[key] ? el('div', { class: 'err', id: 'e-' + key, role: 'alert', text: T.errors[key] }) : null; }
function choiceList(f) {
  return el('div', { class: 'choices', role: 'radiogroup', 'aria-label': f.label }, f.codes.map(([c, t]) => {
    const on = String(T.a[f.key]) === String(c);
    return el('button', { type: 'button', class: 'choice' + (on ? ' on' : ''), role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-v': String(c),
      onclick: () => { setVal(f.key, on ? '' : c); rerender(); } }, t);
  }));
}
function likert(f) {
  return el('div', { class: 'card item' + (T.errors[f.key] ? ' bad' : ''), id: 'f-' + f.key }, [
    el('div', { class: 'q' }, [el('b', { text: f.n + '. ' }), f.label]),
    el('div', { class: 'scale', role: 'radiogroup', 'aria-label': 'Item ' + f.n }, f.codes.map(([c, t]) => {
      const on = String(T.a[f.key]) === String(c);
      return el('button', { type: 'button', class: 'pt' + (on ? ' on' : ''), role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-v': String(c),
        onclick: () => { setVal(f.key, c); rerender(); } }, [el('b', { text: String(c) }), el('span', { text: t })]);
    })),
    errBox(f.key)
  ]);
}
function input(f) {
  const attrs = { id: 'i-' + f.key, class: 'inp', value: T.a[f.key] === undefined ? '' : String(T.a[f.key]), autocomplete: 'off',
    oninput: (e) => setVal(f.key, e.target.value) };
  if (f.type === 'int') Object.assign(attrs, { inputmode: 'numeric', type: 'text', pattern: '[0-9,]*', placeholder: f.min !== undefined && f.max !== undefined ? f.min + ' to ' + f.max : 'Number' });
  else if (f.type === 'dec') Object.assign(attrs, { inputmode: 'decimal', type: 'text', placeholder: 'e.g. 2.5' });
  else if (f.type === 'phone') Object.assign(attrs, { inputmode: 'tel', type: 'tel', autocomplete: 'tel', placeholder: '03001234567', maxlength: '16' });
  else Object.assign(attrs, { type: 'text', maxlength: f.type === 'name' ? '60' : String(CFG.TEXT_MAX), autocapitalize: f.type === 'name' ? 'words' : 'sentences' });
  return el('div', { class: 'inrow' }, [el('input', attrs), f.unit ? el('span', { class: 'unit', text: f.unit }) : null]);
}
function many(f) {
  return el('div', { class: 'choices' }, f.items.map(([k, t]) => {
    const on = String(T.a[k]) === '1';
    return el('button', { type: 'button', class: 'choice tickbox' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': on ? 'true' : 'false', 'data-k': k,
      onclick: () => {
        if (on) setVal(k, ''); else {
          if (k === f.alone) f.items.forEach(([o]) => { if (o !== k) delete T.a[o]; });
          else delete T.a[f.alone];
          setVal(k, 1);
        }
        delete T.errors[f.key]; rerender();
      } }, t);
  }));
}
// Single choices in Sections 1, 4 and 5: a drop-down button that opens a pick list over the page. Tapping an option
// chooses it; tapping outside the list (or Back on Android) closes it and leaves the screen as it was.
const DROP_SECS = ['s1', 's4', 's5'];                     // every single choice in Sections 1, 4 and 5
const isDrop = (f) => f.type === 'one' && DROP_SECS.indexOf(f.sec) >= 0;
function closeDrop(fromBack) {
  const d = document.getElementById('ddback'); if (!d) return;
  d.remove(); document.removeEventListener('keydown', dropKey);
  if (fromBack !== true && history.state && history.state.dd) history.back();   // drop the history step the list added
}
window.addEventListener('popstate', () => closeDrop(true));                       // phone Back button closes the list
function dropKey(e) { if (e.key === 'Escape') closeDrop(); }
function openDrop(f) {
  closeDrop();
  const back = el('div', { class: 'ddback', id: 'ddback', onclick: (e) => { if (e.target === back) closeDrop(); } });
  const sheet = el('div', { class: 'ddsheet', role: 'listbox', 'aria-label': f.label }, [el('h3', { text: f.label })].concat(f.codes.map(([c, t]) => {
    const on = String(T.a[f.key]) === String(c);
    return el('button', { type: 'button', class: 'ddopt' + (on ? ' on' : ''), role: 'option', 'aria-selected': on ? 'true' : 'false', 'data-v': String(c),
      onclick: () => { closeDrop(); setVal(f.key, c); rerender(); const b = document.getElementById('dd-' + f.key); if (b) b.focus(); } }, el('span', { text: t }));
  })));
  back.append(sheet); document.body.append(back);
  try { history.pushState({ dd: 1 }, ''); } catch (e) { /* ignore */ }
  document.addEventListener('keydown', dropKey);
  const cur = sheet.querySelector('.ddopt.on'); if (cur) cur.scrollIntoView({ block: 'center' });
}
function dropdown(f) {
  const cur = f.codes.filter(([c]) => String(T.a[f.key]) === String(c))[0];
  return el('button', { type: 'button', class: 'ddbtn' + (cur ? '' : ' empty'), id: 'dd-' + f.key, 'aria-haspopup': 'listbox', onclick: () => openDrop(f) }, el('span', { text: cur ? cur[1] : 'Choose...' }));
}
function field(f) {
  if (f.type === 'likert') return likert(f);
  if (f.type === 'tick') {
    const on = String(T.a[f.key]) === '1';
    return el('div', { class: 'card' + (T.errors[f.key] ? ' bad' : ''), id: 'f-' + f.key }, [
      el('button', { type: 'button', class: 'tick' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': on ? 'true' : 'false', 'data-k': f.key,
        onclick: () => { setVal(f.key, on ? '' : 1); rerender(); } }, [el('span', { class: 'box', 'aria-hidden': 'true' }), el('span', { text: f.label })]),
      errBox(f.key)]);
  }
  const body = f.type === 'one' ? (isDrop(f) ? dropdown(f) : choiceList(f)) : f.type === 'many' ? many(f) : input(f);
  return el('div', { class: 'card' + (T.errors[f.key] ? ' bad' : ''), id: 'f-' + f.key }, [
    el('label', { class: 'lab', for: f.type === 'one' || f.type === 'many' ? null : 'i-' + f.key, text: f.label }),
    f.hint ? el('div', { class: 'hint', text: f.hint }) : null, body, errBox(f.key)]);
}

// ---------------------------------------------------------------- screens
// ---------------------------------------------------------------- Annexure B: on screen and printable
const todayDMY = () => { const d = new Date(); return ('0' + d.getDate()).slice(-2) + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + d.getFullYear(); };
function formTop() {
  return [el('div', { class: 'formhead' }, FORM_B.head.map(([k, v]) => el('p', {}, [el('b', { text: k + ': ' }), v]))),
    el('p', { text: FORM_B.greeting }), el('p', { text: FORM_B.opening })]
    .concat([].concat(...FORM_B.sections.map(([h, ps]) => [el('h3', { class: 'fh', text: h })].concat(ps.map((t) => el('p', { text: t }))))));
}
// Paper pages come from formHtml_ in the shared script, so the phone and the Sheet's PDF print the same forms.
function paper(v, o) { const d = el('div', { class: 'paper' }); d.innerHTML = formHtml_(v || {}, o || {}); return d; }
function formPaper(v) { return paper(v, { proforma: false, date: v && v.date }); }
function printForm(v, both) {
  let area = document.getElementById('printarea');
  if (!area) { area = el('div', { id: 'printarea' }); document.body.append(area); }
  area.replaceChildren(both ? paper(v, { date: v.date, online: true }) : formPaper(v));
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 50);
}
const consentValues = () => Object.assign({ date: todayDMY() }, ...CONSENT.map(([k]) => ({ [k]: T.a[k] })), { p_name: T.a.p_name || '' });
function consentScreen() {
  const kids = [el('h1', { text: FORM_B.title }), el('div', { class: 'card info' }, formTop()), el('h3', { class: 'sub', text: FORM_B.statementTitle }), el('p', { class: 'lead', text: FORM_B.statementLead })];
  const byKey = (k) => FIELDS.filter((f) => f.key === k && shown_(f, T.a, ctx()))[0];
  CONSENT.forEach(([k]) => kids.push(field(byKey(k))));
  if (byKey('p_name')) kids.push(field(byKey('p_name')));
  kids.push(el('div', { class: 'card signbox' }, [
    el('p', {}, [el('b', { text: 'Signature: ' }), 'given by ticking the boxes above and sending this form.']),
    el('p', {}, [el('b', { text: 'Date: ' }), todayDMY()]),
    el('p', {}, [el('b', { text: FORM_B.researcherLabel + ' ' }), FORM_B.researcher])]));
  if (byKey('p_phone')) kids.push(field(byKey('p_phone')));
  kids.push(el('button', { type: 'button', class: 'btn ghost block printbtn', id: 'printform', onclick: () => printForm(consentValues()) }, 'Print or save this form'));
  return kids;
}
// ---------------------------------------------------------------- Section 4, question 5: read your phone's record
const IS_IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const PHONE_STEPS = {
  iphone: [
    ['Open ', el('b', { text: 'Settings' }), ', pull down to show the search bar, search ', el('b', { text: 'Screen Time' }), ' and tap it.'],
    ['Tap ', el('b', { text: 'See All App & Website Activity' }), ' (on older iPhones: See All Activity).'],
    ['At the top, tap ', el('b', { text: 'Week' }), '.'],
    ['Number 1: type the ', el('b', { text: 'Daily Average' }), ' shown at the top.'],
    ['Number 2: scroll down to ', el('b', { text: 'Most Used' }), ' and add up the times of your study and work apps. These are totals for the week, so use ', el('b', { text: 'Week total \u00f7 7' }), ' under the box.']
  ],
  android: [
    ['Open ', el('b', { text: 'Settings' }), ', tap the search icon, search ', el('b', { text: 'Digital Wellbeing' }), ' and tap it (the name differs a little between phones).'],
    ['Tap the chart (or ', el('b', { text: 'Dashboard' }), ') to see the last 7 days.'],
    ['Number 1: if your phone shows a daily average, type it. If not, add up the 7 days and use ', el('b', { text: 'Week total \u00f7 7' }), '.'],
    ['Number 2: tap each of the last 7 days, add up your study and work apps in the app list, then use ', el('b', { text: 'Week total \u00f7 7' }), '.']
  ]
};
// A short looping demo of where to find the numbers: a drawn phone (no real screenshots or logos) that steps through
// the screens, with a tap mark and a caption for each step. 4 steps, 3 seconds each; still frames if motion is reduced.
const DEMO = {
  iphone: [
    { title: 'Settings', search: 'Screen Time', rows: [['Screen Time', 'tap'], 'Screen Time Passcode'], cap: 'Settings: search Screen Time' },
    { title: 'Screen Time', big: '5h 12m', bars: [3, 5, 4, 6, 5, 7, 4], rows: [['See All App & Website Activity', 'tap']], cap: 'See All App & Website Activity' },
    { title: 'Activity', seg: ['Week', 'Day'], bars: [5, 6, 4, 7, 5, 6, 5], rows: ['Daily Average'], cap: 'Tap Week' },
    { title: 'Activity: Week', avg: ['Daily Average', '5h 12m', '1'], rows: [['PDF reader  6h', '2'], ['Learning app  4h 30m', '2'], 'Social app  9h'], cap: '1 = Daily Average.  2 = study apps \u00f7 7' }
  ],
  android: [
    { title: 'Settings', search: 'Digital Wellbeing', rows: [['Digital Wellbeing & parental controls', 'tap'], 'Screen time reminders'], cap: 'Settings: search Digital Wellbeing' },
    { title: 'Digital Wellbeing', ring: '5 h 12 min', rows: [['Tap the chart', 'tap']], cap: 'Tap the chart (Dashboard)' },
    { title: 'Dashboard', bars: [5, 6, 4, 7, 5, 6, 5], days: true, rows: [['Each of the last 7 days', 'tap']], cap: 'Look at the last 7 days' },
    { title: 'Dashboard: apps', avg: ['Daily average (if shown)', '5 h 12 min', '1'], rows: [['PDF reader  50 min', '2'], ['Learning app  40 min', '2'], 'Social app  1 h 20 min'], cap: '1 = daily average.  2 = study apps, 7 days \u00f7 7' }
  ]
};
function demoSlide(d, i) {
  const kids = [el('div', { class: 'dtop', text: d.title })];
  if (d.search) kids.push(el('div', { class: 'dsearch' }, [el('span', { class: 'dmag', 'aria-hidden': 'true' }), el('span', { class: 'dtype', text: d.search })]));
  if (d.seg) kids.push(el('div', { class: 'dseg' }, d.seg.map((x, j) => el('span', { class: j === 0 ? 'on tapme' : '', text: x }))));
  if (d.big) kids.push(el('div', { class: 'dbig', text: d.big }));
  if (d.ring) kids.push(el('div', { class: 'dring tapme' }, el('span', { text: d.ring })));
  if (d.avg) kids.push(el('div', { class: 'davg' }, [el('small', { text: d.avg[0] }), el('b', { text: d.avg[1] }), el('i', { class: 'tagb', text: d.avg[2] })]));
  if (d.bars) kids.push(el('div', { class: 'dbars' }, d.bars.map((h) => el('i', { class: 'b' + h }))));
  if (d.days) kids.push(el('div', { class: 'ddays' }, 'MTWTFSS'.split('').map((x) => el('span', { text: x }))));
  kids.push(el('div', { class: 'drows' }, d.rows.map((r) => {
    const t = Array.isArray(r) ? r[0] : r, mark = Array.isArray(r) ? r[1] : '';
    return el('div', { class: 'drow' + (mark === 'tap' ? ' tapme' : '') + (mark === '2' ? ' mark-a' : '') }, [el('span', { text: t }), mark === '2' ? el('i', { class: 'taga', text: '2' }) : el('em', { text: '\u203a' })]);
  })));
  return el('div', { class: 'dslide s' + i }, kids);
}
function phoneDemo(which) {
  const steps = DEMO[which];
  return el('div', { class: 'demo', role: 'img', 'aria-label': 'Animation: ' + steps.map((d) => d.cap).join(', then ') }, [
    el('div', { class: 'dphone' }, [el('div', { class: 'dnotch' }), el('div', { class: 'dscreen' }, steps.map(demoSlide)), el('div', { class: 'dfinger' })]),
    el('ol', { class: 'dcaps' }, steps.map((d, i) => el('li', { class: 'c' + i, text: d.cap })))
  ]);
}
function weekHelper(key) {
  const open = !!(T.wk && T.wk[key]);
  if (!open) return el('button', { type: 'button', class: 'linkbtn', id: 'wk-' + key, onclick: () => { T.wk = Object.assign({}, T.wk, { [key]: true }); rerender(); } }, 'My phone shows a total for the week: Week total \u00f7 7');
  const inp = el('input', { id: 'wki-' + key, class: 'inp', type: 'text', inputmode: 'decimal', placeholder: 'Week total, e.g. 24:30', autocomplete: 'off' });
  const msg = el('div', { class: 'hint', id: 'wkm-' + key });
  const use = () => {
    const h = hours_(inp.value);
    if (isNaN(h) || h < 0 || h > 168) { msg.textContent = 'Type the week total in hours, for example 24.5 or 24:30.'; return; }
    setVal(key, String(Math.round((h / 7) * 100) / 100));
    T.wk = Object.assign({}, T.wk, { [key]: false }); rerender();
  };
  return el('div', { class: 'wkbox' }, [el('div', { class: 'inrow' }, [inp, el('button', { type: 'button', class: 'btn ghost small', id: 'wkgo-' + key, onclick: use }, '\u00f7 7')]), msg]);
}
function phoneScreen() {
  const which = T.os || (IS_IPHONE ? 'iphone' : 'android');
  const tab = (id, label) => el('button', { type: 'button', class: 'choice' + (which === id ? ' on' : ''), 'data-os': id, onclick: () => { T.os = id; rerender(); } }, label);
  const kids = [el('h1', { text: 'Section 4: Screen time (continued)' }),
    el('div', { class: 'card info' }, [el('p', {}, [el('b', { text: '5. Your phone keeps its own record of your screen time. ' }), 'Open it now and copy two numbers from the past 7 days.']),
      el('div', { class: 'ostabs' }, [tab('iphone', 'iPhone'), tab('android', 'Android')]),
      phoneDemo(which),
      el('ol', { class: 'psteps' }, PHONE_STEPS[which].map((parts) => el('li', {}, parts.map((x) => (x.nodeType ? x.cloneNode(true) : x))))),
      el('p', { class: 'muted', text: 'Hours a day. 1 hour 30 minutes = 1.5, or type 1:30.' })])];
  // On screen the boxes follow the order the numbers appear on the phone (total at the top, apps below).
  // The printed proforma keeps the paper's order: a) academic apps, b) total.
  const box = (key, n, label) => {
    const f = Object.assign({}, fieldOf_(key), { label: label, hint: '' });
    const card = field(f); card.classList.add('pbox', 'pbox' + n);
    const lab = card.querySelector('.lab'); if (lab) lab.prepend(el('i', { class: 'ptag', 'aria-label': 'Number ' + n, text: String(n) }));
    card.append(weekHelper(key)); return card;
  };
  kids.push(box('q5b_dev_total', 1, 'Total screen time a day ("Daily Average" or "Total Screen Time")'));
  kids.push(box('q5a_dev_acad', 2, 'Study and work apps a day (PDF readers, learning platforms, medical-education apps, EMR-related apps, productivity tools used for study or clinical work)'));
  return kids;
}

function sectionScreen(sec) {
  if (sec === 'consent') return consentScreen();
  if (sec === 's4b') return phoneScreen();
  const s = SECTIONS.filter((x) => x.id === sec)[0];
  const kids = [el('h1', { text: s.title })];
  if (sec === 'screen') kids.push(el('p', { class: 'muted', text: 'For postgraduate trainees (PGY-1 to PGY-5) of the clinical departments of ' + CFG.INSTITUTION + '.' }));
  if (sec === 's4') kids.push(el('p', { class: 'muted', text: 'Screen time includes smartphone, tablet, computer and TV.' }));
  if (s.stem) kids.push(el('div', { class: 'stem' }, [el('b', { text: s.stem }), el('div', { class: 'muted', text: s.note })]));
  FIELDS.filter((f) => secOf(f) === sec && shown_(f, T.a, ctx())).forEach((f) => kids.push(field(f)));
  if (sec === 's2' || sec === 's3') {
    const keys = FIELDS.filter((f) => f.sec === sec).map((f) => f.key), done = keys.filter((k) => !blank_(T.a[k])).length;
    kids.push(el('p', { class: 'muted center', text: done + ' of ' + keys.length + ' answered' }));
  }
  return kids;
}
function reviewScreen() {
  const c = ctx(), errs = validate_(clean_(T.a, c), c);
  const kids = [el('h1', { text: 'Check and send' })];
  SECTIONS.forEach((s, i) => {
    if (s.id === 'screen') return;
    const bad = FIELDS.some((f) => f.sec === s.id && errs[f.key]);
    kids.push(el('div', { class: 'card rev' + (bad ? ' bad' : '') }, [
      el('div', {}, [el('b', { text: s.title }), el('div', { class: bad ? 'errtxt' : 'muted', text: bad ? 'Some answers are missing' : 'Complete' })]),
      el('button', { type: 'button', class: 'btn ghost small', 'data-go': s.id, onclick: () => { T.step = i; saveDraft(); render(); window.scrollTo(0, 0); } }, 'Edit')]));
  });
  kids.push(el('p', { class: 'muted', text: 'After you send, the answers cannot be changed. No score is shown.' }));
  return kids;
}
function msgScreen(title, lines, cls) { return [el('div', { class: 'card msg ' + (cls || '') }, [el('h1', { text: title })].concat(lines.map((l) => el('p', { text: l }))))]; }

function render() {
  closeDrop(false);
  const tb = document.getElementById('testbar');
  tb.textContent = DEBUG ? 'DEBUG link: test answers, not study data' + (T.cfg.version ? ' | script ' + T.cfg.version : '') + ' | page ' + BUILD_ID : 'TEST copy: practice only, not study data';
  tb.classList.toggle('hidden', !(T.cfg.test || DEBUG));
  const m = main(), bar = document.getElementById('progbar');
  let kids = [], foot = null;
  if (T.screen === 'nolink') kids = msgScreen('Survey link needed', ['Please open this survey from the link or QR code you were given.']);
  else if (T.screen === 'closed') kids = msgScreen('The survey is closed', [LS.get(K('out')) ? 'Your answers are kept on this phone and will be sent if the survey opens again. Open this page again later.' : 'Thank you for your interest.']);
  else if (T.screen === 'screened') {
    kids = msgScreen('Thank you', ['This survey is for trainees who have been in their current training post for at least 1 month, so you do not need to answer it now.', 'No answers have been kept.'], 'good');
    if (DEBUG) kids.push(el('p', { class: 'muted center', text: 'Debug: nothing was counted.' }));
    foot = el('div', { class: 'foot' }, [el('button', { type: 'button', class: 'btn ghost', id: 'unscreen', onclick: () => { LS.del(K('screened')); delete T.a.elig_month; T.step = 0; T.screen = 'form'; saveDraft(); render(); } }, 'I chose the wrong answer')]);
  } else if (T.screen === 'debugdone') {
    kids = debugDone();
    foot = el('div', { class: 'foot' }, [el('button', { type: 'button', class: 'btn primary', id: 'again', onclick: restart }, 'Start a new test')]);
  } else if (T.screen === 'done') {
    kids = msgScreen('Thank you', ['Your response has been received. You may close this page.'], 'good');
    if (T.signed) kids.push(el('button', { type: 'button', class: 'btn ghost block printbtn', id: 'printsigned', onclick: () => printForm(T.signed, true) }, 'Print or save my consent form and answers'));
  }
  else if (T.screen === 'already') kids = msgScreen('Already answered', ['This phone has already sent a response to this survey. Thank you.'], 'good');
  else if (T.screen === 'queued') {
    kids = msgScreen('Saved on this phone', ['There is no signal right now. Your answers are saved on this phone and will be sent automatically when it is online.', 'Keep this page open, or open it again later from the same link.'], 'warn');
    foot = el('div', { class: 'foot' }, [el('button', { type: 'button', class: 'btn primary', id: 'retry', disabled: T.busy, onclick: () => send() }, T.busy ? 'Sending...' : 'Try again now')]);
  } else if (T.screen === 'sending') kids = msgScreen('Sending...', ['Please wait.']);
  else {
    const step = STEPS[T.step];
    kids = step === 'review' ? reviewScreen() : sectionScreen(step);
    if (T.msg) kids.unshift(el('div', { class: 'card warnbox', role: 'alert', text: T.msg }));
    foot = el('div', { class: 'foot' }, [
      T.step > 0 ? el('button', { type: 'button', class: 'btn ghost', id: 'back', onclick: back }, 'Back') : null,
      DEBUG && step !== 'review' ? el('button', { type: 'button', class: 'btn ghost', id: 'fill', onclick: fillTest }, 'Fill') : null,
      el('button', { type: 'button', class: 'btn primary', id: 'next', onclick: next },
        step === 'screen' ? 'Continue' : step === 'consent' ? 'Agree and start' : step === 'review' ? 'Send my answers' : step === 's5' ? 'Review' : 'Next')]);
  }
  bar.style.width = (T.screen === 'form' ? Math.round(100 * T.step / (STEPS.length - 1)) : T.screen === 'done' || T.screen === 'already' || T.screen === 'debugdone' ? 100 : 0) + '%';
  m.replaceChildren.apply(m, kids.concat(foot ? [foot] : []));
}

function back() { if (T.step > 0) { T.step--; T.msg = ''; saveDraft(); render(); window.scrollTo(0, 0); } }
function next() {
  const step = STEPS[T.step], c = ctx();
  T.msg = '';
  if (step === 'review') { send(); return; }
  if (step === 'screen' && String(T.a.elig_month) === '0') { screenOut(); return; }
  const errs = stepErrors(step, c);
  T.errors = errs;
  if (Object.keys(errs).length) {
    render();
    const first = FIELDS.filter((f) => errs[f.key])[0], box = first && document.getElementById('f-' + first.key);
    if (box) box.scrollIntoView({ block: 'center' });
    return;
  }
  if (step === 'consent' && !T.started) T.started = Date.now();
  T.step++; saveDraft(); render(); window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- sending (kept in an outbox until the workbook answers)
async function send() {
  if (T.busy) return;
  let item = jget(K('out'));
  if (!item) {
    const c = ctx();
    item = { rid: hex(16), dev: device(), pilot: PILOT ? 1 : 0, debug: DEBUG ? 1 : 0, a: clean_(T.a, c), secs: T.started ? Math.round((Date.now() - T.started) / 1000) : null, build: BUILD_ID };
    LS.set(K('out'), JSON.stringify(item));
  }
  T.busy = true; T.screen = 'sending'; render();
  let r = null;
  try { r = await post(Object.assign({ op: 'submit' }, item)); } catch (e) { r = null; }
  T.busy = false;
  if (!r || (!r.ok && (r.code === 'busy' || r.code === 'setup'))) { T.screen = 'queued'; render(); return; }
  if (r.ok && r.debug) { LS.del(K('out')); LS.del(K('draft')); T.result = { id: r.id, derived: r.derived || {}, a: item.a }; T.screen = 'debugdone'; render(); window.scrollTo(0, 0); return; }
  if (r.ok && !r.debug) T.signed = Object.assign({}, item.a, consentValues(), item.a.p_name ? { p_name: item.a.p_name } : {});
  if (r.ok) { LS.set(K('done'), '1'); LS.del(K('out')); LS.del(K('draft')); T.screen = 'done'; render(); return; }
  if (r.code === 'already') { LS.set(K('done'), '1'); LS.del(K('out')); LS.del(K('draft')); T.screen = 'already'; render(); return; }
  if (r.code === 'closed') { T.cfg.live = false; T.screen = 'closed'; render(); return; }
  LS.del(K('out'));                                         // invalid or bad: the answers need changing on this phone
  if (r.code === 'invalid' && r.errors) {
    if (r.errors.p_name) { T.cfg.names = true; LS.set(K('cfg'), JSON.stringify(T.cfg)); }
    T.errors = r.errors;
    const first = FIELDS.filter((f) => r.errors[f.key])[0];
    T.step = Math.max(1, STEPS.indexOf(first ? secOf(first) : 'consent'));
  }
  T.msg = (r.error || 'Something went wrong.') + ' Please check the marked answers and send again.';
  T.screen = 'form'; saveDraft(); render(); window.scrollTo(0, 0);
}
// "No" to the 1-month question: only the event is sent (no answers), and the page says thank you.
function screenOut() {
  if (!DEBUG) LS.set(K('screened'), '1');
  LS.del(K('draft'));
  T.a = { elig_month: 0 }; T.errors = {}; T.screen = 'screened'; render(); window.scrollTo(0, 0);
  let item = jget(K('sout'));
  if (DEBUG) return;                                        // a debug run sends nothing for a screen-out
  if (!item) { item = { rid: hex(16), pilot: PILOT ? 1 : 0 }; LS.set(K('sout'), JSON.stringify(item)); }
  post(Object.assign({ op: 'screenout' }, item)).then((r) => { if (r && r.ok) LS.del(K('sout')); }).catch(() => {});
}
function retryOut() { const item = jget(K('sout')); if (item && navigator.onLine !== false) post(Object.assign({ op: 'screenout' }, item)).then((r) => { if (r && r.ok) LS.del(K('sout')); }).catch(() => {}); }
function retry() {
  retryOut(); if (T.screen === 'queued' && navigator.onLine !== false) send(); }

// ---------------------------------------------------------------- debug link (?debug=1): fill, send, see the worked-out values
const pickOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
function testValue(f) {
  if (f.type === 'tick') return 1;
  if (f.type === 'name') return 'Debug Tester';
  if (f.type === 'phone') return '03001234567';
  if (f.type === 'text') return 'Debug';
  if (f.type === 'int') { const lo = f.min === undefined ? 0 : f.min, hi = f.max === undefined ? lo + 20 : f.max; return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  if (f.type === 'dec') { const lo = f.min || 0, hi = Math.min(f.max === undefined ? 12 : f.max, 12); return Math.round((lo + Math.random() * (hi - lo)) * 2) / 2; }
  if (f.codes) return pickOf(f.codes)[0];
  return '';
}
// Fills every question on this screen that is still blank with a valid test answer (Yes to the screening question).
function fillTest() {
  const step = STEPS[T.step], c = ctx();
  for (let round = 0; round < 3; round++) {
    FIELDS.filter((f) => secOf(f) === step && shown_(f, T.a, c)).forEach((f) => {
      if (f.key === 'elig_month') { T.a.elig_month = 1; return; }
      if (f.type === 'many') { if (!f.items.some(([k]) => String(T.a[k]) === '1')) T.a[pickOf(f.items.filter(([k]) => k !== f.alone))[0]] = 1; return; }
      if (blank_(T.a[f.key])) T.a[f.key] = testValue(f);
    });
  }
  // Phone hours: total first, then study apps no more than the total.
  if (step === 's4b') { T.a.q5b_dev_total = Math.round((2 + Math.random() * 10) * 2) / 2; T.a.q5a_dev_acad = Math.round(Math.random() * T.a.q5b_dev_total * 2) / 2; }
  // Any value the shared checks still refuse is set again until it passes.
  for (let i = 0; i < 40; i++) {
    const errs = stepErrors(step, c), bad = Object.keys(errs);
    if (!bad.length) break;
    bad.forEach((k) => { const f = fieldOf_(k); if (f && f.type !== 'many') T.a[k] = testValue(f); });
  }
  T.errors = {}; saveDraft(); render();
}
function debugDone() {
  const r = T.result || { derived: {} }, rows = [];
  DERIVED.forEach((d) => { let v = r.derived[d.key]; const code = d.codes && d.codes.filter((x) => String(x[0]) === String(v))[0]; if (code) v = v + ' = ' + code[1]; rows.push(el('tr', {}, [el('td', { text: d.label }), el('td', { class: 'num', text: v === '' || v === undefined ? '(blank)' : String(v) })])); });
  return [el('div', { class: 'card msg good' }, [el('h1', { text: 'Debug answer received' }), el('p', { text: (r.id || '') + ' is in the DEBUG tab. It is not counted and not exported.' })]),
    el('div', { class: 'card' }, [el('h3', { class: 'sub', text: 'Worked out by the workbook' }), el('table', { class: 'dtab' }, rows)])];
}
function restart() { LS.del(K('draft')); LS.del(K('out')); T.a = {}; T.step = 0; T.started = null; T.errors = {}; T.result = null; T.msg = ''; T.screen = 'form'; render(); window.scrollTo(0, 0); }

// ---------------------------------------------------------------- blank consent form for hard copies (?form=1)
function blankForm(which) {
  document.body.classList.add('formpage');
  main().replaceChildren(el('div', { class: 'noprint formbar' }, [el('button', { type: 'button', class: 'btn primary', id: 'printblank', onclick: () => window.print() }, 'Print')]),
    paper({}, { consent: which !== 'proforma', proforma: which !== 'consent' }));
}

// ---------------------------------------------------------------- printable QR poster (?poster=1)
function poster() {
  document.body.classList.add('posterpage');
  const link = location.origin + location.pathname + '?d=' + D + (PILOT ? '&pilot=1' : '');
  const q = qrcode(0, 'M'); q.addData(link); q.make();
  main().replaceChildren(el('div', { class: 'poster' }, [
    el('h1', { text: 'Postgraduate trainees: ' + CFG.MINUTES + '-minute survey' + (PILOT ? ' (pilot)' : '') }),
    el('h2', { text: CFG.TITLE }),
    el('img', { class: 'qr', alt: 'QR code for the survey', src: q.createDataURL(8, 4) }),
    el('p', { class: 'big', text: 'Scan with your phone camera' }),
    el('p', { class: 'muted', text: 'Voluntary and confidential. PGY-1 to PGY-5 of the clinical departments of ' + CFG.INSTITUTION + '.' }),
    el('p', { class: 'muted', text: 'Principal investigator: ' + CFG.PI_NAME + ', ' + CFG.CONTACT }),
    el('button', { type: 'button', class: 'btn primary noprint', onclick: () => window.print() }, 'Print')
  ]));
}

// ---------------------------------------------------------------- start
async function start() {
  if (!D && !QS.get('form') && !QS.get('proforma')) { T.screen = 'nolink'; render(); return; }
  if (QS.get('form') || QS.get('proforma')) { blankForm(QS.get('form') && QS.get('proforma') ? 'both' : QS.get('proforma') ? 'proforma' : 'consent'); return; }
  if (QS.get('poster')) { poster(); return; }
  if (!DEBUG && LS.get(K('done'))) { T.screen = 'already'; render(); return; }
  if (!DEBUG && LS.get(K('screened'))) { T.screen = 'screened'; render(); retryOut(); return; }
  const pending = !!jget(K('out'));
  render();
  await hello();
  if (pending) { send(); return; }
  if (T.cfg.live === false && !DEBUG) T.screen = 'closed';
  render();
}
window.addEventListener('online', retry);
document.addEventListener('visibilitychange', () => { if (!document.hidden) retry(); });
setInterval(retry, 30000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
start();
