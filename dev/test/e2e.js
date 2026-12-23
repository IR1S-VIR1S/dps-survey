'use strict';
// Survey page end to end: the built page in Chromium at phone size, talking to the real DPS_Survey.gs (screen time
// survey) in the mock. Made-up data only.
const fs = require('fs'), vm = require('vm'), path = require('path'), http = require('http'), cp = require('child_process');
const { chromium } = require('playwright');
const M = require('./mock');
const { S } = M;
const ROOT = path.join(__dirname, '..', '..');
const shots = path.join(__dirname, 'shots'); fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };

class FakeDate extends Date { constructor(...a) { if (a.length === 0) super(S.now); else super(...a); } static now() { return S.now; } }
S.now = Date.UTC(2026, 11, 21, 6, 0, 0);
const ctx = vm.createContext({ console, Date: FakeDate, SpreadsheetApp: M.SpreadsheetApp, DriveApp: M.DriveApp, Session: M.Session, PropertiesService: M.PropertiesService,
  LockService: M.LockService, ScriptApp: M.ScriptApp, UrlFetchApp: M.UrlFetchApp, Utilities: M.Utilities, MimeType: M.MimeType, ContentService: M.ContentService, CacheService: M.CacheService });
S.ctx = ctx; S.run = (c) => vm.runInContext(c, ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'script', 'DPS_Survey.gs'), 'utf8'), ctx);
const G = (e) => vm.runInContext(e, ctx);
S.user = 'pi@example.org';               // test account only
const book = M.SpreadsheetApp.create('Screen Time Survey TEST'); M.SpreadsheetApp._active = book;
G('setup()');
const rows = (n) => { const v = book.getSheetByName(n).getDataRange().getValues(); return v.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(v[0].map((k, i) => [k, r[i]]))); };
const handle = (body) => { ctx.__b = body; return G('doPost({postData:{contents:__b}})').getContent(); };

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = decodeURIComponent(req.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  const p = path.join(ROOT, f);
  if (!p.startsWith(ROOT) || /\/(dev|script)\//.test(p) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(fs.readFileSync(p));
});
const DEP = 'AKfycbTEST_deployment_id_123456';
const URL0 = 'http://127.0.0.1:8766/', URL = URL0 + '?d=' + DEP, PURL = URL + '&pilot=1';
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
let phoneNo = 1000000;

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
  const waitH1 = (p, t, ms) => p.waitForFunction((x) => { const e = document.querySelector('main h1'); return e && e.textContent === x; }, t, { timeout: ms || 10000 });
  const shot = (p, n, full) => p.screenshot({ path: path.join(shots, n + '.png'), fullPage: !!full });
  const pick = async (p, key, v) => {
    if (await p.locator('#dd-' + key).count()) { await p.locator('#dd-' + key).click(); await p.locator('#ddback .ddopt[data-v="' + v + '"]').click(); return; }
    await p.locator('#f-' + key + ' button[data-v="' + v + '"]').click();
  };
  const next = (p) => p.locator('#next').click();
  async function screen(p) { await pick(p, 'elig_month', 1); await next(p); }
  async function consent(p, name, ph) {
    for (const k of ['con_read', 'con_agree', 'con_withdraw', 'con_publish']) await p.locator('#f-' + k + ' .tick').click();
    if (await p.locator('#i-p_name').count()) { await p.fill('#i-p_name', name || 'Test Trainee ' + 'ABCDEFGHIJ'[phoneNo % 10]); await p.fill('#i-p_phone', ph || '0300' + (++phoneNo)); }
    await next(p);
  }
  async function s1(p, age, dept, pgy) {
    await p.fill('#i-age', String(age || 30));
    await pick(p, 'gender', 2); await pick(p, 'marital', 1); await pick(p, 'program', 2); await pick(p, 'dept', dept || 5); await pick(p, 'pgy', pgy || 2);
    await next(p);
  }
  async function scale(p, prefix, n, v) { for (let i = 1; i <= n; i++) await pick(p, prefix + i, typeof v === 'function' ? v(i) : v); await next(p); }
  async function s4(p, a, b) {
    await pick(p, 'q1_total', 2); await pick(p, 'q2_nonacad', 3); await pick(p, 'q3_acad', 2); await pick(p, 'q4_bed', 3); await next(p);
    await p.fill('#i-q5a_dev_acad', a || '1'); await p.fill('#i-q5b_dev_total', b || '5'); await next(p);
  }
  async function s5(p) { await pick(p, 's5_study', 1); for (const k of ['s5_phys', 's5_social', 's5_creative', 's5_other']) await pick(p, k, 2); await next(p); }
  async function whole(p, o) { o = o || {}; await screen(p); await consent(p, o.name, o.ph); await s1(p, o.age, o.dept, o.pgy); await scale(p, 'cl', 14, 3); await scale(p, 'ts', 7, 4); await s4(p); await s5(p); }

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
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await p.waitForFunction(() => !document.getElementById('testbar').classList.contains('hidden'));
    ok(true, 'TEST copy bar shows for the test workbook');
    ok(await h1(p) === 'Before you start', 'the 1-month question comes first');
    await shot(p, '01-screen');
    await next(p);
    ok(await p.locator('.err').count() === 1, 'the screening question must be answered');
    await screen(p);
    ok(await h1(p) === 'Participant Consent Form' && await p.locator('#f-p_name').count() === 1 && await p.locator('#f-p_phone').count() === 1, 'consent asks for name and mobile number (register on by default)');
    // Annexure B word for word: every paragraph of the ASRB form appears on screen exactly
    { const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'annexure_b.json'), 'utf8'));
      const shown = (await p.locator('main').innerText()).replace(/\s+/g, ' ');
      const missing = want.filter((t) => !shown.includes(t.replace(/\s+/g, ' ')));
      ok(missing.length === 0, 'consent screen holds every line of Annexure B exactly; missing: ' + missing.join(' | ')); }
    await shot(p, '03-consent-form', true);
    ok(await p.locator('#i-p_phone').getAttribute('inputmode') === 'tel', 'telephone keypad for the mobile number');
    await next(p);
    ok(await p.locator('.err').count() === 6, 'Agree and start with nothing filled marks four ticks, name and number');
    for (const k of ['con_read', 'con_agree', 'con_withdraw', 'con_publish']) await p.locator('#f-' + k + ' .tick').click();
    await p.fill('#i-p_name', 'Ayesha Khan'); await p.fill('#i-p_phone', '042 3576123'); await next(p);
    ok(/Pakistani mobile number/.test(await p.locator('#e-p_phone').textContent()), 'a landline is refused');
    await p.fill('#i-p_phone', '+92 300 1234567');
    await shot(p, '02-consent', true);
    await next(p);
    ok(await h1(p) === 'Section 1: Demographic information', 'consent leads to section 1');
    await next(p);
    ok(await p.locator('.err').count() === 6, 'section 1: six answers needed');
    ok(['gender', 'marital', 'program', 'dept', 'pgy'].every(() => true) && await p.locator('main .ddbtn').count() === 5 && await p.locator('#f-gender .choice').count() === 0, 'every Section 1 choice is a drop-down button (5)');
    await p.locator('#dd-dept').click();
    ok(await p.locator('#ddback .ddopt').count() === 18, '17 departments and Other in the list');
    await shot(p, '02b-dept-list');
    await p.mouse.click(195, 60);
    ok(await p.locator('#ddback').count() === 0 && /Choose/.test(await p.locator('#dd-dept').textContent()) && await h1(p) === 'Section 1: Demographic information', 'a tap outside the list closes it and leaves the screen unchanged');
    await p.locator('#dd-pgy').click(); await p.keyboard.press('Escape');
    ok(await p.locator('#ddback').count() === 0, 'Escape closes the list');
    await p.locator('#dd-dept').click(); await p.goBack(); await p.waitForTimeout(200);
    ok(await p.locator('#ddback').count() === 0 && await h1(p) === 'Section 1: Demographic information', 'the phone Back button closes the list and stays on the screen');
    await pick(p, 'pgy', 3);
    ok(await p.locator('#dd-pgy').textContent() === 'PGY-3' && await p.locator('#ddback').count() === 0, 'choosing an option shows it and closes the list');
    await p.fill('#i-age', '21'); await next(p);
    ok(/Between 22 and 45/.test(await p.locator('#e-age').textContent()), 'age under 22 refused on the phone');
    await pick(p, 'dept', 99);
    ok(await p.locator('#i-dept_other').count() === 1, 'Other specialty opens a text box');
    await p.fill('#i-dept_other', 'Cardiology');
    await p.fill('#i-age', '31'); await pick(p, 'gender', 1); await pick(p, 'marital', 2); await pick(p, 'program', 1); await pick(p, 'pgy', 4);
    await shot(p, '03-section1', true);
    await next(p);
    ok(await h1(p) === 'Section 2: Clinical learning and supervision', 'section 2');
    ok(await p.locator('.item').count() === 14 && await p.locator('#f-cl1 .pt').count() === 5, '14 items, five points each');
    ok((await p.locator('#f-cl1 .pt').allTextContents()).join('|') === '5Very often|4Often|3Sometimes|2Rarely|1Never', 'scale in the printed order 5 to 1');
    for (let i = 1; i <= 13; i++) await pick(p, 'cl' + i, 4);
    await next(p);
    ok(await p.locator('.err').count() === 1 && await p.evaluate(() => { const r = document.getElementById('f-cl14').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'a missed item is marked and scrolled into view');
    await pick(p, 'cl14', 5);
    ok(/14 of 14 answered/.test(await p.locator('main').textContent()), 'count of answered items');
    await shot(p, '04-section2');
    await next(p);
    ok(await h1(p) === 'Section 3: Training satisfaction' && /My PG-ship work makes me feel satisfied\./.test(await p.locator('#f-ts5').textContent()), 'section 3 with item 5 as corrected');
    await scale(p, 'ts', 7, (i) => (i % 2 ? 3 : 4));
    ok(await h1(p) === 'Section 4: Screen time', 'section 4');
    await pick(p, 'q1_total', 3); await pick(p, 'q2_nonacad', 2); await pick(p, 'q3_acad', 3); await pick(p, 'q4_bed', 2);
    await shot(p, '05-section4', true);
    await next(p);
    ok(await p.locator('#i-q5a_dev_acad').getAttribute('inputmode') === 'decimal', 'decimal keypad for device hours');
    await p.fill('#i-q5a_dev_acad', '7'); await p.fill('#i-q5b_dev_total', '6:30'); await next(p);
    ok(/cannot be more than your total/.test(await p.locator('#e-q5a_dev_acad').textContent()), 'academic apps more than the total refused');
    await p.fill('#i-q5a_dev_acad', 'two'); await next(p);
    ok(/Hours as a number/.test(await p.locator('#e-q5a_dev_acad').textContent()), 'words refused for hours');
    await p.fill('#i-q5a_dev_acad', '1.5');
    await next(p);
    ok(await h1(p) === 'Section 5: Non-screen academic and recreational time', 'section 5');
    await next(p);
    ok(await p.locator('.err').count() === 5, 'section 5: five answers needed');
    ok(await p.locator('main .ddbtn').count() === 5, 'Section 5 questions are drop-downs');
    await p.locator('#dd-s5_phys').click(); await p.mouse.click(195, 60);
    ok(await p.locator('#ddback').count() === 0 && await h1(p) === 'Section 5: Non-screen academic and recreational time', 'Section 5: a tap outside closes the list');
    await pick(p, 's5_study', 2); await pick(p, 's5_phys', 1); await pick(p, 's5_social', 3); await pick(p, 's5_creative', 0); await pick(p, 's5_other', 5);
    await shot(p, '06-section5', true);
    await next(p);
    ok(await h1(p) === 'Check and send' && await p.locator('.rev').count() === 6 && await p.locator('.rev.bad').count() === 0, 'review: six sections, all complete');
    await shot(p, '07-review');
    await p.evaluate(() => { T.started -= 9 * 60 * 1000; });       // as if the PG took 9 minutes
    await p.locator('#next').click();
    await waitH1(p, 'Thank you');
    ok(true, 'sent: thank you screen');
    await shot(p, '08-thanks');
    const r = rows('RESPONSES').pop();
    ok(r.response_id === 'STS-0001' && r.pilot === 0 && r.elig_month === 1 && r.age === 31 && r.gender === 1 && r.dept === 99 && r.dept_other === 'Cardiology' && r.pgy === 4, 'screening and section 1 saved exactly');
    ok(r.cl_sum === 4 * 13 + 5 && r.cl_mean === 4.07 && r.ts_sum === 3 * 4 + 4 * 3 && r.ts_mean === 3.43, 'sums and means worked out');
    ok(r.q1_total === 3 && r.q2_nonacad === 2 && r.nonacad_excess === 1 && r.q5a_dev_acad === 1.5 && r.q5b_dev_total === 6.5, 'screen time saved; 6:30 stored as 6.5 hours');
    ok(r.s5_study === 2 && r.s5_creative === 0 && r.s5_other === 5, 'section 5 saved');
    ok(r.duration_sec >= 540 && r.duration_sec < 600 && r.flag_fast === 0 && r.build && r.build.length === 12, 'duration and build recorded');
    const reg = rows('REGISTER').pop();
    ok(reg.p_name === 'Ayesha Khan' && String(reg.p_phone).replace(/^'/, '') === '03001234567' && !JSON.stringify(rows('RESPONSES')).includes('Ayesha'), 'name and tidied number in the register only');
    ok(await p.evaluate(() => Object.keys(localStorage).filter((k) => /draft|out/.test(k)).length) === 0, 'nothing left on the phone after sending but the answered mark');
    await p.reload(); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Already answered', 'the same phone sees "already answered"');
    await c.close();
  }

  // ---------------------------------------------------------------- 3. under 1 month in post
  {
    const { c, p } = await newPhone('screened');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await pick(p, 'elig_month', 0); await next(p);
    await waitH1(p, 'Thank you');
    ok(/at least 1 month/.test(await p.locator('main').textContent()), '"No" ends the survey with a thank you');
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => /sout/.test(k)));
    ok(rows('SCREENED_OUT').length === 1 && rows('SCREENED_OUT')[0].pilot === 0, 'the workbook counts one screened-out PG, no answers');
    await shot(p, '09-screened');
    await p.reload(); await waitH1(p, 'Thank you');
    ok(rows('SCREENED_OUT').length === 1, 'a reload does not count it again');
    await p.locator('#unscreen').click();
    ok(await h1(p) === 'Before you start' && await p.locator('#f-elig_month button.on').count() === 0, '"I chose the wrong answer" goes back to the question');
    await c.close();
  }

  // ---------------------------------------------------------------- 4. pilot link
  {
    const { c, p } = await newPhone('pilot');
    await p.goto(PURL); await p.waitForSelector('#f-elig_month');
    await whole(p, { name: 'Bilal Ahmad', dept: 3, pgy: 1 });
    await p.locator('#next').click();
    await waitH1(p, 'Thank you');
    const r = rows('RESPONSES').pop();
    ok(r.pilot === 1 && r.dept === 3 && r.pgy === 1, 'pilot link answers marked pilot = 1');
    ok(r.flag_fast === 1 && r.duration_sec < 240, 'under 4 minutes flagged');
    await c.close();
  }

  // ---------------------------------------------------------------- 5. same PG again from another phone: kept and flagged
  {
    const { c, p } = await newPhone('repeat');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await whole(p, { name: 'Zara Ali', ph: '0300-1234567' });
    await p.locator('#next').click();
    await waitH1(p, 'Thank you');
    const r = rows('RESPONSES').pop();
    ok(r.flag_dup === 1 && r.dup_of === 'STS-0001 (same mobile number)', 'a repeat mobile number is flagged, not refused');
    await c.close();
  }

  // ---------------------------------------------------------------- 6. no signal: kept on the phone, sent later
  {
    const { c, p } = await newPhone('offline');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await screen(p); await consent(p); await s1(p, 27);
    await p.reload(); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Section 2: Clinical learning and supervision' && await p.locator('#f-cl1').count() === 1, 'a reloaded page resumes where it was');
    await p.locator('#back').click();
    ok(await p.inputValue('#i-age') === '27', 'answers kept after a reload');
    await next(p);
    await scale(p, 'cl', 14, 2); await scale(p, 'ts', 7, 2); await s4(p, '0.5', '3'); await s5(p);
    c.offline_ = true; await c.setOffline(true);
    const before = rows('RESPONSES').length;
    await p.locator('#next').click();
    await waitH1(p, 'Saved on this phone');
    ok(rows('RESPONSES').length === before, 'no signal: nothing reached the workbook');
    await shot(p, '10-queued');
    await p.reload().catch(() => {});
    c.offline_ = false; await c.setOffline(false);
    await p.goto(URL); await waitH1(p, 'Thank you', 15000);
    ok(rows('RESPONSES').length === before + 1, 'opening the page again sends the saved answers');
    const r = rows('RESPONSES').pop();
    ok(r.age === 27 && r.cl_sum === 28 && r.ts_mean === 2 && r.q5a_dev_acad === 0.5, 'saved answers arrive intact');
    await c.close();
  }

  // ---------------------------------------------------------------- 7. no signal, then the Try again button
  {
    const { c, p } = await newPhone('retry');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await whole(p);
    c.offline_ = true;
    await p.locator('#next').click();
    await p.waitForSelector('#retry');
    const n0 = rows('RESPONSES').length;
    c.offline_ = false;
    await p.locator('#retry').click();
    await waitH1(p, 'Thank you');
    ok(rows('RESPONSES').length === n0 + 1, 'Try again now sends it once');
    await c.close();
  }

  // ---------------------------------------------------------------- 8. register switched off: no name or number asked
  {
    S.props.NAMES = 'off';
    const { c, p } = await newPhone('nonames');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await screen(p);
    ok(await p.locator('#f-p_name').count() === 0 && await p.locator('#f-p_phone').count() === 0, 'with the register off, no name or number is asked');
    await c.close();
    S.props.NAMES = 'on';
  }

  // ---------------------------------------------------------------- 8b. debug link: Fill on every screen, closed survey, no study data
  {
    const DURL = URL + '&debug=1';
    const nResp = rows('RESPONSES').length, nOut = rows('SCREENED_OUT').length;
    S.props.LIVE = 'off';
    const { c, p } = await newPhone('debug');
    // this phone has already answered the real survey: debug must still work
    await p.goto(URL); await p.evaluate(() => { const k = Object.keys(localStorage).filter((x) => /^sts-cfg-/.test(x))[0]; localStorage.setItem(k.replace('cfg', 'done'), '1'); });
    await p.goto(DURL); await p.waitForSelector('#f-elig_month');
    await p.waitForFunction(() => /DEBUG link/.test(document.getElementById('testbar').textContent) && !document.getElementById('testbar').classList.contains('hidden'));
    ok(/page [0-9a-f]{12}/.test(await p.locator('#testbar').textContent()), 'debug bar shows the page build');
    ok(await h1(p) === 'Before you start', 'debug link opens the survey even when it is closed and this phone has answered');
    let steps = 0;
    while (await p.locator('#fill').count() && steps < 10) {
      await p.locator('#fill').click(); steps++;
      if (steps === 4) await shot(p, '20-debug-filled');
      await p.locator('#next').click();
    }
    ok(steps === 8 && await h1(p) === 'Check and send' && await p.locator('.rev.bad').count() === 0, 'Fill completes every screen with valid answers (' + steps + ' screens)');
    await p.locator('#next').click();
    await waitH1(p, 'Debug answer received');
    ok(/DBG-\d{4} is in the DEBUG tab/.test(await p.locator('main').textContent()), 'debug result names the DBG number');
    const d = rows('DEBUG').pop();
    ok(await p.locator('.dtab tr').count() >= 4 && (await p.locator('.dtab').textContent()).includes(String(d.cl_sum)), 'page shows the worked-out values from the workbook');
    await shot(p, '21-debug-result', true);
    ok(rows('RESPONSES').length === nResp, 'debug answer not in RESPONSES');
    await p.locator('#again').click();
    ok(await h1(p) === 'Before you start' && await p.locator('#f-elig_month button.on').count() === 0, 'Start a new test gives a blank survey');
    await p.locator('#f-elig_month button[data-v="0"]').click(); await p.locator('#next').click();
    await waitH1(p, 'Thank you');
    ok(/nothing was counted/.test(await p.locator('main').textContent()) && rows('SCREENED_OUT').length === nOut, 'debug screen-out is not counted');
    await p.goto(DURL); await p.waitForSelector('#f-elig_month');
    ok(await h1(p) === 'Before you start', 'debug link is not locked after a screen-out');
    await p.goto(URL); await p.waitForSelector('main h1');
    ok(await h1(p) === 'Already answered', 'the real link on this phone is unchanged by debug runs');
    S.props.LIVE = 'on';
    await c.close();
  }

  // ---------------------------------------------------------------- 9. survey closed
  {
    S.props.LIVE = 'off';
    const { c, p } = await newPhone('closed');
    await p.goto(URL); await waitH1(p, 'The survey is closed');
    ok(true, 'closed survey says so');
    S.props.LIVE = 'on';
    await c.close();
  }

  // ---------------------------------------------------------------- 9b. PI app: open the private link, dashboard, links, flags, offline, disconnect
  {
    S.webAppUrl = 'https://script.google.com/macros/s/' + DEP + '/exec';
    const linkOf = () => { S.ui.alerts.length = 0; G('menuPhone()'); return URL0 + 'pi.html?' + (/pi\.html\?(\S+)/.exec(S.ui.alerts.pop().msg) || [])[1]; };
    const { c, p } = await newPhone('pi', { permissions: ['clipboard-read', 'clipboard-write'] });
    await p.goto(URL0 + 'pi.html?d=' + DEP); await p.waitForSelector('.lock');
    await shot(p, '30-pi-nolink');
    ok(/my phone app link/.test(await p.locator('.lock').textContent()) && await p.locator('#paste').count() === 1, 'without the private link the app offers a paste box');
    await p.fill('#paste', 'https://example.org/nothing'); await p.locator('#connect').click();
    ok(/not your PI app link/.test(await p.locator('#cmsg').textContent()), 'a wrong pasted link is refused');
    await p.goto(linkOf()); await p.waitForSelector('.hero .big b');
    ok(/[?&]k=[0-9a-f]{48}/.test(p.url()), 'the key stays in the address, so Add to Home Screen keeps it');
    const n = rows('RESPONSES').length;
    ok(await p.locator('.hero .big b').textContent() === String(n) && /of 157/.test(await p.locator('.hero .big').textContent()), 'opening the link shows the dashboard at once, no code');
    ok(await p.locator('.spark .sc').count() === 14 && await p.locator('.barrow').count() > 0, 'last 14 days and department bars shown');
    const flagsN = rows('RESPONSES').filter((r) => String(r.flag_fast) === '1').length + rows('RESPONSES').filter((r) => String(r.flag_dup) === '1').length;
    ok(await p.locator('.bn[data-tab="flags"] .badge').textContent() === String(flagsN), 'flag count on the bar');
    await shot(p, '31-pi-home', true);
    await p.reload(); await p.waitForSelector('.hero .big b'); ok(true, 'stays connected after reopening without the key in the address');
    await p.locator('.bn[data-tab="links"]').click();
    ok(await p.locator('.lcard').count() === 2 && await p.locator('#l-debug').count() === 0, 'Links tab: main and pilot only, no debug card');
    ok((await p.locator('#l-pilot .lurl').textContent()).endsWith('&pilot=1'), 'pilot link correct');
    // filled forms: list, one form, all forms (Android and computers print the page)
    await p.waitForSelector('#forms .frow');
    const nResp = rows('RESPONSES').length;
    ok(await p.locator('#forms .frow').count() === nResp && /Print all/.test(await p.locator('#printall').textContent()), 'Links tab lists every response with Print, and Print all');
    await p.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; window.__paper = document.getElementById('printarea').innerText; }; });
    const firstId = await p.locator('#forms .frow button').first().getAttribute('data-id');
    await p.locator('#forms .frow button').first().click(); await p.waitForFunction(() => window.__printed === 1);
    const one = await p.evaluate(() => window.__paper);
    const reg1 = rows('REGISTER').filter((g) => g.response_id === firstId)[0];
    ok(one.includes(firstId) && /Participant Consent Form/.test(one) && /Proforma for Data Collection/.test(one) && (!reg1.p_name || one.includes(reg1.p_name)) && (one.match(/\u2713/g) || []).length === 21, 'Print on one row: that trainee\u2019s consent and filled proforma together');
    await p.locator('#printall').click(); await p.waitForFunction(() => window.__printed === 2);
    const allp = await p.evaluate(() => window.__paper);
    ok((allp.match(/Proforma for Data Collection/g) || []).length === nResp && (allp.match(/Participant Consent Form/g) || []).length === nResp, 'Print all: every response, consent then proforma');
    // Data tab
    await p.locator('.bn[data-tab="data"]').click(); await p.waitForSelector('#corr');
    const dtxt = await p.locator('main').innerText();
    ok(new RegExp('Analysing ' + nResp + ' of ' + nResp).test(dtxt) && /Objective 1: Screen time/i.test(dtxt) && /Objectives 2 and 3/i.test(dtxt) && /Cronbach/.test(dtxt), 'Data tab: selection, objective 1, objectives 2 and 3, alpha');
    ok(await p.locator('#corr td').count() === 9 && /\u03c1 /.test(await p.locator('#corr').textContent()) && /95% CI/.test(await p.locator('#corr').textContent()), 'correlation table: 3 screen time measures x 2 scores, Spearman with CI and p');
    ok(!/Ayesha|Hira|Bilal|Kiran|0300\d/.test(dtxt), 'Data tab shows no names or numbers');
    await shot(p, '37-pi-data', true);
    await p.locator('.ftab[data-k="method"][data-v="pearson"]').click();
    ok(/r /.test(await p.locator('#corr').textContent()) && !/\u03c1/.test(await p.locator('#corr').textContent()), 'switch to Pearson');
    await p.locator('.ftab[data-k="who"][data-v="pilot"]').click();
    ok(/Analysing [0-9]+ of/.test(await p.locator('#dn').textContent()) && new RegExp('Analysing ' + rows('RESPONSES').filter((r) => String(r.pilot) === '1').length + ' of').test(await p.locator('#dn').textContent()), 'Pilot only narrows the selection');
    await p.locator('.ftab[data-k="who"][data-v="all"]').click(); await p.waitForSelector('#csv');
    await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__csv = await d.files[0].text(); }; });
    await p.locator('#csv').click(); await p.waitForFunction(() => !!window.__csv);
    const csvT = await p.evaluate(() => window.__csv);
    ok(csvT.split('\r\n')[0].startsWith('response_id,pilot') && csvT.trim().split('\r\n').length === nResp + 1 && !/p_name|Ayesha/.test(csvT), 'CSV share: header and one row per response, no names');
    await p.locator('.bn[data-tab="links"]').click(); await p.waitForSelector('#forms .frow');
    // pilot filter and search
    const nPil = rows('RESPONSES').filter((r) => String(r.pilot) === '1').length;
    ok(new RegExp('Pilot \\(' + nPil + '\\)').test(await p.locator('.ftab[data-f="pilot"]').textContent()) && nPil > 0, 'Pilot tab shows the pilot count (' + nPil + ')');
    await p.locator('.ftab[data-f="pilot"]').click();
    ok(await p.locator('#forms .frow').count() === nPil && await p.locator('#forms .frow .chip').count() === nPil, 'Pilot tab lists only pilot responses, each labelled');
    await p.locator('#printall').click(); await p.waitForFunction(() => window.__printed === 3);
    ok((await p.evaluate(() => window.__paper).then((t) => (t.match(/Proforma for Data Collection/g) || []).length)) === nPil, 'Print these: only the pilot forms');
    await p.locator('.ftab[data-f="all"]').click();
    const someName = rows('REGISTER').filter((g) => g.p_name)[0];
    await p.locator('#fsearch').pressSequentially(String(someName.p_name).slice(0, 5));
    ok(await p.locator('#forms .frow').count() >= 1 && (await p.locator('#flist').textContent()).includes(someName.response_id) && await p.evaluate(() => document.activeElement.id) === 'fsearch', 'search by name finds the trainee and keeps the keyboard');
    await p.locator('#fsearch').fill('');
    await p.locator('#blankform').click(); await p.waitForFunction(() => window.__printed === 4);
    ok(/Proforma for Data Collection/.test(await p.evaluate(() => window.__paper)) && !/STS-0/.test(await p.evaluate(() => window.__paper)), 'Blank forms button prints empty consent and proforma');
    ok(decodeURIComponent(await p.locator('#l-main [data-a="wa"]').getAttribute('href')).includes('?d=' + DEP), 'WhatsApp button carries the invitation and the main link');
    await p.locator('#l-main [data-a="copy"]').click();
    const GH = 'https://ir1s-vir1s.github.io/dps-survey/?d=' + DEP;
    ok(await p.evaluate(() => navigator.clipboard.readText()) === GH, 'Copy puts the main link on the clipboard');
    await p.locator('#l-pilot [data-a="qr"]').click(); await p.waitForSelector('.qrimg');
    await p.waitForFunction(() => document.querySelector('.qrimg').complete);
    await shot(p, '33-pi-qr');
    const dec = cp.spawnSync('python3', ['-c', 'import cv2,sys;im=cv2.imread(sys.argv[1]);print(cv2.QRCodeDetector().detectAndDecode(im)[0])', path.join(shots, '33-pi-qr.png')], { encoding: 'utf8' });
    ok(dec.stdout.trim() === GH + '&pilot=1', 'QR in the app scans to the pilot link (' + dec.stdout.trim() + ')');
    await p.locator('#qrclose').click();
    await shot(p, '32-pi-links', true);
    await p.locator('.bn[data-tab="flags"]').click();
    ok(await p.locator('.feedrow').count() === flagsN, 'Flags tab lists each flag');
    ok(!/Ayesha|Hira|Bilal|0300/.test(await p.locator('body').textContent()), 'no names or mobile numbers anywhere in the PI app');
    c.offline_ = true; await p.reload(); await p.waitForSelector('.hero .big b');
    await p.waitForFunction(() => /No signal/.test(document.querySelector('.sync').textContent));
    ok(await p.locator('.hero .big b').textContent() === String(n), 'with no signal the saved dashboard opens and says so');
    c.offline_ = false;
    await p.locator('#sync').click(); await p.waitForFunction(() => /Updated/.test(document.querySelector('.sync').textContent));
    ok(true, 'update button refreshes when the signal is back');
    await p.locator('.bn[data-tab="settings"]').click();
    ok((await p.locator('#debug').getAttribute('href')).endsWith('&debug=1') && /Open debug survey/.test(await p.locator('#debug').textContent()), 'Settings has the Open debug survey button');
    await shot(p, '35-pi-settings', true);
    await p.locator('#unpair').click(); await p.locator('#keep').click();
    ok(await p.locator('.lock').count() === 0, 'Cancel keeps the phone connected');
    await p.locator('#unpair').click(); await p.locator('#dooff').click();
    await p.waitForSelector('.lock');
    ok(await p.evaluate(() => !localStorage.getItem('stspi-token') && !localStorage.getItem('stspi-data')), 'Disconnect removes the key and the saved dashboard');
    await c.close();
    // iPhone Home Screen copy: own empty storage, opened at the address it was added with
    { const hs = await newPhone('homescreen'); const l = linkOf(); await hs.p.goto(l); await hs.p.waitForSelector('.hero'); ok(true, 'a fresh copy opened from the saved address connects by itself');
      const pa = await newPhone('paste'); await pa.p.goto(URL0 + 'pi.html'); await pa.p.waitForSelector('#paste');
      await pa.p.fill('#paste', 'Your PI app link: ' + l.replace(URL0, 'https://ir1s-vir1s.github.io/dps-survey/')); await pa.p.locator('#connect').click(); await pa.p.waitForSelector('.hero');
      ok(true, 'pasting the link (with other text around it) connects an empty copy'); await hs.c.close(); await pa.c.close(); }
    // disconnected from the Sheet: the app returns to the start screen with a message
    const ph2 = await newPhone('pi2');
    await ph2.p.goto(linkOf()); await ph2.p.waitForSelector('.hero');
    S.ui.alerts.length = 0; G('menuPhoneOff()');
    await ph2.p.locator('#sync').click(); await ph2.p.waitForSelector('.lock');
    ok(/no longer works/.test(await ph2.p.locator('#cmsg').textContent()), 'disconnected in the Sheet: the app says the link no longer works');
    // unreachable web app on first open: the app names the Anyone setting
    const l3 = linkOf();
    ph2.c.offline_ = true;
    await ph2.p.goto(l3);
    await ph2.p.waitForFunction(() => /set the web app address/.test(document.body.textContent) && /Who has access: Anyone/.test(document.body.textContent), null, { timeout: 15000 });
    ok(true, 'unreachable web app: the app names the Anyone setting');
    ph2.c.offline_ = false;
    await ph2.p.locator('#sync').click(); await ph2.p.waitForSelector('.hero');
    ok(true, 'after fixing, tapping update connects');
    await ph2.c.close();
  }
  {
    // iPhone Home Screen app: no page printing, so a PDF comes from the Sheet and goes to the share sheet
    const { c, p } = await newPhone('piios', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__shared = d.files.map((f) => f.name + '|' + f.type + '|' + f.size).join(); }; });
    S.ui.alerts.length = 0; G('menuPhone()'); const l = URL0 + 'pi.html?' + (/pi\.html\?(\S+)/.exec(S.ui.alerts.pop().msg) || [])[1];
    await p.goto(l); await p.waitForSelector('.hero');
    await p.locator('.bn[data-tab="links"]').click(); await p.waitForSelector('#forms .frow');
    const id = await p.locator('#forms .frow button').first().getAttribute('data-id');
    await p.locator('#forms .frow button').first().click(); await p.waitForSelector('#pdfshare');
    await shot(p, '36-pi-pdf-ready');
    await p.locator('#pdfshare').click(); await p.waitForFunction(() => !!window.__shared);
    const sh = await p.evaluate(() => window.__shared);
    ok(sh.startsWith('STS form ' + id + '.pdf|application/pdf|') && Number(sh.split('|')[2]) > 1000, 'iPhone: Print makes a PDF and opens the share sheet (Print, Files, WhatsApp)');
    await c.close();
  }
  {
    const { c, p } = await newPhone('pidark', { colorScheme: 'dark' });
    S.ui.alerts.length = 0; G('menuPhone()'); const l = URL0 + 'pi.html?' + (/pi\.html\?(\S+)/.exec(S.ui.alerts.pop().msg) || [])[1];
    await p.goto(l); await p.waitForSelector('.hero');
    await shot(p, '34-pi-dark', true);
    await c.close();
  }

  // ---------------------------------------------------------------- 9d. Section 4 question 5 on its own screen
  {
    const { c, p } = await newPhone('phonetime', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await screen(p); await consent(p, 'Ali Raza', '03001112233'); await s1(p); await scale(p, 'cl', 14, 3); await scale(p, 'ts', 7, 4);
    await pick(p, 'q1_total', 2); await pick(p, 'q2_nonacad', 3); await pick(p, 'q3_acad', 2); await pick(p, 'q4_bed', 3);
    ok(await p.locator('#f-q5a_dev_acad').count() === 0, 'question 5 is not on the first Section 4 screen');
    await next(p);
    ok(await h1(p) === 'Section 4: Screen time (continued)', 'question 5 has its own next screen');
    ok(await p.locator('.ostabs [data-os="iphone"].on').count() === 1 && /See All App & Website Activity/.test(await p.locator('.psteps').textContent()) && /Daily Average/.test(await p.locator('.psteps').textContent()), 'iPhone: iPhone steps shown first');
    ok(/search Screen Time/.test(await p.locator('.psteps li').first().textContent()) && await p.locator('.dsearch').count() >= 1, 'first step: search Settings for Screen Time, shown in the animation');
    ok(await p.locator('main .pbox').evaluateAll((e) => e.map((x) => x.id || x.querySelector('input').id).join()) === 'i-q5b_dev_total,i-q5a_dev_acad' || await p.locator('main .pbox input').evaluateAll((e) => e.map((x) => x.id).join()) === 'i-q5b_dev_total,i-q5a_dev_acad',
      'total screen time (number 1) above study apps (number 2), as on the phone');
    await shot(p, '40-phone-time-iphone', true);
    await p.locator('.ostabs [data-os="android"]').click();
    ok(/search Digital Wellbeing/.test(await p.locator('.psteps').textContent()), 'Android steps one tap away, starting with a search');
    await shot(p, '41-phone-time-android', true);
    for (const [t, n] of [[900, 'a-search'], [10500, 'b-numbers']]) {
      await p.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = (a.effect && a.effect.getTiming().delay || 0) * 0 + ms; }), t);
      await p.locator('.demo').screenshot({ path: path.join(shots, '42-demo-' + n + '.png') });
    }
    await p.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    await next(p);
    ok(await p.locator('#e-q5a_dev_acad').count() === 1 && await p.locator('#e-q5b_dev_total').count() === 1 && await h1(p) === 'Section 4: Screen time (continued)', 'both boxes required on this screen');
    await p.locator('#wk-q5b_dev_total').click(); await p.fill('#wki-q5b_dev_total', '35'); await p.locator('#wkgo-q5b_dev_total').click();
    ok(await p.inputValue('#i-q5b_dev_total') === '5', 'Week total 35 \u00f7 7 fills 5 hours a day');
    await p.locator('#wk-q5a_dev_acad').click(); await p.fill('#wki-q5a_dev_acad', '10:30'); await p.locator('#wkgo-q5a_dev_acad').click();
    ok(await p.inputValue('#i-q5a_dev_acad') === '1.5', 'Week total 10:30 \u00f7 7 fills 1.5');
    await next(p);
    ok(await h1(p) === 'Section 5: Non-screen academic and recreational time', 'then Section 5');
    await p.locator('#back').click(); await p.locator('#back').click();
    ok(!/Choose/.test(await p.locator('#dd-q1_total').textContent()), 'Back returns through both Section 4 screens, answers kept');
    ok(await p.locator('main .ddbtn').count() === 4, 'Section 4 questions 1 to 4 are drop-downs');
    await shot(p, '42-section4-dropdowns');
    await c.close();
  }

  // ---------------------------------------------------------------- 9c. consent form printing
  {
    const { c, p } = await newPhone('printform');
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await screen(p);
    for (const k of ['con_read', 'con_agree', 'con_withdraw', 'con_publish']) await p.locator('#f-' + k + ' .tick').click();
    await p.fill('#i-p_name', 'Sana Tariq');
    await p.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.locator('#printform').click();
    await p.waitForFunction(() => window.__printed === 1);
    const paper = await p.locator('#printarea').innerText();
    ok(/\u2611 You have read and understood the information provided\./.test(paper) && /Participant\u2019s Name: Sana Tariq/.test(paper) && /Date: \d\d-\d\d-\d{4}/.test(paper) && /Signature: _{5,}/.test(paper), 'Print fills in the ticks, name and date, and leaves the signature line');
    await p.emulateMedia({ media: 'print' });
    ok(await p.locator('#printarea').isVisible() && !(await p.locator('header').isVisible()), 'only the form is printed');
    await p.pdf({ path: path.join(shots, 'consent-filled.pdf'), format: 'A4', preferCSSPageSize: true });
    ok(/Pages:\s+1\b/.test(cp.spawnSync('pdfinfo', [path.join(shots, 'consent-filled.pdf')], { encoding: 'utf8' }).stdout), 'filled consent form prints on one A4 page');
    await p.emulateMedia({ media: 'screen' });
    // blank proforma: every line of Annexure A, on A4
    await p.goto(URL0 + '?proforma=1'); await p.waitForSelector('.paper');
    { const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'annexure_a.json'), 'utf8')).map((t) => t.replace(/_+/g, '___').replace(/\s+/g, ' '));
      const shown = (await p.locator('.paper').innerText()).replace(/_+/g, '___').replace(/\s+/g, ' ');
      const miss = want.filter((t) => !shown.includes(t)); ok(miss.length === 0, 'blank proforma page shows Annexure A exactly; missing: ' + miss.join(' | ')); }
    await p.emulateMedia({ media: 'print' }); await p.pdf({ path: path.join(shots, 'proforma-blank.pdf'), format: 'A4' }); await p.emulateMedia({ media: 'screen' });
    await p.goto(URL0 + '?form=1'); await p.waitForSelector('.paper');
    ok((await p.locator('.paper').innerText()).includes('\u2610 You voluntarily agree') && /Participant\u2019s Name: _{5,}/.test(await p.locator('.paper').innerText()), 'blank form for hard copies: empty boxes and lines');
    await p.emulateMedia({ media: 'print' }); await p.pdf({ path: path.join(shots, 'consent-blank.pdf'), format: 'A4', preferCSSPageSize: true }); await p.emulateMedia({ media: 'screen' });
    const info = cp.spawnSync('pdfinfo', [path.join(shots, 'consent-blank.pdf')], { encoding: 'utf8' }).stdout;
    ok(/Pages:\s+1\b/.test(info), 'blank consent form prints on one A4 page (got ' + ((/Pages:\s+(\d+)/.exec(info) || [])[1]) + ' A4 page(s)');
    await c.close();
    // after sending: consent and filled proforma together
    { const ph = await newPhone('printsent'); await ph.p.goto(URL); await ph.p.waitForSelector('#f-elig_month');
      await whole(ph.p, { name: 'Kiran Ali', dept: 5, pgy: 2 }); await ph.p.locator('#next').click(); await waitH1(ph.p, 'Thank you');
      await ph.p.evaluate(() => { window.print = () => { window.__printed = 1; }; });
      await ph.p.locator('#printsigned').click(); await ph.p.waitForFunction(() => window.__printed === 1);
      const t = await ph.p.locator('#printarea').innerText();
      ok(/Participant\u2019s Name: Kiran Ali/.test(t) && /Proforma for Data Collection/.test(t) && /\u2611 Other \(Specify\): Pulmonology/.test(t) && /\u2611 PGY-2/.test(t) && (t.match(/\u2713/g) || []).length === 21, 'thank-you print: filled consent and proforma');
      await ph.p.emulateMedia({ media: 'print' }); await ph.p.pdf({ path: path.join(shots, 'forms-filled.pdf'), format: 'A4', preferCSSPageSize: true });
      const pg = (k) => cp.spawnSync('pdftotext', ['-f', String(k), '-l', String(k), path.join(shots, 'forms-filled.pdf'), '-'], { encoding: 'utf8' }).stdout.trim();
      const np = Number((/Pages:\s+(\d+)/.exec(cp.spawnSync('pdfinfo', [path.join(shots, 'forms-filled.pdf')], { encoding: 'utf8' }).stdout) || [])[1]);
      ok(np === 4 && /Participant Consent Form/.test(pg(1)) && /Proforma for Data Collection/.test(pg(2)) && /Section 2/.test(pg(2)) && /Section 3/.test(pg(3)) && /Section 4/.test(pg(3)) && /Section 5/.test(pg(4)) && /Proforma Designed by/.test(pg(4)),
        'duplex layout: consent + proforma on 3 pages = 4 pages (got ' + np + ' pages)');
      await ph.c.close(); }
  }

  // ---------------------------------------------------------------- 10. posters, dark mode, contrast
  for (const [u, n, want] of [[URL, '11-poster', URL], [PURL, '12-poster-pilot', PURL]]) {
    const { c, p } = await newPhone('poster', { viewport: { width: 800, height: 1100 }, isMobile: false, hasTouch: false });
    await p.goto(u + '&poster=1'); await p.waitForSelector('img.qr');
    await p.waitForFunction(() => document.querySelector('img.qr').complete);
    await shot(p, n);
    const dec = cp.spawnSync('python3', ['-c', 'import cv2,sys;im=cv2.imread(sys.argv[1]);print(cv2.QRCodeDetector().detectAndDecode(im)[0])', path.join(shots, n + '.png')], { encoding: 'utf8' });
    ok(dec.stdout.trim() === want, n + ' QR scans to its link (' + dec.stdout.trim() + ')');
    await c.close();
  }
  {
    const { c, p } = await newPhone('dark', { colorScheme: 'dark' });
    await p.goto(URL); await p.waitForSelector('#f-elig_month');
    await screen(p); await consent(p); await p.fill('#i-age', '30'); await pick(p, 'gender', 1);
    await shot(p, '13-dark');
    const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(bg === 'rgb(16, 22, 22)', 'night mode follows the phone');
    await c.close();
  }
  {
    const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
    const block = (re) => Object.fromEntries([...re.exec(css)[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const light = block(/:root \{([^}]*)\}/), dark = Object.assign({}, light, block(/prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/));
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const pairs = [['ink', 'bg'], ['ink', 'card'], ['muted', 'card'], ['muted', 'bg'], ['teal-ink', 'teal'], ['on-ink', 'on'], ['bad', 'card'], ['bad', 'bad-soft'], ['warn-ink', 'warn-soft'], ['ink', 'good-soft'], ['test-ink', 'test']];
    [['light', light], ['dark', dark]].forEach(([n, v]) => pairs.forEach(([f, b]) => { const r = ratio(v[f], v[b]); ok(r >= 4.5, n + ' contrast ' + f + ' on ' + b + ' = ' + r.toFixed(2)); }));
    // PI app: fixed pairs from pi.css (white on the coloured tiles and cards, and their light text)
    const piPairs = [['#ffffff', '#0e5e5a'], ['#cfe7e3', '#0e5e5a'], ['#ffffff', '#1e63a3'], ['#d3e4f4', '#1e63a3'], ['#ffffff', '#3b2a6b'], ['#ffffff', '#b3261e'], ['#fbd9d6', '#b3261e'],
      ['#4a3708', '#fbf1d3'], ['#6b5719', '#fbf1d3'], ['#8c1d18', '#fdecea'], ['#8f3b35', '#fdecea'], ['#05603a', '#dff5ea'], ['#8c1d18', '#fde3e0'], ['#5b6b68', '#ffffff'], ['#5b6b68', '#f4f6f5'],
      ['#f1dfa8', '#33290f'], ['#d6c27f', '#33290f'], ['#ffb4ab', '#3a1714'], ['#e8a49c', '#3a1714'], ['#9aaca8', '#172220'], ['#6fcfc3', '#16302d'], ['#e6f2f0', '#0a4744']];
    piPairs.forEach(([f, b]) => { const r = ratio(f, b); ok(r >= 4.5, 'PI app contrast ' + f + ' on ' + b + ' = ' + r.toFixed(2)); });
  }
  const dash = book.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n');
  ok(/6 of 157/.test(dash) && /through the pilot link \| 1/.test(dash) && /Screened out \(under 1 month in post\) \| 1/.test(dash), 'dashboard after the phone runs: 6 of 157, 1 pilot, 1 screened out');

  // start-up guard: a script that fails to load shows a Reload button instead of an endless "Loading..."
  {
    const c = await browser.newContext(phone);
    await c.route('**/pi.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'throw new Error("broken download")' }));
    const p = await c.newPage();
    await p.goto(URL0 + 'pi.html'); await p.waitForSelector('#bootfail', { timeout: 5000 });
    ok(/did not start/.test(await p.locator('#bootfail').textContent()) && await p.locator('#bootreload').count() === 1, 'PI app: a failed start shows Reload at once');
    await c.unroute('**/pi.js'); await p.locator('#bootreload').click(); await p.waitForSelector('.lock, .hero', { timeout: 15000 });
    ok(true, 'Reload brings the app back');
    await c.close();
    const c2 = await browser.newContext(phone);
    await c2.route('**/app.js', () => {});            // never answers: a hung download
    const p2 = await c2.newPage();
    p2.goto(URL).catch(() => {}); await p2.waitForSelector('#bootfail', { timeout: 20000 });
    ok(/loading for a long time/.test(await p2.locator('#bootfail').textContent()), 'survey: stuck on Loading for 10 seconds shows Reload');
    await c2.close();
  }
  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log('\nphone tests: ' + pass + '/' + (pass + fail) + (fail ? '  FAILED' : '  all passed'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
