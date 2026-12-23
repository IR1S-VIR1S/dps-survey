// PI app for the Screen Time Survey: dashboard and link sharing on the PI's phone. Same look as the TBDM Field app.
// The workbook sends counts, flags and links only (never names or mobile numbers). The last copy is kept on the
// phone so the dashboard opens with no signal; it says when it was last updated.
'use strict';
const BUILD_ID = '05de98b59299';
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
const QS = new URLSearchParams(location.search);
const okD = (d) => /^[A-Za-z0-9_-]{20,120}$/.test(d || '');
if (okD(QS.get('d'))) LS.set('stspi-d', QS.get('d'));
// The private link carries the key. It stays in the address on purpose: an iPhone Home Screen copy has its own storage
// and starts from the address it was added with (the manifest has no start_url), so it must carry the key itself.
function takeLink(text) {
  const m = /[?&]d=([A-Za-z0-9_-]{20,120})&k=([0-9a-f]{48})/.exec(text || '');
  if (!m) return false;
  if (LS.get('stspi-token') !== m[2]) LS.del('stspi-data');
  LS.set('stspi-d', m[1]); LS.set('stspi-token', m[2]);
  return true;
}
takeLink(location.search);
const D_ = () => LS.get('stspi-d') || '';
const API = () => 'https://script.google.com/macros/s/' + D_() + '/exec';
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
  bug: '<path d="M8.5 8.5a3.5 3.5 0 0 1 7 0v1h-7z"/><rect x="7" y="9.5" width="10" height="10" rx="5"/><path d="M12 12v6M3.5 13H7M17 13h3.5M4.5 8l2.8 2M19.5 8l-2.8 2M4.5 19l2.8-2M19.5 19l-2.8-2"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6M20 16v-9"/>',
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
  if (e && /HTTP 404/.test(e.message)) return 'This link points to a web app that does not exist. In the Sheet, use "PI: my phone app link" again and open the new link.';
  try {
    const ac = new AbortController(); setTimeout(() => ac.abort(), 12000);
    const r = await fetch(API(), { method: 'GET', redirect: 'follow', signal: ac.signal });
    const j = JSON.parse(await r.text());
    if (j && j.ok) return 'The workbook answered (version ' + j.version + ') but this request failed. Tap again.' + (j.version < '2.4' ? ' The Sheet needs version 2.4: wait for the automatic update or use "PI: install update".' : '');
  } catch (e2) { /* falls through */ }
  return 'The workbook web app did not answer. Either the link points to a web app that no longer exists (fix: Sheet menu "PI: set the web app address", then "PI: my phone app link" again), or it is not open to everyone (Apps Script: Deploy > Manage deployments > pencil > Who has access: Anyone > Deploy).';
}
async function refresh(quiet) {
  if (T.busy && Date.now() - (T.busyAt || 0) < 60000) return;     // a request older than a minute is treated as lost
  if (!LS.get('stspi-token')) return;
  T.busyAt = Date.now();
  T.busy = true; T.err = ''; draw();
  try {
    const r = await post({ op: 'pi', token: LS.get('stspi-token') });
    if (r && r.ok) { T.data = r; T.forms = null; LS.set('stspi-data', JSON.stringify(r)); T.online = true; if (!quiet) toast('Updated'); }
    else if (r && r.code === 'auth') { LS.del('stspi-token'); LS.del('stspi-data'); T.data = null; T.err = r.error; }
    else if (r && r.code === 'setup') T.err = 'The workbook is being updated. Try again in a minute.';
    else T.err = (r && r.error) || 'Could not update.';
  } catch (e) { T.online = false; T.err = T.data ? 'No signal or workbook not reachable: showing the copy saved on this phone.' : 'Checking...'; if (!T.data) why(e).then((w) => { T.err = w; draw(); }); }
  T.busy = false; draw();
}

