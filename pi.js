// PI app for the Screen Time Survey: dashboard and link sharing on the PI's phone. Same look as the TBDM Field app.
// The workbook sends counts, flags and links only (never names or mobile numbers). The last copy is kept on the
// phone so the dashboard opens with no signal; it says when it was last updated.
'use strict';
const BUILD_ID = 'a7eb104697ec';
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
const QS = new URLSearchParams(location.search);
const okD = (d) => /^[A-Za-z0-9_-]{20,120}$/.test(d || '');
if (okD(QS.get('d'))) LS.set('stspi-d', QS.get('d'));
const D = LS.get('stspi-d') || '';
const API = () => 'https://script.google.com/macros/s/' + D + '/exec';
const T = { tab: 'home', data: null, busy: false, err: '', online: navigator.onLine !== false };
try { T.data = JSON.parse(LS.get('stspi-data') || 'null'); } catch (e) { T.data = null; }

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
const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.6l1.7-2.1M20 20v-4.5h-4.5"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 19.5h1.5M19.5 14v1.5"/>',
  chat: '<path d="M4 19.5 5.3 16A8 8 0 1 1 8 18.7z"/><path d="M9.2 9.5c.3 2 2.2 3.9 4.3 4.3l1-1.1 1.8.8c-.2 1-1.1 1.6-2.1 1.5-3-.3-5.6-2.9-5.9-5.9 0-1 .5-1.9 1.5-2.1l.8 1.8z"/>',
  print: '<path d="M7 9V3.5h10V9M7 17.5H4.5a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H17"/><rect x="7" y="14" width="10" height="7" rx="1"/>'
};
function icon(k) { const s = el('span', { class: 'ico', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</svg>'; return s; }
function toast(t) { const o = document.querySelector('.toast'); if (o) o.remove(); const e = el('div', { class: 'toast', role: 'status', text: t }); document.body.append(e); setTimeout(() => e.remove(), 2400); }

async function post(body, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 40000);
  try {
    const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ac.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (e) { const x = new Error('not json'); x.kind = 'page'; throw x; }
  } finally { clearTimeout(t); }
}
// Says why a request failed, in words: no internet, too slow, or the workbook's web app is not open to "Anyone".
async function why(e) {
  if (navigator.onLine === false) return 'No internet on this phone. Try again when online.';
  if (e && e.name === 'AbortError') return 'The workbook took too long to answer. Tap again; the first request of the day can be slow.';
  if (e && /HTTP 404/.test(e.message)) return 'This link points to a web app that does not exist. In the Sheet, use "PI: connect my phone" again and open the new link.';
  try {
    const r = await fetch(API(), { method: 'GET', redirect: 'follow' });
    const j = JSON.parse(await r.text());
    if (j && j.ok) return 'The workbook answered (version ' + j.version + ') but this request failed. Tap again.' + (j.version < '2.3' ? ' The Sheet needs version 2.3: wait for the automatic update or use "PI: install update".' : '');
  } catch (e2) { /* falls through */ }
  return 'The workbook web app is not open to everyone. In Apps Script: Deploy > Manage deployments > pencil > Who has access: Anyone > Deploy. Then try again.';
}
async function refresh(quiet) {
  if (T.busy || !LS.get('stspi-token')) return;
  T.busy = true; T.err = ''; draw();
  try {
    const r = await post({ op: 'pi', token: LS.get('stspi-token') });
    if (r && r.ok) { T.data = r; LS.set('stspi-data', JSON.stringify(r)); T.online = true; if (!quiet) toast('Updated'); }
    else if (r && r.code === 'auth') { LS.del('stspi-token'); LS.del('stspi-data'); T.data = null; T.err = r.error; }
    else if (r && r.code === 'setup') T.err = 'The workbook is being updated. Try again in a minute.';
    else T.err = (r && r.error) || 'Could not update.';
  } catch (e) { T.online = false; T.err = 'No signal or workbook not reachable: showing the copy saved on this phone.'; }
  T.busy = false; draw();
}

// ---------------------------------------------------------------- connect this phone
function connectScreen() {
  const box = el('input', { id: 'code', type: 'text', inputmode: 'text', autocomplete: 'one-time-code', autocapitalize: 'characters', maxlength: '9', placeholder: 'ABCD 2345' });
  const msg = el('div', { class: 'err', id: 'cmsg', text: T.err || '' });
  const go = async () => {
    const code = box.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 8) { msg.textContent = 'The code has 8 letters and numbers.'; return; }
    btn.disabled = true; msg.textContent = 'Connecting...';
    try {
      const r = await post({ op: 'pair', code });
      if (r && r.ok) { LS.set('stspi-token', r.token); T.err = ''; draw(); refresh(true); return; }
      msg.textContent = (r && r.error) || 'Could not connect.';
    } catch (e) { msg.textContent = 'Checking...'; msg.textContent = await why(e); }
    btn.disabled = false;
  };
  const btn = el('button', { type: 'button', class: 'btn primary block', id: 'connect', onclick: go }, 'Connect');
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  return el('div', { class: 'lock' }, [
    el('h1', { text: 'Screen Time Survey' }), el('p', { text: 'PI app: dashboard and survey links' }),
    D ? el('div', { class: 'joinbox' }, [el('label', { for: 'code', text: 'Code from the Sheet' }), box, btn, msg])
      : el('p', { class: 'err', text: 'Open this app from the link the Sheet gives you ("PI: connect my phone").' }),
    el('ol', { class: 'jsteps' }, [el('li', { text: 'On a computer, open the survey Sheet.' }), el('li', { text: 'Menu Screen Time Survey > PI: connect my phone.' }), el('li', { text: 'Type the 8-character code here.' })])
  ]);
}

// ---------------------------------------------------------------- screens
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
function bars(list, total) {
  const max = Math.max(1, ...list.map((x) => x[1]));
  return el('div', { class: 'list' }, list.map(([label, k]) => el('div', { class: 'row barrow' + (k ? '' : ' zero') }, [
    el('div', { class: 'main' }, [el('div', { text: label }), el('div', { class: 'bar' }, el('i', { class: 'w' + Math.round((20 * k) / max) }))]),
    el('b', { class: 'num', text: String(k) }), el('span', { class: 'sub pc', text: total ? pct(k, total) + '%' : '' })])));
}
function homeScreen(d) {
  const kids = [];
  const flags = d.flags.length;
  kids.push(el('div', { class: 'card hero' }, [
    el('div', { class: 'herotop' }, [el('span', { text: 'Responses' }), el('span', { class: 'chip ' + (d.live ? 'ok' : 'bad'), text: d.live ? 'Survey open' : 'Survey closed' })]),
    el('div', { class: 'big' }, [el('b', { text: String(d.n) }), el('span', { text: ' of ' + d.target })]),
    el('div', { class: 'prog' }, el('i', { class: 'w' + Math.min(20, Math.round((20 * d.n) / d.target)) })),
    el('div', { class: 'heroft', text: pct(d.n, d.target) + '% of target' + (d.last ? ' | last ' + d.last.slice(8, 10) + '-' + d.last.slice(5, 7) + ' ' + d.last.slice(11) : '') })]));
  kids.push(el('div', { class: 'tiles' }, [
    el('button', { type: 'button', class: 'tile people', onclick: () => go('links') }, [el('b', { text: 'Share links' }), el('span', { text: 'Main, pilot, debug' })]),
    el('button', { type: 'button', class: 'tile queries ' + (flags ? 'hot' : 'calm'), onclick: () => go('flags') }, [el('b', { text: flags + ' flag' + (flags === 1 ? '' : 's') }), el('span', { text: flags ? 'Need your decision' : 'Nothing to check' })]),
    el('div', { class: 'tile' }, [el('b', { text: d.main + ' main | ' + d.pilot + ' pilot' }), el('span', { text: 'By link' })]),
    el('div', { class: 'tile guide' }, [el('b', { text: d.screened + ' screened out' }), el('span', { text: 'Under 1 month in post; ' + d.debug + ' debug' })])
  ]));
  kids.push(el('h2', { text: 'Last 14 days' }));
  const mx = Math.max(1, ...d.days.map((x) => x[1]));
  kids.push(el('div', { class: 'card' }, [el('div', { class: 'spark' }, d.days.map(([day, k]) => el('div', { class: 'sc', title: day + ': ' + k }, [el('em', { text: k ? String(k) : '' }), el('i', { class: 'h' + Math.round((10 * k) / mx) }), el('small', { text: day.slice(8) })])))]));
  kids.push(el('h2', { text: 'By department' }));
  kids.push(d.n ? bars(d.dept.filter((x) => x[1]).sort((a, b) => b[1] - a[1]), d.n) : el('div', { class: 'card empty', text: 'No responses yet.' }));
  const none = d.dept.filter((x) => !x[1]).map((x) => x[0]);
  if (none.length && d.n) kids.push(el('p', { class: 'muted small pad', text: 'No responses yet: ' + none.join(', ') + '.' }));
  kids.push(el('h2', { text: 'By year of residency' }));
  kids.push(bars(d.pgy, d.n));
  return kids;
}
function flagsScreen(d) {
  const kids = [el('h2', { text: 'Flags' })];
  if (!d.flags.length) kids.push(el('div', { class: 'card empty', text: 'No flags. Nothing to check.' }));
  else kids.push(el('div', { class: 'feed queries hot' }, [el('div', { class: 'feedhead' }, [el('b', { text: 'For your decision' }), el('span', { class: 'fcount', text: String(d.flags.length) })])]
    .concat(d.flags.map(([id, why]) => el('div', { class: 'feedrow' }, el('div', { class: 'fmain' }, [id, el('small', { text: why })]))))));
  kids.push(el('p', { class: 'muted small pad', text: 'Nothing is removed automatically. Decide in the Sheet (RESPONSES tab).' }));
  return kids;
}
const INVITE = 'Postgraduate trainees: please fill in a 10-minute survey on screen time and clinical training (voluntary and confidential). PGY-1 to PGY-5, at least 1 month in your current post.';
async function shareLink(url, kind) {
  const text = kind === 'debug' ? url : INVITE + '\n' + url;
  if (navigator.share) { try { await navigator.share(kind === 'debug' ? { url } : { text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copy(text);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch (e) { const t = el('textarea', { class: 'offscreen' }); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); toast('Copied'); } catch (e2) { toast('Could not copy'); } t.remove(); }
}
function showQr(url, title) {
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const m = document.getElementById('modal');
  m.replaceChildren(el('div', { class: 'sheet center' }, [el('h3', { text: title }), el('img', { class: 'qrimg', alt: 'QR code', src: q.createDataURL(8, 4) }),
    el('p', { class: 'muted small', text: 'Let the trainee scan this with the phone camera.' }), el('div', { class: 'acts' }, [el('button', { type: 'button', class: 'btn block', id: 'qrclose', onclick: () => { m.hidden = true; } }, 'Close')])]));
  m.hidden = false;
}
function linkCard(kind, title, sub, url, cls) {
  if (!url) return el('div', { class: 'card warn', text: 'Links appear once the web app is deployed.' });
  return el('div', { class: 'lcard ' + cls, id: 'l-' + kind }, [
    el('div', { class: 'lhead' }, [el('b', { text: title }), el('span', { text: sub })]),
    el('div', { class: 'lurl', text: url.replace(/^https:\/\//, '') }),
    el('div', { class: 'lacts' }, [
      el('button', { type: 'button', class: 'la', 'data-a': 'share', onclick: () => shareLink(url, kind) }, [icon('share'), el('span', { text: 'Share' })]),
      kind === 'debug' ? null : el('a', { class: 'la', 'data-a': 'wa', href: 'https://wa.me/?text=' + encodeURIComponent(INVITE + '\n' + url), target: '_blank', rel: 'noopener' }, [icon('chat'), el('span', { text: 'WhatsApp' })]),
      el('button', { type: 'button', class: 'la', 'data-a': 'copy', onclick: () => copy(url) }, [icon('copy'), el('span', { text: 'Copy' })]),
      el('button', { type: 'button', class: 'la', 'data-a': 'qr', onclick: () => showQr(url, title) }, [icon('qr'), el('span', { text: 'QR' })]),
      kind === 'debug' ? null : el('a', { class: 'la', 'data-a': 'poster', href: url + '&poster=1', target: '_blank', rel: 'noopener' }, [icon('print'), el('span', { text: 'Poster' })])
    ])]);
}
function linksScreen(d) {
  const L = d.links || {};
  return [el('h2', { text: 'Survey links' }),
    linkCard('main', 'Main survey', 'For PGs. Counts towards ' + d.target + '.', L.main, 'main'),
    linkCard('pilot', 'Pilot', 'Marked pilot; also counts towards ' + d.target + '.', L.pilot, 'pilot'),
    el('h2', { class: 'confh', text: 'For you only' }),
    linkCard('debug', 'Debug', 'Test answers to the DEBUG tab. Never counted. Do not share.', L.debug, 'debug'),
    d.live ? null : el('div', { class: 'card alert', text: 'The survey is closed: the main and pilot links say so until you open it in the Sheet.' })];
}
function settingsScreen(d) {
  const row = (a, b) => el('div', { class: 'row' }, [el('div', { class: 'main' }, [el('div', { text: a })]), el('span', { class: 'sub', text: b })]);
  return [el('h2', { text: 'Workbook' }), el('div', { class: 'list' }, [
    row('Survey', d.live ? 'Open' : 'Closed'), row('Name register', d.names ? 'On' : 'Off'), row('Script version', d.version), row('Automatic updates', d.auto), row('Copy', d.test ? 'TEST copy' : 'Live')]),
  el('p', { class: 'muted small pad', text: 'Open or close the survey, export and erase are in the Sheet menu "Screen Time Survey".' }),
  el('h2', { text: 'This phone' }), el('div', { class: 'list' }, [row('App build', BUILD_ID), row('Last updated', d.at)]),
  el('div', { class: 'row2' }, [
    el('button', { type: 'button', class: 'btn', id: 'upd', onclick: () => location.reload() }, 'Update app'),
    el('button', { type: 'button', class: 'btn danger', id: 'unpair', onclick: confirmOff }, 'Disconnect')])];
}
function confirmOff() {
  const m = document.getElementById('modal');
  m.replaceChildren(el('div', { class: 'sheet stop' }, [el('h3', { text: 'Disconnect this phone?' }), el('p', { text: 'The dashboard is removed from this phone. To connect again you need a new code from the Sheet.' }),
    el('div', { class: 'acts' }, [el('button', { type: 'button', class: 'btn', id: 'keep', onclick: () => { m.hidden = true; } }, 'Cancel'),
      el('button', { type: 'button', class: 'btn danger', id: 'dooff', onclick: () => { m.hidden = true; LS.del('stspi-token'); LS.del('stspi-data'); T.data = null; T.tab = 'home'; draw(); } }, 'Disconnect')])]));
  m.hidden = false;
}

function go(t) { T.tab = t; draw(); window.scrollTo(0, 0); }
function draw() {
  const root = document.getElementById('root');
  if (!LS.get('stspi-token')) { root.replaceChildren(connectScreen()); return; }
  const d = T.data;
  const top = el('header', { class: 'top' }, [el('h1', { text: 'Screen Time Survey' }),
    el('button', { type: 'button', class: 'icon syncbtn' + (T.busy ? ' spin' : ''), id: 'sync', 'aria-label': 'Update', onclick: () => refresh() }, icon('sync'))]);
  const when = d ? (d.at.slice(0, 10) === today() ? d.at.slice(11) + ' today' : d.at.slice(8, 10) + '-' + d.at.slice(5, 7) + ' ' + d.at.slice(11)) : '';
  const st = el('div', { class: 'sync ' + (T.err ? 'off' : 'on') }, [el('span', { class: 'dot' }), el('span', { class: 'grow', text: T.busy ? 'Updating...' : T.err ? T.err : d ? 'Updated ' + when : '' })]);
  const tb = d && d.test ? el('div', { class: 'testbar', text: 'TEST copy: practice only' }) : null;
  const body = !d ? [el('div', { class: 'card empty', text: T.busy ? 'Loading the dashboard...' : (T.err || 'Pull the update button.') })]
    : T.tab === 'links' ? linksScreen(d) : T.tab === 'flags' ? flagsScreen(d) : T.tab === 'settings' ? settingsScreen(d) : homeScreen(d);
  const tabs = [['home', 'Home', 'home'], ['links', 'Links', 'link'], ['flags', 'Flags', 'flag'], ['settings', 'Settings', 'settings']];
  const nav = el('nav', { class: 'bnav' }, tabs.map(([id, lbl, ic]) => el('button', { type: 'button', class: 'bn' + (T.tab === id ? ' on' : ''), 'data-tab': id, onclick: () => go(id) },
    [icon(ic), el('span', { class: 'lbl', text: lbl }), id === 'flags' && d && d.flags.length ? el('i', { class: 'badge', text: String(d.flags.length) }) : null])));
  root.replaceChildren(top, st, tb || '', el('main', {}, body), nav);
}
function today() { const n = new Date(Date.now() + 5 * 3600000); return n.toISOString().slice(0, 10); }   // Pakistan time, as the workbook

draw();
refresh(true);
window.addEventListener('online', () => refresh(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
