// PG Screen Time Survey page. Questions, checks and totals come from logic.js, which build.js copies from
// DPS_Survey.gs, so this page and the workbook can never disagree. A link with &pilot=1 marks answers as pilot. Answers stay on this phone only until they are
// sent; nothing is kept after a successful send except a mark that this phone has answered.
'use strict';
const BUILD_ID = '30e0816bb085';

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
const K = (n) => 'sts-' + n + '-' + D.slice(-16);
const PILOT = QS.get('pilot') === '1';
const API = () => 'https://script.google.com/macros/s/' + D + '/exec';
const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ('0' + b.toString(16)).slice(-2)).join('');
function device() { let d = LS.get('sts-dev'); if (!/^[0-9a-f]{32}$/.test(d || '')) { d = hex(16); LS.set('sts-dev', d); } return d; }

const STEPS = ['screen', 'consent', 's1', 's2', 's3', 's4', 's5', 'review'];
const T = { cfg: jget(K('cfg')) || { names: false, live: true, test: false }, a: {}, step: 0, started: null, errors: {}, screen: 'form', msg: '', busy: false };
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
function field(f) {
  if (f.type === 'likert') return likert(f);
  if (f.type === 'tick') {
    const on = String(T.a[f.key]) === '1';
    return el('div', { class: 'card' + (T.errors[f.key] ? ' bad' : ''), id: 'f-' + f.key }, [
      el('button', { type: 'button', class: 'tick' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': on ? 'true' : 'false', 'data-k': f.key,
        onclick: () => { setVal(f.key, on ? '' : 1); rerender(); } }, [el('span', { class: 'box', 'aria-hidden': 'true' }), el('span', { text: f.label })]),
      errBox(f.key)]);
  }
  const body = f.type === 'one' ? choiceList(f) : f.type === 'many' ? many(f) : input(f);
  return el('div', { class: 'card' + (T.errors[f.key] ? ' bad' : ''), id: 'f-' + f.key }, [
    el('label', { class: 'lab', for: f.type === 'one' || f.type === 'many' ? null : 'i-' + f.key, text: f.label }),
    f.hint ? el('div', { class: 'hint', text: f.hint }) : null, body, errBox(f.key)]);
}

// ---------------------------------------------------------------- screens
function consentIntro() {
  const names = !!T.cfg.names;
  return el('div', { class: 'card info' }, [
    el('h2', { text: CFG.TITLE }),
    el('p', { class: 'muted', text: 'A cross-sectional study at ' + CFG.INSTITUTION + '. Principal investigator: ' + CFG.PI_NAME + ' (' + CFG.CONTACT + ').' }),
    el('p', { text: 'You are invited to take part in a study on how much time postgraduate trainees spend on screens, for academic and non-academic purposes, and how this relates to their clinical learning, supervision and training satisfaction.' }),
    el('p', { text: 'Taking part means filling in this survey. It takes about ' + CFG.MINUTES + ' minutes.' }),
    el('p', { text: names ? 'Your answers are kept strictly confidential. Your name and mobile number are kept in a separate, locked register, used only to make sure each trainee answers once, and are never shown with your answers or in any report or publication.'
      : 'Your answers are kept strictly confidential. This survey does not ask your name, and nothing you enter is shown in any report or publication in a way that identifies you.' }),
    el('p', { text: 'There are no significant risks. Taking part is entirely voluntary: you may leave any question or stop at any stage without consequences.' })
  ]);
}
function sectionScreen(sec) {
  const s = SECTIONS.filter((x) => x.id === sec)[0];
  const kids = [el('h1', { text: s.title })];
  if (sec === 'screen') kids.push(el('p', { class: 'muted', text: 'For postgraduate trainees (PGY-1 to PGY-5) of the clinical departments of ' + CFG.INSTITUTION + '.' }));
  if (sec === 'consent') kids.push(consentIntro(), el('h3', { class: 'sub', text: 'Consent' }));
  if (sec === 's4') kids.push(el('p', { class: 'muted', text: 'Screen time includes smartphone, tablet, computer and TV.' }));
  if (s.stem) kids.push(el('div', { class: 'stem' }, [el('b', { text: s.stem }), el('div', { class: 'muted', text: s.note })]));
  FIELDS.filter((f) => f.sec === sec && shown_(f, T.a, ctx())).forEach((f) => kids.push(field(f)));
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
  document.getElementById('testbar').classList.toggle('hidden', !T.cfg.test);
  const m = main(), bar = document.getElementById('progbar');
  let kids = [], foot = null;
  if (T.screen === 'nolink') kids = msgScreen('Survey link needed', ['Please open this survey from the link or QR code you were given.']);
  else if (T.screen === 'closed') kids = msgScreen('The survey is closed', [LS.get(K('out')) ? 'Your answers are kept on this phone and will be sent if the survey opens again. Open this page again later.' : 'Thank you for your interest.']);
  else if (T.screen === 'screened') {
    kids = msgScreen('Thank you', ['This survey is for trainees who have been in their current training post for at least 1 month, so you do not need to answer it now.', 'No answers have been kept.'], 'good');
    foot = el('div', { class: 'foot' }, [el('button', { type: 'button', class: 'btn ghost', id: 'unscreen', onclick: () => { LS.del(K('screened')); delete T.a.elig_month; T.step = 0; T.screen = 'form'; saveDraft(); render(); } }, 'I chose the wrong answer')]);
  } else if (T.screen === 'done') kids = msgScreen('Thank you', ['Your response has been received. You may close this page.'], 'good');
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
      el('button', { type: 'button', class: 'btn primary', id: 'next', onclick: next },
        step === 'screen' ? 'Continue' : step === 'consent' ? 'Agree and start' : step === 'review' ? 'Send my answers' : step === 's5' ? 'Review' : 'Next')]);
  }
  bar.style.width = (T.screen === 'form' ? Math.round(100 * T.step / (STEPS.length - 1)) : T.screen === 'done' || T.screen === 'already' ? 100 : 0) + '%';
  m.replaceChildren.apply(m, kids.concat(foot ? [foot] : []));
}

