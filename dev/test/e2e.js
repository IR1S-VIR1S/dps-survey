'use strict';
// Survey page end to end: the built page in Chromium at phone size, talking to the real DPS_Survey.gs in the mock.
const fs = require('fs'), vm = require('vm'), path = require('path'), http = require('http'), cp = require('child_process');
const { chromium } = require('playwright');
const M = require('./mock');
const { S } = M;
const ROOT = path.join(__dirname, '..', '..');
const shots = path.join(__dirname, 'shots'); fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };

class FakeDate extends Date { constructor(...a) { if (a.length === 0) super(S.now); else super(...a); } static now() { return S.now; } }
S.now = Date.UTC(2026, 10, 4, 6, 0, 0);
const ctx = vm.createContext({ console, Date: FakeDate, SpreadsheetApp: M.SpreadsheetApp, DriveApp: M.DriveApp, Session: M.Session, PropertiesService: M.PropertiesService,
  LockService: M.LockService, ScriptApp: M.ScriptApp, UrlFetchApp: M.UrlFetchApp, Utilities: M.Utilities, MimeType: M.MimeType, ContentService: M.ContentService, CacheService: M.CacheService });
S.ctx = ctx; S.run = (c) => vm.runInContext(c, ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'script', 'DPS_Survey.gs'), 'utf8'), ctx);
const G = (e) => vm.runInContext(e, ctx);
S.user = 'dr.irfan@gmail.com';
const book = M.SpreadsheetApp.create('DPS Survey TEST'); M.SpreadsheetApp._active = book;
G('setup()');
const rows = (n) => { const v = book.getSheetByName(n).getDataRange().getValues(); return v.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(v[0].map((k, i) => [k, r[i]]))); };
let calls = 0;
const handle = (body) => { calls++; ctx.__b = body; return G('doPost({postData:{contents:__b}})').getContent(); };

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = decodeURIComponent(req.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  const p = path.join(ROOT, f);
  if (!p.startsWith(ROOT) || /\/(dev|script)\//.test(p) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(fs.readFileSync(p));
});
const DEP = 'AKfycbTEST_deployment_id_123456';
const URL0 = 'http://127.0.0.1:8766/', URL = URL0 + '?d=' + DEP;
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