// ---------------------------------------------------------------- connect this phone
function connectScreen() {
  const box = el('input', { id: 'paste', type: 'url', autocomplete: 'off', placeholder: 'Paste your PI app link' });
  const msg = el('div', { class: 'err', id: 'cmsg', text: T.err || '' });
  const go = () => { if (takeLink(box.value)) { T.err = ''; T.data = null; draw(); refresh(true); } else msg.textContent = 'That is not your PI app link. Copy the whole link from the Sheet or WhatsApp.'; };
  const pasteBtn = navigator.clipboard && navigator.clipboard.readText ? el('button', { type: 'button', class: 'btn block ghostw', id: 'fromclip', onclick: async () => { try { box.value = await navigator.clipboard.readText(); go(); } catch (e) { msg.textContent = 'Long-press the box and choose Paste.'; } } }, 'Paste from clipboard') : null;
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  return el('div', { class: 'lock' }, [
    el('h1', { text: 'Screen Time Survey' }), el('p', { text: 'PI app: dashboard and survey links' }),
    el('div', { class: 'joinbox' }, [el('label', { for: 'paste', text: 'Your PI app link' }), box, el('button', { type: 'button', class: 'btn primary block', id: 'connect', onclick: go }, 'Connect'), pasteBtn, msg]),
    el('ol', { class: 'jsteps' }, [el('li', { text: 'In the Sheet: Screen Time Survey > PI: my phone app link.' }), el('li', { text: 'Copy the link (or copy it from your WhatsApp).' }), el('li', { text: 'Paste it here and tap Connect.' })])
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
    el('button', { type: 'button', class: 'tile people', onclick: () => go('links') }, [el('b', { text: 'Share links' }), el('span', { text: 'Main and pilot' })]),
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
// ---------------------------------------------------------------- Data tab: live statistics for the three objectives
// Rows come from the Sheet without names or numbers. Everything is worked out on the phone with stats.js (checked
// against SciPy). It is a running look at the data, not the final analysis.
const OLD_SHEET = (r, need) => (r && r.code === 'bad' ? 'The Sheet is on an older version. In the Sheet: Screen Time Survey > PI: install update (needs ' + need + ' or later).' : null);
const fmtP = (p) => (p === undefined || isNaN(p) ? '' : p < 0.001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, ''));
const f2 = (v) => (v === undefined || isNaN(v) ? '' : (Math.round(v * 100) / 100).toFixed(2));
const f1 = (v) => (v === undefined || isNaN(v) ? '' : (Math.round(v * 10) / 10).toFixed(1));
async function loadData() {
  T.dsBusy = true;
  try { const r = await post({ op: 'data', token: LS.get('stspi-token') }, 60000); T.ds = r && r.ok ? r : { err: OLD_SHEET(r, '3.0') || (r && r.error) || 'Could not load the data.' }; }
  catch (e) { T.ds = { err: 'No signal: could not load the data.' }; }
  T.dsBusy = false; if (T.tab === 'data') draw();
}
function dsRows() {
  const ds = T.ds, K = {}; ds.keys.forEach((k, i) => { K[k] = i; });
  const o = T.dopt || { who: 'all', flagged: true };
  const rows = ds.rows.map((r) => { const x = {}; ds.keys.forEach((k, i) => { x[k] = r[i]; }); x.q5c = x.q5a_dev_acad !== '' && x.q5b_dev_total !== '' ? Math.max(0, Number(x.q5b_dev_total) - Number(x.q5a_dev_acad)) : ''; return x; });
  return rows.filter((x) => (o.who === 'all' || (o.who === 'pilot') === (String(x.pilot) === '1')) && (o.flagged || (String(x.flag_fast) !== '1' && String(x.flag_dup) !== '1')));
}
const col = (rows, k) => rows.map((x) => x[k]);
function catBars(rows, key, labels) {
  const n = rows.length;
  return el('div', { class: 'list' }, labels.map(([c, t]) => { const k = rows.filter((x) => String(x[key]) === String(c)).length;
    return el('div', { class: 'row barrow' + (k ? '' : ' zero') }, [el('div', { class: 'main' }, [el('div', { text: t }), el('div', { class: 'bar' }, el('i', { class: 'w' + (n ? Math.round(20 * k / n) : 0) }))]),
      el('b', { class: 'num', text: String(k) }), el('span', { class: 'sub pc', text: n ? Math.round(100 * k / n) + '%' : '' })]); }));
}
function descRow(label, dsc, unit) {
  return el('div', { class: 'row' }, [el('div', { class: 'main' }, [el('div', { text: label }), el('span', { class: 'sub', text: dsc.n ? 'n ' + dsc.n + ' | mean ' + f2(dsc.mean) + ' \u00b1 ' + f2(dsc.sd) + ' | range ' + f1(dsc.min) + ' to ' + f1(dsc.max) : 'no answers yet' })]),
    el('b', { class: 'num wide', text: dsc.n ? f1(dsc.median) + (unit || '') : '' }), el('span', { class: 'sub pc wide', text: dsc.n ? '(' + f1(dsc.q1) + ' to ' + f1(dsc.q3) + ')' : '' })]);
}
function scatterSvg(xs, ys, xl, yl) {
  const P = []; for (let i = 0; i < xs.length; i++) if (xs[i] !== '' && ys[i] !== '' && !isNaN(Number(xs[i])) && !isNaN(Number(ys[i]))) P.push([Number(xs[i]), Number(ys[i])]);
  const W = 320, H = 200, L = 36, B = 28, xmax = Math.max(1, ...P.map((p) => p[0])), X = (v) => L + (W - L - 8) * v / xmax, Y = (v) => H - B - (H - B - 8) * (v - 1) / 4;
  let g = '<svg class="scat" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + yl + ' against ' + xl + '">';
  g += '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - 4) + '" y2="' + (H - B) + '" class="ax"/><line x1="' + L + '" y1="6" x2="' + L + '" y2="' + (H - B) + '" class="ax"/>';
  [1, 2, 3, 4, 5].forEach((v) => { g += '<text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" class="tk" text-anchor="end">' + v + '</text>'; });
  [0, 0.25, 0.5, 0.75, 1].forEach((f) => { const v = Math.round(xmax * f * 10) / 10; g += '<text x="' + X(v) + '" y="' + (H - B + 14) + '" class="tk" text-anchor="middle">' + v + '</text>'; });
  P.forEach((p) => { g += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4" class="pt"/>'; });
  g += '<text x="' + ((W + L) / 2) + '" y="' + (H - 2) + '" class="lb" text-anchor="middle">' + xl + ' (hours a day)</text></svg>';
  const d = el('div', { class: 'scatbox' }); d.innerHTML = g; return d;
}
function seg(key, opts, cur, onpick) { return el('div', { class: 'ftabs' }, opts.map(([v, t]) => el('button', { type: 'button', class: 'ftab' + (cur === v ? ' on' : ''), 'data-v': v, 'data-k': key, onclick: () => onpick(v) }, t))); }
function dataScreen() {
  if (!T.ds) { if (!T.dsBusy) loadData(); return [el('div', { class: 'card empty', text: 'Loading the data...' })]; }
  if (T.ds.err) return [el('div', { class: 'card empty' }, [el('p', { text: T.ds.err }), el('button', { type: 'button', class: 'btn primary', onclick: () => { T.ds = null; draw(); } }, 'Try again')])];
  const o = T.dopt = T.dopt || { who: 'all', flagged: true, method: 'spearman', x: 'q5b_dev_total', y: 'cl_mean' };
  const set = (k, v) => { o[k] = v; draw(); };
  const rows = dsRows(), n = rows.length, L = T.ds.labels, kids = [];
  const allN = T.ds.rows.length;
  kids.push(el('h2', { text: 'Which answers' }), el('div', { class: 'card' }, [
    seg('who', [['all', 'All'], ['main', 'Main'], ['pilot', 'Pilot']], o.who, (v) => set('who', v)),
    seg('flagged', [['1', 'Keep flagged'], ['0', 'Leave out flagged']], o.flagged ? '1' : '0', (v) => set('flagged', v === '1')),
    el('p', { class: 'muted small', id: 'dn', text: 'Analysing ' + n + ' of ' + allN + ' responses (target ' + T.ds.target + '). Debug answers are never included.' })]));
  if (n < 4) { kids.push(el('div', { class: 'card empty', text: 'Statistics appear once at least 4 responses are in this selection.' })); return kids; }
  // Objective 1
  kids.push(el('h2', { text: 'Objective 1: Screen time' }));
  kids.push(el('div', { class: 'gtitle', text: 'Total screen time a day (self-report)' }), catBars(rows, 'q1_total', L.q1_total || []));
  kids.push(el('div', { class: 'gtitle', text: 'Non-academic screen time' }), catBars(rows, 'nonacad_excess', [[0, 'Normal (2 hours or less)'], [1, 'Excessive (more than 2 hours)']]));
  kids.push(el('div', { class: 'gtitle', text: 'Academic screen time a day (self-report)' }), catBars(rows, 'q3_acad', L.q3_acad || []));
  kids.push(el('div', { class: 'gtitle', text: 'Screen use in bed' }), catBars(rows, 'q4_bed', L.q4_bed || []));
  kids.push(el('div', { class: 'gtitle', text: 'From the phone, hours a day: median (IQR)' }), el('div', { class: 'list' }, [
    descRow('Total', STATS.describe(col(rows, 'q5b_dev_total')), ' h'), descRow('Academic apps', STATS.describe(col(rows, 'q5a_dev_acad')), ' h'), descRow('Non-academic (total minus academic)', STATS.describe(col(rows, 'q5c')), ' h')]));
  // Objectives 2 and 3
  kids.push(el('h2', { text: 'Objectives 2 and 3: Training quality' }));
  const aCl = STATS.alpha([...Array(14)].map((_, i) => col(rows, 'cl' + (i + 1)))), aTs = STATS.alpha([...Array(7)].map((_, i) => col(rows, 'ts' + (i + 1))));
  kids.push(el('div', { class: 'gtitle', text: 'Mean scores (1 to 5): median (IQR)' }), el('div', { class: 'list' }, [
    descRow('Clinical learning and supervision', STATS.describe(col(rows, 'cl_mean'))), descRow('Training satisfaction', STATS.describe(col(rows, 'ts_mean')))]),
    el('p', { class: 'muted small pad', text: 'Cronbach\u2019s alpha: clinical learning and supervision ' + f2(aCl.alpha) + ' (14 items), training satisfaction ' + f2(aTs.alpha) + ' (7 items).' }));
  kids.push(el('div', { class: 'gtitle', text: 'Correlation with phone screen time' }), seg('method', [['spearman', 'Spearman'], ['pearson', 'Pearson']], o.method, (v) => set('method', v)));
  const X = [['q5b_dev_total', 'Total'], ['q5a_dev_acad', 'Academic'], ['q5c', 'Non-academic']], Yv = [['cl_mean', 'Clinical learning'], ['ts_mean', 'Training satisfaction']];
  const tbl = el('table', { class: 'stab', id: 'corr' }, [el('tr', {}, [el('th', { text: 'Phone hours' })].concat(Yv.map(([, t]) => el('th', { text: t }))))].concat(X.map(([xk, xt]) =>
    el('tr', {}, [el('td', { text: xt })].concat(Yv.map(([yk]) => { const c = STATS.correlate(col(rows, xk), col(rows, yk), o.method);
      return el('td', { class: c.p < 0.05 ? 'sig' : '' }, c.r === undefined ? 'too few' : [el('b', { text: (o.method === 'spearman' ? '\u03c1 ' : 'r ') + f2(c.r) }), el('br'), el('small', { text: '95% CI ' + f2(c.lo) + ' to ' + f2(c.hi) }), el('br'), el('small', { text: fmtP(c.p) + ', n ' + c.n })]); }))))));
  kids.push(el('div', { class: 'card tight' }, tbl));
  kids.push(el('div', { class: 'gtitle', text: 'Scatter' }), el('div', { class: 'card' }, [
    seg('x', X.map(([k, t]) => [k, t]), o.x, (v) => set('x', v)), seg('y', [['cl_mean', 'Clinical learning'], ['ts_mean', 'Satisfaction']], o.y, (v) => set('y', v)),
    scatterSvg(col(rows, o.x), col(rows, o.y), (X.filter((x) => x[0] === o.x)[0] || ['', ''])[1], o.y === 'cl_mean' ? 'Clinical learning' : 'Training satisfaction')]));
  const cats = (L.q1_total || []).map(([c, t]) => [t, rows.filter((x) => String(x.q1_total) === String(c))]);
  const kwC = STATS.kruskal(cats.map(([, g]) => col(g, 'cl_mean'))), kwT = STATS.kruskal(cats.map(([, g]) => col(g, 'ts_mean')));
  kids.push(el('div', { class: 'gtitle', text: 'Scores by self-reported total screen time' }), el('div', { class: 'card tight' }, el('table', { class: 'stab' }, [
    el('tr', {}, [el('th', { text: 'Total a day' }), el('th', { text: 'n' }), el('th', { text: 'Clinical learning median' }), el('th', { text: 'Satisfaction median' })])].concat(cats.map(([t, g]) =>
      el('tr', {}, [el('td', { text: t }), el('td', { text: String(g.length) }), el('td', { text: g.length ? f2(STATS.describe(col(g, 'cl_mean')).median) : '' }), el('td', { text: g.length ? f2(STATS.describe(col(g, 'ts_mean')).median) : '' })]))).concat([
      el('tr', {}, [el('td', { text: 'Kruskal-Wallis' }), el('td', { text: '' }), el('td', { text: kwC.H === undefined ? 'too few' : 'H ' + f2(kwC.H) + ', ' + fmtP(kwC.p) }), el('td', { text: kwT.H === undefined ? 'too few' : 'H ' + f2(kwT.H) + ', ' + fmtP(kwT.p) })])]))));
  // Subgroups
  kids.push(el('h2', { text: 'Subgroups' }));
  [['gender', 'Gender'], ['pgy', 'Year of residency'], ['program', 'Programme'], ['dept', 'Department']].forEach(([k, t]) => {
    const gs = (L[k] || []).map(([c, lab]) => [lab, rows.filter((x) => String(x[k]) === String(c))]).filter(([, g]) => g.length);
    const kc = STATS.kruskal(gs.map(([, g]) => col(g, 'cl_mean'))), kt = STATS.kruskal(gs.map(([, g]) => col(g, 'ts_mean')));
    kids.push(el('div', { class: 'gtitle', text: t }), el('div', { class: 'card tight' }, el('table', { class: 'stab' }, [el('tr', {}, [el('th', { text: '' }), el('th', { text: 'n' }), el('th', { text: 'Phone total h' }), el('th', { text: 'Clinical learning' }), el('th', { text: 'Satisfaction' })])]
      .concat(gs.map(([lab, g]) => el('tr', {}, [el('td', { text: lab }), el('td', { text: String(g.length) }), el('td', { text: f1(STATS.describe(col(g, 'q5b_dev_total')).median) }), el('td', { text: f2(STATS.describe(col(g, 'cl_mean')).median) }), el('td', { text: f2(STATS.describe(col(g, 'ts_mean')).median) })])))
      .concat(gs.length > 1 ? [el('tr', {}, [el('td', { text: 'Kruskal-Wallis p' }), el('td', { text: '' }), el('td', { text: '' }), el('td', { text: kc.p === undefined ? 'too few' : fmtP(kc.p) }), el('td', { text: kt.p === undefined ? 'too few' : fmtP(kt.p) })])] : []))));
  });
  // Export
  kids.push(el('h2', { text: 'Take the data away' }), el('button', { type: 'button', class: 'btn primary block', id: 'csv', onclick: () => exportCsv(rows) }, 'Share these ' + n + ' responses as CSV (no names)'),
    el('p', { class: 'muted small pad', text: 'Medians are shown with the interquartile range (type 7 quantiles; SPSS uses a slightly different rule). Spearman confidence intervals use Fisher z with SE \u221a(1.06/(n\u22123)). p values are not adjusted for the number of tests. This is a running look at the data; run the final analysis in SPSS from the Sheet export.' }));
  return kids;
}
async function exportCsv(rows) {
  const keys = T.ds.keys.concat(['q5c']), esc = (v) => { const t = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const text = [keys.join(',')].concat(rows.map((x) => keys.map((k) => esc(x[k])).join(','))).join('\r\n') + '\r\n';
  const file = new File([text], 'STS data ' + new Date().toISOString().slice(0, 10) + '.csv', { type: 'text/csv' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: file.name }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(file), a = el('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// ---------------------------------------------------------------- filled forms: consent + proforma as each trainee filled them
// The list comes from the Sheet when the Links tab opens; the pages (with names) are fetched only when printing and
// are not kept on the phone afterwards.
function formsBlock(d) {
  const box = el('div', { class: 'card fcard', id: 'forms' }, [el('div', { class: 'fhead' }, [el('b', { text: 'Filled forms' }),
    el('span', { class: 'muted small', text: 'Consent form and proforma together, as filled in by each trainee' })])]);
  const list = T.forms;
  if (!list && T.formsErr) { box.append(el('p', { class: 'err small', id: 'formserr', text: T.formsErr })); box.append(el('button', { type: 'button', class: 'btn small', onclick: () => { T.formsErr = ''; drawForms(); } }, 'Try again')); return box; }
  if (!list) { box.append(el('p', { class: 'muted small', text: 'Loading the list...' })); if (!T.formsBusy) loadForms(); return box; }
  if (!list.length) { box.append(el('p', { class: 'muted small', text: 'No responses yet. Answers from the debug survey are never listed here.' })); return box; }
  const pil = list.filter((x) => x[2]).length, f = T.ff || 'all';
  const tab = (id, label, n) => el('button', { type: 'button', class: 'ftab' + (f === id ? ' on' : ''), 'data-f': id, onclick: () => { T.ff = id; drawForms(); } }, label + ' (' + n + ')');
  box.append(el('div', { class: 'ftabs' }, [tab('all', 'All', list.length), tab('pilot', 'Pilot', pil), tab('main', 'Main', list.length - pil)]));
  const q = el('input', { type: 'search', class: 'fsearch', id: 'fsearch', placeholder: 'Search name or STS number', value: T.fq || '', autocomplete: 'off' });
  q.addEventListener('input', () => { T.fq = q.value; drawRows(); });
  box.append(q);
  const shown = () => list.filter((x) => (f === 'all' || (f === 'pilot') === !!x[2]) && (!T.fq || (x[0] + ' ' + (x[3] || '')).toLowerCase().includes(T.fq.trim().toLowerCase().replace(/^(\d+)$/, (m) => m.padStart(4, '0')))));
  const ids = shown().map((x) => x[0]);
  box.append(el('button', { type: 'button', class: 'btn primary block', id: 'printall', onclick: () => { const s = shown().map((x) => x[0]); printForms(s.length === list.length ? 'all' : s, s.length); } },
    [icon('print'), el('span', { text: ' Print ' + (f === 'all' && !T.fq ? 'all ' : 'these ') + ids.length + ' (' + (ids.length * 5) + ' pages approx.)' })]));
  const rowsBox = el('div', { class: 'flist', id: 'flist' });
  const drawRows = () => {
    const sel = shown();
    rowsBox.replaceChildren(...(sel.length ? sel.slice().reverse().map(([id, date, pilot, name]) => el('div', { class: 'frow' }, [
      el('div', { class: 'main' }, [el('div', {}, [id, pilot ? el('span', { class: 'chip pend', text: 'pilot' }) : null]), el('span', { class: 'sub', text: (name ? name + ' | ' : '') + date })]),
      el('button', { type: 'button', class: 'btn small', 'data-id': id, onclick: () => printForms([id], 1) }, [icon('print'), el('span', { text: ' Print' })])]))
      : [el('p', { class: 'muted small', text: 'None.' })]));
    const pa = document.querySelector('#printall span'); if (pa) pa.textContent = ' Print ' + (f === 'all' && !T.fq ? 'all ' : 'these ') + sel.length + ' (' + (sel.length * 5) + ' pages approx.)';
  };
  drawRows();
  box.append(rowsBox);
  return box;
}
function drawForms() { const old = document.getElementById('forms'); if (old && T.data) old.replaceWith(formsBlock(T.data)); }
async function loadForms() {
  T.formsBusy = true;
  try { const r = await post({ op: 'forms', token: LS.get('stspi-token') }, 30000); T.forms = r && r.ok ? r.list : null; T.formsErr = r && !r.ok ? (OLD_SHEET(r, '2.9') || r.error || 'Could not load the list.') : ''; }
  catch (e) { T.forms = null; toast('No signal: could not load the forms list'); }
  T.formsBusy = false; if (T.tab === 'links') drawForms();
}
// Printing: on iPhone and iPad (where a Home Screen app cannot print a page) the Sheet sends a PDF, and a second tap
// opens the share sheet, which has Print, Save to Files and WhatsApp. Elsewhere the page prints straight away.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function printForms(ids, n) {
  toast(n > 1 ? 'Preparing ' + n + ' forms...' : 'Preparing...');
  let r = null;
  try { r = await post({ op: 'forms', token: LS.get('stspi-token'), ids, pdf: IOS ? 1 : 0 }, 180000); } catch (e) { r = null; }
  if (!r || !r.ok) { toast((r && r.error) || 'No signal: could not get the forms'); return; }
  if (r.pdf) { pdfReady(r.pdf, r.name || 'STS forms.pdf'); return; }
  let area = document.getElementById('printarea');
  if (!area) { area = el('div', { id: 'printarea' }); document.body.append(area); }
  const paper = el('div', { class: 'paper' }); paper.innerHTML = r.html; area.replaceChildren(paper);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); area.replaceChildren(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 80);
}
function pdfReady(b64, name) {
  const t = document.querySelector('.toast'); if (t) t.remove();
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const file = new File([bytes], name, { type: 'application/pdf' });
  const m = document.getElementById('modal');
  const close = () => { m.hidden = true; m.replaceChildren(); };
  const share = async () => {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); close(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const url = URL.createObjectURL(file); const a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); close();
  };
  m.replaceChildren(el('div', { class: 'sheet center' }, [el('h3', { text: 'PDF ready' }), el('p', { class: 'muted', text: name + '. Tap below, then choose Print (or Save to Files, or WhatsApp).' }),
    el('div', { class: 'acts' }, [el('button', { type: 'button', class: 'btn', id: 'pdfclose', onclick: close }, 'Close'), el('button', { type: 'button', class: 'btn primary', id: 'pdfshare', onclick: share }, 'Print or share')])]));
  m.hidden = false;
}
function linksScreen(d) {
  const L = d.links || {};
  return [el('h2', { text: 'Survey links' }),
    linkCard('main', 'Main survey', 'For PGs. Counts towards ' + d.target + '.', L.main, 'main'),
    linkCard('pilot', 'Pilot', 'Marked pilot; also counts towards ' + d.target + '.', L.pilot, 'pilot'),
    formsBlock(d),
    L.main ? el('button', { type: 'button', class: 'dbgbtn formbtn', id: 'blankform', onclick: () => printForms('blank', 1) }, [icon('print'),
      el('span', {}, [el('b', { text: 'Blank forms for hard copies' }), el('small', { text: 'Consent form and proforma, empty, for trainees who fill them on paper.' })])]) : null,
    d.live ? null : el('div', { class: 'card alert', text: 'The survey is closed: the main and pilot links say so until you open it in the Sheet.' })];
}
function settingsScreen(d) {
  const row = (a, b) => el('div', { class: 'row' }, [el('div', { class: 'main' }, [el('div', { text: a })]), el('span', { class: 'sub', text: b })]);
  return [el('h2', { text: 'Workbook' }), el('div', { class: 'list' }, [
    row('Survey', d.live ? 'Open' : 'Closed'), row('Name register', d.names ? 'On' : 'Off'), row('Script version', d.version), row('Automatic updates', d.auto), row('Copy', d.test ? 'TEST copy' : 'Live')]),
  el('p', { class: 'muted small pad', text: 'Open or close the survey, export and erase are in the Sheet menu "Screen Time Survey".' }),
  el('h2', { class: 'confh', text: 'Test the survey' }),
  d.links && d.links.debug ? el('a', { class: 'dbgbtn', id: 'debug', href: d.links.debug, target: '_blank', rel: 'noopener' }, [icon('bug'),
    el('span', {}, [el('b', { text: 'Open debug survey' }), el('small', { text: 'Fill button on every screen; answers go to the DEBUG tab, never counted. ' + d.debug + ' so far.' })])]) : null,
  el('h2', { text: 'This phone' }), el('div', { class: 'list' }, [row('App build', BUILD_ID), row('Last updated', d.at)]),
  el('div', { class: 'row2' }, [
    el('button', { type: 'button', class: 'btn', id: 'upd', onclick: () => location.reload() }, 'Update app'),
    el('button', { type: 'button', class: 'btn danger', id: 'unpair', onclick: confirmOff }, 'Disconnect')])];
}
function confirmOff() {
  const m = document.getElementById('modal');
  m.replaceChildren(el('div', { class: 'sheet stop' }, [el('h3', { text: 'Disconnect this phone?' }), el('p', { text: 'The dashboard is removed from this phone. To connect again you need a new code from the Sheet.' }),
    el('div', { class: 'acts' }, [el('button', { type: 'button', class: 'btn', id: 'keep', onclick: () => { m.hidden = true; } }, 'Cancel'),
      el('button', { type: 'button', class: 'btn danger', id: 'dooff', onclick: () => { m.hidden = true; LS.del('stspi-token'); LS.del('stspi-data'); try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } T.data = null; T.tab = 'home'; draw(); } }, 'Disconnect')])]));
  m.hidden = false;
}

function go(t) { if (t === 'links') T.forms = null; if (t === 'data') T.ds = null; T.tab = t; draw(); window.scrollTo(0, 0); }
function draw() {
  const root = document.getElementById('root');
  if (!LS.get('stspi-token')) { root.replaceChildren(connectScreen()); return; }
  const d = T.data;
  const top = el('header', { class: 'top' }, [el('h1', { text: 'Screen Time Survey' }),
    el('button', { type: 'button', class: 'icon syncbtn' + (T.busy ? ' spin' : ''), id: 'sync', 'aria-label': 'Update', onclick: () => refresh() }, icon('sync'))]);
  const when = d ? (d.at.slice(0, 10) === today() ? d.at.slice(11) + ' today' : d.at.slice(8, 10) + '-' + d.at.slice(5, 7) + ' ' + d.at.slice(11)) : '';
  const st = el('div', { class: 'sync ' + (T.err ? 'off' : 'on') }, [el('span', { class: 'dot' }), el('span', { class: 'grow', text: T.busy ? 'Updating...' : T.err ? T.err : d ? 'Updated ' + when : '' })]);
  const tb = d && d.test ? el('div', { class: 'testbar', text: 'TEST copy: practice only' }) : null;
  const body = !d ? [el('div', { class: 'card empty' }, [el('p', { text: T.busy ? 'Loading the dashboard...' : (T.err || 'Tap the update button at the top.') }),
      T.busy ? null : el('button', { type: 'button', class: 'btn primary', id: 'retryload', onclick: () => refresh() }, 'Try again')])]
    : T.tab === 'data' ? dataScreen() : T.tab === 'links' ? linksScreen(d) : T.tab === 'flags' ? flagsScreen(d) : T.tab === 'settings' ? settingsScreen(d) : homeScreen(d);
  const tabs = [['home', 'Home', 'home'], ['data', 'Data', 'chart'], ['links', 'Links', 'link'], ['flags', 'Flags', 'flag'], ['settings', 'Settings', 'settings']];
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