function back() { if (T.step > 0) { T.step--; T.msg = ''; saveDraft(); render(); window.scrollTo(0, 0); } }
function next() {
  const step = STEPS[T.step], c = ctx();
  T.msg = '';
  if (step === 'review') { send(); return; }
  if (step === 'screen' && String(T.a.elig_month) === '0') { screenOut(); return; }
  const errs = validate_(clean_(T.a, c), c, step);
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
    item = { rid: hex(16), dev: device(), pilot: PILOT ? 1 : 0, a: clean_(T.a, c), secs: T.started ? Math.round((Date.now() - T.started) / 1000) : null, build: BUILD_ID };
    LS.set(K('out'), JSON.stringify(item));
  }
  T.busy = true; T.screen = 'sending'; render();
  let r = null;
  try { r = await post(Object.assign({ op: 'submit' }, item)); } catch (e) { r = null; }
  T.busy = false;
  if (!r || (!r.ok && (r.code === 'busy' || r.code === 'setup'))) { T.screen = 'queued'; render(); return; }
  if (r.ok) { LS.set(K('done'), '1'); LS.del(K('out')); LS.del(K('draft')); T.screen = 'done'; render(); return; }
  if (r.code === 'already') { LS.set(K('done'), '1'); LS.del(K('out')); LS.del(K('draft')); T.screen = 'already'; render(); return; }
  if (r.code === 'closed') { T.cfg.live = false; T.screen = 'closed'; render(); return; }
  LS.del(K('out'));                                         // invalid or bad: the answers need changing on this phone
  if (r.code === 'invalid' && r.errors) {
    if (r.errors.p_name) { T.cfg.names = true; LS.set(K('cfg'), JSON.stringify(T.cfg)); }
    T.errors = r.errors;
    const first = FIELDS.filter((f) => r.errors[f.key])[0];
    T.step = Math.max(1, STEPS.indexOf(first ? first.sec : 'consent'));
  }
  T.msg = (r.error || 'Something went wrong.') + ' Please check the marked answers and send again.';
  T.screen = 'form'; saveDraft(); render(); window.scrollTo(0, 0);
}
// "No" to the 1-month question: only the event is sent (no answers), and the page says thank you.
function screenOut() {
  LS.set(K('screened'), '1'); LS.del(K('draft'));
  T.a = { elig_month: 0 }; T.errors = {}; T.screen = 'screened'; render(); window.scrollTo(0, 0);
  let item = jget(K('sout'));
  if (!item) { item = { rid: hex(16), pilot: PILOT ? 1 : 0 }; LS.set(K('sout'), JSON.stringify(item)); }
  post(Object.assign({ op: 'screenout' }, item)).then((r) => { if (r && r.ok) LS.del(K('sout')); }).catch(() => {});
}
function retryOut() { const item = jget(K('sout')); if (item && navigator.onLine !== false) post(Object.assign({ op: 'screenout' }, item)).then((r) => { if (r && r.ok) LS.del(K('sout')); }).catch(() => {}); }
function retry() {
  retryOut(); if (T.screen === 'queued' && navigator.onLine !== false) send(); }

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
  if (!D) { T.screen = 'nolink'; render(); return; }
  if (QS.get('poster')) { poster(); return; }
  if (LS.get(K('done'))) { T.screen = 'already'; render(); return; }
  if (LS.get(K('screened'))) { T.screen = 'screened'; render(); retryOut(); return; }
  const pending = !!jget(K('out'));
  render();
  await hello();
  if (pending) { send(); return; }
  if (T.cfg.live === false) T.screen = 'closed';
  render();
}
window.addEventListener('online', retry);
document.addEventListener('visibilitychange', () => { if (!document.hidden) retry(); });
setInterval(retry, 30000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
start();