(async () => {
  await new Promise((r) => server.listen(8766, '127.0.0.1', r));
  const browser = await chromium.launch();
  const errors = [];
  async function newPhone(name, opts) {
    const c = await browser.newContext(Object.assign({}, phone, opts || {}));
    c.offline_ = false;
    await c.route('https://script.google.com/**', async (route) => {
      if (c.offline_) return route.abort('internetdisconnected');
      route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: handle(route.request().postData()) });
    });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/internetdisconnected|Failed to load resource/i.test(m.text())) errors.push(name + ': ' + m.text()); });
    return { c, p };
  }
  const h1 = (p) => p.locator('main h1').first().textContent();
  const shot = (p, n, full) => p.screenshot({ path: path.join(shots, n + '.png'), fullPage: !!full });
  const pick = (p, key, v) => p.locator('#f-' + key + ' button[data-v="' + v + '"]').click();
  const next = (p) => p.locator('#next').click();
  async function consent(p, name) {
    for (const k of ['con_read', 'con_agree', 'con_withdraw', 'con_publish']) await p.locator('#f-' + k + ' .tick').click();
    if (name) await p.fill('#i-p_name', name);
    await next(p);
  }
  async function s1(p, age) {
    await p.fill('#i-age', String(age || 30));
    await pick(p, 'gender', 2); await pick(p, 'marital', 1); await pick(p, 'program', 2); await pick(p, 'specialty', 3); await pick(p, 'pgy', 2);
    await next(p);
  }
  async function scale(p, prefix, n, v) { for (let i = 1; i <= n; i++) await pick(p, prefix + i, typeof v === 'function' ? v(i) : v); await next(p); }
  async function s4no(p) { await pick(p, 'dp', 0); await next(p); }

  // ---------------------------------------------------------------- 1. no link
  {
    const { c, p } = await newPhone('nolink');
    await p.goto(URL0); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Survey link needed', 'without the link the page asks for it');
    await c.close();
  }

  // ---------------------------------------------------------------- 2. a full survey, with every check
  {
    const { c, p } = await newPhone('full');
    await p.goto(URL); await p.waitForSelector('#f-con_read');
    await p.waitForFunction(() => !document.getElementById('testbar').classList.contains('hidden'));
    ok(true, 'TEST copy bar shows for the test workbook');
    ok(await p.locator('#f-p_name').count() === 0, 'no name box while the register is off');
    ok(/does not ask your name/.test(await p.locator('.info').textContent()), 'information says no name is asked');
    await shot(p, '01-consent');
    await next(p);
    ok(await p.locator('.err').count() === 4, 'Agree and start without ticks marks all four statements');
    await consent(p);
    ok(await h1(p) === 'Section 1: About you', 'consent leads to section 1');
    await next(p);
    ok(await p.locator('.err').count() === 6, 'section 1: six answers needed (hospital optional)');
    await p.fill('#i-age', '46'); await next(p);
    ok(/Between 22 and 45/.test(await p.locator('#e-age').textContent()), 'age above 45 refused on the phone');
    await pick(p, 'specialty', 9);
    ok(await p.locator('#i-specialty_other').count() === 1, 'Other specialty opens a text box');
    await p.fill('#i-specialty_other', 'Pulmonology');
    await p.fill('#i-age', '31'); await pick(p, 'gender', 1); await pick(p, 'marital', 2); await pick(p, 'program', 1); await pick(p, 'pgy', 4);
    await p.fill('#i-hospital', 'LGH');
    await shot(p, '02-section1');
    await next(p);
    ok(await h1(p) === 'Section 2: Clinical supervision quality', 'section 2');
    ok(await p.locator('.item').count() === 14 && await p.locator('#f-cl1 .pt').count() === 5, '14 items, five points each, no "Don\'t know"');
    ok((await p.locator('#f-cl1 .pt').allTextContents()).join('|') === '5Very often|4Often|3Sometimes|2Rarely|1Never', 'scale in the printed order 5 to 1');
    for (let i = 1; i <= 13; i++) await pick(p, 'cl' + i, 4);
    await next(p);
    ok(await p.locator('.err').count() === 1 && await p.evaluate(() => { const r = document.getElementById('f-cl14').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'a missed item is marked and scrolled into view');
    await pick(p, 'cl14', 5);
    ok(/14 of 14 answered/.test(await p.locator('main').textContent()), 'count of answered items');
    await shot(p, '03-section2');
    await next(p);
    await scale(p, 'js', 7, (i) => (i % 2 ? 3 : 4));
    ok(await h1(p) === 'Section 4: Dual practice / moonlighting / double job', 'section 4');
    ok(await p.locator('#f-dp_hours').count() === 0, 'dual practice details hidden until Yes');
    await pick(p, 'dp', 1);
    ok(await p.locator('#f-dp_hours').count() === 1 && await p.locator('#f-dp_income').count() === 1 && await p.locator('#f-dp_eff').count() === 1, 'Yes opens hours, reason, income and effects');
    const eff = (k) => p.locator('#f-dp_eff button[data-k="' + k + '"]');
    await eff('dp_eff_fatigue').click(); await eff('dp_eff_hinder').click(); await eff('dp_eff_none').click();
    ok(await eff('dp_eff_none').getAttribute('aria-checked') === 'true' && await eff('dp_eff_fatigue').getAttribute('aria-checked') === 'false' && await eff('dp_eff_hinder').getAttribute('aria-checked') === 'false', '"No impact" clears the other effects');
    await eff('dp_eff_focus').click();
    ok(await eff('dp_eff_none').getAttribute('aria-checked') === 'false' && await eff('dp_eff_focus').getAttribute('aria-checked') === 'true', 'another effect clears "No impact"');
    await eff('dp_eff_other').click();
    ok(await p.locator('#i-dp_eff_other_txt').count() === 1, 'Other effect opens a text box');
    await p.fill('#i-dp_eff_other_txt', 'Less sleep');
    await p.fill('#i-dp_hours', '22'); await pick(p, 'dp_reason', 2); await p.fill('#i-dp_income', '75,000');
    ok(await p.locator('#i-dp_income').getAttribute('inputmode') === 'numeric', 'number keypad for income');
    await shot(p, '04-section4', true);
    await next(p);
    ok(await h1(p) === 'Check and send' && await p.locator('.rev.bad').count() === 0, 'review: every section complete');
    await shot(p, '05-review');
    S.now += 9 * 60 * 1000;
    await p.locator('#next').click();
    await p.waitForFunction(() => document.querySelector('main h1') && document.querySelector('main h1').textContent === 'Thank you');
    ok(true, 'sent: thank you screen');
    await shot(p, '06-thanks');
    const r = rows('RESPONSES').pop();
    ok(r.response_id === 'DPS-0001' && r.age === 31 && r.gender === 1 && r.specialty === 9 && r.specialty_other === 'Pulmonology' && r.hospital === 'LGH' && r.pgy === 4, 'section 1 saved exactly');
    ok(r.cl_total === 4 * 13 + 5 && r.cl_cat === 1 && r.js_total === 3 * 4 + 4 * 3 && r.js_cat === 1, 'totals and categories worked out');
    ok(r.dp === 1 && r.dp_hours === 22 && r.dp_hours_band === 3 && r.dp_income === 75000 && r.dp_income_band === 3 && r.dp_reason === 2, 'dual practice saved, income typed with a comma');
    ok(r.dp_eff_focus === 1 && r.dp_eff_none === 0 && r.dp_eff_fatigue === 0 && r.dp_eff_other === 1 && r.dp_eff_other_txt === 'Less sleep', 'effects saved as ticks');
    ok(r.duration_sec >= 0 && r.build && r.build.length === 12, 'duration and build recorded');
    ok(await p.evaluate(() => Object.keys(localStorage).filter((k) => /draft|out/.test(k)).length) === 0, 'nothing left on the phone after sending but the answered mark');
    await p.reload(); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Already answered', 'the same phone sees "already answered"');
    await c.close();
  }

  // ---------------------------------------------------------------- 3. no signal: kept on the phone, sent later
  {
    const { c, p } = await newPhone('offline');
    await p.goto(URL); await p.waitForSelector('#f-con_read');
    await consent(p); await s1(p, 27);
    await p.reload(); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Section 2: Clinical supervision quality' && await p.locator('#f-cl1').count() === 1, 'a reloaded page resumes where it was');
    await p.locator('#back').click();
    ok(await p.inputValue('#i-age') === '27', 'answers kept after a reload');
    await next(p);
    await scale(p, 'cl', 14, 2); await scale(p, 'js', 7, 2); await s4no(p);
    c.offline_ = true; await c.setOffline(true);
    const before = rows('RESPONSES').length;
    await p.locator('#next').click();
    await p.waitForFunction(() => document.querySelector('main h1') && document.querySelector('main h1').textContent === 'Saved on this phone');
    ok(rows('RESPONSES').length === before, 'no signal: nothing reached the workbook');
    await shot(p, '07-queued');
    await p.reload().catch(() => {});
    c.offline_ = false; await c.setOffline(false);
    await p.goto(URL); await p.waitForFunction(() => document.querySelector('main h1') && document.querySelector('main h1').textContent === 'Thank you', null, { timeout: 15000 });
    ok(rows('RESPONSES').length === before + 1, 'opening the page again sends the saved answers');
    const r = rows('RESPONSES').pop();
    ok(r.dp === 0 && r.dp_hours === '' && r.cl_total === 28 && r.flag_straight === 1, 'saved answers arrive intact (straight-line flag set)');
    await c.close();
  }

  // ---------------------------------------------------------------- 4. no signal, then the Try again button
  {
    const { c, p } = await newPhone('retry');
    await p.goto(URL); await p.waitForSelector('#f-con_read');
    await consent(p); await s1(p); await scale(p, 'cl', 14, 3); await scale(p, 'js', 7, 4); await s4no(p);
    c.offline_ = true;
    await p.locator('#next').click();
    await p.waitForSelector('#retry');
    const n0 = rows('RESPONSES').length;
    c.offline_ = false;
    await p.locator('#retry').click();
    await p.waitForFunction(() => document.querySelector('main h1').textContent === 'Thank you');
    ok(rows('RESPONSES').length === n0 + 1, 'Try again now sends it once');
    await c.close();
  }

  // ---------------------------------------------------------------- 5. name register switched on while a PG is answering
  {
    const { c, p } = await newPhone('names');
    await p.goto(URL); await p.waitForSelector('#f-con_read');
    await consent(p); await s1(p); await scale(p, 'cl', 14, 3); await scale(p, 'js', 7, 3); await s4no(p);
    S.props.NAMES = 'on';
    await p.locator('#next').click();
    await p.waitForSelector('#i-p_name');
    ok(await h1(p) === 'Information and consent' && /check the marked answers/.test(await p.locator('.warnbox').textContent()), 'the workbook asks for the name: page returns to consent with a message');
    ok(/separate, locked register/.test(await p.locator('.info').textContent()), 'information now explains the register');
    await shot(p, '08-name');
    await p.fill('#i-p_name', 'Hira Saleem'); await next(p);
    for (let i = 0; i < 4; i++) await next(p);
    await p.locator('#next').click();
    await p.waitForFunction(() => document.querySelector('main h1').textContent === 'Thank you');
    const reg = rows('REGISTER').pop();
    ok(reg.p_name === 'Hira Saleem' && !JSON.stringify(rows('RESPONSES')).includes('Hira'), 'name in the register only');
    await c.close();
  }
  {
    const { c, p } = await newPhone('names2');
    await p.goto(URL); await p.waitForSelector('#i-p_name');
    await consent(p);
    ok(/fill this in/.test(await p.locator('#e-p_name').textContent()), 'with the register on, consent needs the name');
    await p.fill('#i-p_name', '7'); await next(p);
    ok(/letters/.test(await p.locator('#e-p_name').textContent()), 'a name must be letters');
    S.props.NAMES = 'off';
    await c.close();
  }

  // ---------------------------------------------------------------- 6. survey closed
  {
    S.props.LIVE = 'off';
    const { c, p } = await newPhone('closed');
    await p.goto(URL); await p.waitForFunction(() => document.querySelector('main h1').textContent === 'The survey is closed');
    ok(true, 'closed survey says so');
    S.props.LIVE = 'on';
    await c.close();
  }

  // ---------------------------------------------------------------- 7. poster, dark mode, contrast
  {
    const { c, p } = await newPhone('poster', { viewport: { width: 800, height: 1100 }, isMobile: false, hasTouch: false });
    await p.goto(URL + '&poster=1'); await p.waitForSelector('img.qr');
    await p.waitForFunction(() => document.querySelector('img.qr').complete);
    await shot(p, '09-poster');
    const dec = cp.spawnSync('python3', ['-c', 'import cv2,sys;im=cv2.imread(sys.argv[1]);print(cv2.QRCodeDetector().detectAndDecode(im)[0])', path.join(shots, '09-poster.png')], { encoding: 'utf8' });
    ok(dec.stdout.trim() === URL, 'poster QR scans to the survey link (' + dec.stdout.trim() + ')');
    await c.close();
  }
  {
    const { c, p } = await newPhone('dark', { colorScheme: 'dark' });
    await p.goto(URL); await p.waitForSelector('#f-con_read');
    await consent(p); await p.fill('#i-age', '30'); await pick(p, 'gender', 1);
    await shot(p, '10-dark');
    const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(bg === 'rgb(16, 22, 22)', 'night mode follows the phone');
    await c.close();
  }
  // every text and background pair in both modes, WCAG ratio at least 4.5
  {
    const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
    const block = (re) => Object.fromEntries([...re.exec(css)[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const light = block(/:root \{([^}]*)\}/), dark = Object.assign({}, light, block(/prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/));
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const pairs = [['ink', 'bg'], ['ink', 'card'], ['muted', 'card'], ['muted', 'bg'], ['teal-ink', 'teal'], ['on-ink', 'on'], ['bad', 'card'], ['bad', 'bad-soft'], ['warn-ink', 'warn-soft'], ['ink', 'good-soft'], ['test-ink', 'test']];
    [['light', light], ['dark', dark]].forEach(([n, v]) => pairs.forEach(([f, b]) => { const r = ratio(v[f], v[b]); ok(r >= 4.5, n + ' contrast ' + f + ' on ' + b + ' = ' + r.toFixed(2)); }));
  }

  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log('\nphone tests: ' + pass + '/' + (pass + fail) + (fail ? '  FAILED' : '  all passed'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
