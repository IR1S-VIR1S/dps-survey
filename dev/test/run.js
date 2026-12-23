'use strict';
// Workbook tests: the real script (script/DPS_Survey.gs, now the screen time survey) and Loader.gs in a Node sandbox
// with a simulated Google environment. Made-up data only.
const fs = require('fs'), vm = require('vm'), path = require('path'), cp = require('child_process'), os = require('os');
const M = require('./mock');
const { S } = M;
const ROOT = path.join(__dirname, '..', '..');
const CODE = fs.readFileSync(path.join(ROOT, 'script', 'DPS_Survey.gs'), 'utf8');
const OLD = cp.execSync('git show 4b1e3ed:script/DPS_Survey.gs', { cwd: ROOT, encoding: 'utf8' });   // the dual-practice version 1.0

let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } }
function eq(a, b, m) { ok(JSON.stringify(a) === JSON.stringify(b), m + '\n      expected ' + JSON.stringify(b) + '\n      got      ' + JSON.stringify(a)); }

class FakeDate extends Date { constructor(...a) { if (a.length === 0) super(S.now); else super(...a); } static now() { return S.now; } }
const services = () => ({ console, Date: FakeDate, SpreadsheetApp: M.SpreadsheetApp, DriveApp: M.DriveApp, Session: M.Session, PropertiesService: M.PropertiesService,
  LockService: M.LockService, ScriptApp: M.ScriptApp, UrlFetchApp: M.UrlFetchApp, Utilities: M.Utilities, MimeType: M.MimeType, ContentService: M.ContentService, CacheService: M.CacheService });
const fresh = (code) => { const c = vm.createContext(services()); S.ctx = c; S.run = (x) => vm.runInContext(x, c); vm.runInContext(code, c, { filename: 'DPS_Survey.gs' }); return c; };
let ctx = fresh(CODE);
const G = (e) => vm.runInContext(e, ctx);
const J = (e) => JSON.parse(JSON.stringify(G(e)));
const PI = 'pi@example.org';             // test account only
const clearProps = () => { for (const k of Object.keys(S.props)) delete S.props[k]; };

ok(!/[^\x00-\x7F]/.test(CODE), 'the published script is plain ASCII');

// A complete, valid answer set (made-up data).
function full(over) {
  const a = { elig_month: 1, con_read: 1, con_agree: 1, con_withdraw: 1, con_publish: 1, p_name: 'Ayesha Khan', p_phone: '0300 1234567',
    age: 29, gender: 2, marital: 2, program: 2, dept: 5, pgy: 3 };
  for (let i = 1; i <= 14; i++) a['cl' + i] = 4;
  for (let i = 1; i <= 7; i++) a['ts' + i] = 3;
  Object.assign(a, { q1_total: 3, q2_nonacad: 2, q3_acad: 3, q4_bed: 2, q5a_dev_acad: '1.5', q5b_dev_total: '6:30',
    s5_study: 2, s5_phys: 1, s5_social: 3, s5_creative: 0, s5_other: 2 });
  return Object.assign(a, over || {});
}
const V = (a, names, sec) => { ctx.__a = a; const n = names === undefined ? true : names; return J(`validate_(clean_(__a, {names:${n}}), {names:${n}}${sec ? ",'" + sec + "'" : ''})`); };
const C = (a, names) => { ctx.__a = a; const n = names === undefined ? true : names; return J(`clean_(__a, {names:${n}})`); };
const Dv = (a) => { ctx.__a = a; return J('derive_(clean_(__a, {names:true}))'); };

// ================================================================ 1. questions, checks and scores
eq(G('FIELDS.filter(function(f){return f.type==="likert"&&f.sec==="s2";}).length'), 14, '14 clinical learning and supervision items');
eq(G('FIELDS.filter(function(f){return f.type==="likert"&&f.sec==="s3";}).length'), 7, '7 training satisfaction items');
eq(G('LIKERT.map(function(x){return x[0];}).join("")'), '54321', 'scale 5 Very often to 1 Never, no "Don\'t know"');
eq(G('TS_ITEMS[4]'), 'My PG-ship work makes me feel satisfied.', 'training satisfaction item 5 as corrected in the revised Annexure A');
eq(G('DEPTS.length'), 18, '17 departments plus Other');
eq(G('SECTIONS.map(function(s){return s.id;}).join()'), 'screen,consent,s1,s2,s3,s4,s5', 'screening, consent, then Sections 1 to 5');
eq(V(full()), {}, 'a complete answer set has no problems');
ok(Object.keys(V({})).length > 40, 'an empty form lists what is missing');
ok(V({}).con_read && V({}).con_publish && V({}).p_name && V({}).p_phone, 'four consent ticks, name and mobile number required');
ok(!('p_name' in V({}, false)) && !('p_phone' in V({}, false)), 'no name or number asked while the register is off');
eq(V(full({ elig_month: 0 })).elig_month !== undefined, true, 'under 1 month in post cannot submit');
ok(V(full({ p_name: 'A' })).p_name && !V(full({ p_name: "Sana O'Neil-Ali" })).p_name && V(full({ p_name: '12345' })).p_name, 'name: 2 to 60 letters');
eq(['03001234567', '0300-1234567', '+92 300 1234567', '00923001234567', '923001234567', '3001234567'].map((p) => C(full({ p_phone: p })).p_phone), Array(6).fill('03001234567'), 'mobile number tidied from every usual form');
ok(V(full({ p_phone: '042 35761234' })).p_phone && V(full({ p_phone: '0300123456' })).p_phone && V(full({ p_phone: 'abc' })).p_phone, 'landlines, short numbers and words refused');
eq([V(full({ age: 21 })).age, V(full({ age: 22 })).age, V(full({ age: 45 })).age, V(full({ age: 46 })).age].map(Boolean), [true, false, false, true], 'age 22 to 45');
ok(V(full({ age: '29.5' })).age, 'age must be a whole number');
ok(V(full({ dept: 18 })).dept, 'a department code not on the list is refused');
ok(V(full({ dept: 99 })).dept_other && !V(full({ dept: 99, dept_other: 'Cardiology' })).dept_other, 'Other specialty needs the text');
eq(C(full({ dept: 1, dept_other: 'left over' })).dept_other, undefined, 'Other text dropped when the specialty is not Other');
eq([C(full()).q5a_dev_acad, C(full()).q5b_dev_total, C(full({ q5a_dev_acad: '0,75' })).q5a_dev_acad, C(full({ q5a_dev_acad: '2' })).q5a_dev_acad], [1.5, 6.5, 0.75, 2], 'device hours typed as 1.5, 6:30, 0,75 or 2');
ok(V(full({ q5b_dev_total: '25' })).q5b_dev_total && V(full({ q5b_dev_total: 'six' })).q5b_dev_total && V(full({ q5b_dev_total: '1.555' })).q5b_dev_total, 'hours over 24, words and three decimals refused');
eq(V(full({ q5a_dev_acad: '7', q5b_dev_total: '6' })).q5a_dev_acad, 'Academic apps cannot be more than your total screen time.', 'academic apps cannot exceed device total');
eq(V(full({ q5a_dev_acad: '6', q5b_dev_total: '6' })), {}, 'academic apps equal to the total is allowed');
eq(Object.keys(V(full({ age: '' }), true, 's1')), ['age'], 'a section check sees only its own fields');
eq(Object.keys(V(full({ age: '' }), true, 's2')).length, 0, 'other sections are not checked early');
ok(V(full({ s5_phys: 6 })).s5_phys && !V(full({ s5_phys: 5 })).s5_phys, 'weekly activity codes 0 to 5');
const lik = (cl, ts) => { const a = full(); for (let i = 1; i <= 14; i++) a['cl' + i] = cl[i - 1]; for (let i = 1; i <= 7; i++) a['ts' + i] = ts[i - 1]; return a; };
eq([Dv(lik(Array(14).fill(1), Array(7).fill(1))).cl_sum, Dv(lik(Array(14).fill(1), Array(7).fill(1))).cl_mean], [14, 1], 'clinical learning minimum 14, mean 1');
eq([Dv(lik(Array(14).fill(5), Array(7).fill(5))).ts_sum, Dv(lik(Array(14).fill(5), Array(7).fill(5))).ts_mean], [35, 5], 'training satisfaction maximum 35, mean 5');
eq(Dv(lik([5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], [3, 3, 3, 4, 4, 4, 4])).cl_mean, 4.07, 'mean to two decimals (57 / 14)');
eq(Dv(lik(Array(14).fill(3), [3, 3, 3, 4, 4, 4, 4])).ts_mean, 3.57, 'training satisfaction mean (25 / 7)');
eq([Dv(full({ q2_nonacad: 1 })).nonacad_excess, Dv(full({ q2_nonacad: 2 })).nonacad_excess, Dv(full({ q2_nonacad: 4 })).nonacad_excess], [0, 1, 1], 'non-academic more than 2 hours = excessive');
eq([Dv(full({ cl5: '' })).cl_sum, Dv(full({ cl5: '' })).cl_mean], ['', ''], 'no score when an item is missing');
ok(!G('Object.keys(CFG).some(function(k){return /cut/i.test(k);})') && !/<= 23|<= 12/.test(CODE), 'no fixed tertile cut-offs (removed in the revised synopsis)');

// ================================================================ 2. setup on a new workbook
S.user = PI; S.now = Date.UTC(2026, 11, 21, 6, 0, 0);
const book = M.SpreadsheetApp.create('Screen Time Survey TEST'); M.SpreadsheetApp._active = book;
G('setup()');
const tabs = book.getSheets().map((s) => s.getName());
eq(tabs.sort(), ['CODEBOOK', 'DASHBOARD', 'DEBUG', 'LOG', 'REGISTER', 'RESPONSES', 'SCREENED_OUT'], 'setup makes seven tabs and removes the blank one');
eq([S.props.PI_EMAIL, S.props.LIVE, S.props.NAMES, S.props.SCHEMA_VER, S.props.SYSTEM], [PI, 'on', 'on', '2', 'STS'], 'PI recorded, survey open, name register ON (ethics approved)');
ok(book.getSheetByName('REGISTER').isSheetHidden(), 'register tab hidden');
ok(book.getProtections('SHEET').some((p) => p.sheet.getName() === 'REGISTER' && p.getEditors().map((u) => u.getEmail()).join() === PI), 'register protected: owner only');
const setupMsg = S.ui.alerts.pop();
ok(/Set up complete/.test(setupMsg.title) && /New deployment/.test(setupMsg.msg), 'setup on a never-deployed workbook says to deploy');
const head = (n, b) => (b || book).getSheetByName(n).getRange(1, 1, 1, (b || book).getSheetByName(n).getLastColumn()).getValues()[0];
ok(['p_name', 'p_phone', 'con_read'].every((k) => head('RESPONSES').indexOf(k) < 0), 'answers tab has no name, number or consent columns');
ok(head('REGISTER').indexOf('p_name') > 0 && head('REGISTER').indexOf('p_phone') > 0, 'register holds name and mobile number');
eq(head('RESPONSES').filter((h) => /^(cl|ts)\d+$/.test(h)).length, 21, '21 rating columns');
ok(['pilot', 'q5a_dev_acad', 's5_other', 'cl_mean', 'ts_mean', 'nonacad_excess', 'flag_dup', 'dup_of'].every((k) => head('RESPONSES').indexOf(k) >= 0), 'pilot, device hours, Section 5, scores and flags have columns');
G('setup()'); S.ui.alerts.pop();
eq(head('RESPONSES').length, G('R_HEAD.length'), 'setup twice adds nothing');
S.user = 'other@x.org'; G('setup()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'another account cannot run setup'); S.user = PI;
ok(/Clinical learning and supervision, mean score/.test(JSON.stringify(book.getSheetByName('CODEBOOK').getDataRange().getValues())), 'codebook lists the scores');

// ================================================================ 3. the survey page's requests
const call = (o) => { ctx.__b = JSON.stringify(o); return JSON.parse(G('doPost({postData:{contents:__b}})').getContent()); };
const rid = (n) => 'a' + String(n).padStart(15, '0');
const dev = (n) => 'b' + String(n).padStart(31, '0');
const rows = (n, b) => { const sh = (b || book).getSheetByName(n); const v = sh.getDataRange().getValues(); return v.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(v[0].map((k, i) => [k, r[i]]))); };
eq(call({ op: 'hello' }), { ok: true, system: 'STS', version: G('CFG.VERSION'), live: true, names: true, test: true }, 'hello reports open, names on, TEST copy');
eq(call({ x: 1 }).code, 'bad', 'unknown request refused');
let r1 = call({ op: 'submit', rid: rid(1), dev: dev(1), a: full(), secs: 540, build: 'abc' });
eq([r1.ok, r1.id], [true, 'STS-0001'], 'first response numbered STS-0001');
const resp = rows('RESPONSES');
eq([resp.length, resp[0].pilot, resp[0].age, resp[0].dept, resp[0].cl_sum, resp[0].cl_mean, resp[0].ts_sum, resp[0].ts_mean, resp[0].q5a_dev_acad, resp[0].q5b_dev_total, resp[0].nonacad_excess, resp[0].s5_creative, resp[0].flag_fast, resp[0].flag_dup],
  [1, 0, 29, 5, 56, 4, 21, 3, 1.5, 6.5, 1, 0, 0, 0], 'answers, scores, device hours and Section 5 saved; main link marked 0');
ok(resp[0].device !== dev(1) && String(resp[0].device).length === 16, 'phone id stored only as a hash');
const reg1 = rows('REGISTER')[0];
eq([reg1.response_id, reg1.con_read, reg1.con_publish, reg1.p_name, String(reg1.p_phone).replace(/^'/, '')], ['STS-0001', 1, 1, 'Ayesha Khan', '03001234567'], 'consent, name and tidied mobile number in the register');
ok(!JSON.stringify(rows('RESPONSES')).includes('Ayesha') && !JSON.stringify(rows('RESPONSES')).includes('3001234567'), 'name and number never reach the answers tab');
eq(call({ op: 'submit', rid: rid(1), dev: dev(1), a: full(), secs: 540 }), { ok: true, id: 'STS-0001', again: true }, 'a repeated send (same request) is not saved twice');
eq(call({ op: 'submit', rid: rid(2), dev: dev(1), a: full({ p_name: 'Other Person', p_phone: '03111111111' }), secs: 500 }).code, 'already', 'the same phone cannot answer twice');
const bad = call({ op: 'submit', rid: rid(3), dev: dev(3), a: full({ age: 50, q5a_dev_acad: '9', q5b_dev_total: '4' }), secs: 400 });
eq([bad.code, Object.keys(bad.errors).sort()], ['invalid', ['age', 'q5a_dev_acad']], 'the workbook repeats the page checks');
eq(call({ op: 'submit', rid: rid(4), dev: dev(4), a: full({ elig_month: 0, p_name: 'Bilal', p_phone: '03211234567' }), secs: 400 }).code, 'invalid', 'the workbook refuses a "No" to the 1-month question');
eq(call({ op: 'submit', rid: 'zz', dev: dev(3), a: full() }).code, 'bad', 'a malformed request id is refused');
// pilot link, fast, repeats
const r2 = call({ op: 'submit', rid: rid(5), dev: dev(5), a: full({ p_name: 'Bilal Ahmad', p_phone: '03211234567', dept: 3 }), secs: 200, pilot: 1 });
const row2 = rows('RESPONSES')[1];
eq([r2.id, row2.pilot, row2.flag_fast, row2.flag_dup], ['STS-0002', 1, 1, 0], 'pilot link marked 1; under 4 minutes flagged');
call({ op: 'submit', rid: rid(6), dev: dev(6), a: full({ p_name: 'Zara Ali', p_phone: '+92 300 1234567', dept: 99, dept_other: '=HYPERLINK("http://x")' }), secs: 600 });
const row3 = rows('RESPONSES')[2];
eq([row3.flag_dup, row3.dup_of], [1, 'STS-0001 (same mobile number)'], 'same mobile number (typed another way) flagged as a repeat of STS-0001');
eq(row3.dept_other, '=HYPERLINK("http://x")', 'typed text that looks like a formula is stored as plain text');
call({ op: 'submit', rid: rid(7), dev: dev(7), a: full({ p_name: 'bilal  ahmad', p_phone: '03451234567', pgy: 5 }), secs: 600 });
eq(rows('RESPONSES')[3].dup_of, 'STS-0002 (same name)', 'same name (other case and spacing) flagged as a repeat');
eq(rows('RESPONSES').length, 4, 'repeats are kept for the PI to decide');
ok(!JSON.stringify(rows('LOG')).includes('Ayesha') && !JSON.stringify(rows('LOG')).includes('3001234567'), 'the log holds events, never answers, names or numbers');
// screened out
eq(call({ op: 'screenout', rid: rid(50) }).ok, true, 'a "No" to the 1-month question is counted');
eq(call({ op: 'screenout', rid: rid(50) }).again, true, 'counted once even if sent twice');
call({ op: 'screenout', rid: rid(51), pilot: 1 });
eq(rows('SCREENED_OUT').map((r) => [r.rid, r.pilot]), [[rid(50), 0], [rid(51), 1]], 'screened-out tab holds only time, request and link');
eq(call({ op: 'screenout', rid: 'x' }).code, 'bad', 'malformed screen-out refused');
// dashboard
const dash = book.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n');
ok(/Responses received \(main \+ pilot\) \| 4 of 157 \| 2.5%/.test(dash), 'dashboard counts responses against 157');
ok(/through the main link \| 3/.test(dash) && /through the pilot link \| 1/.test(dash), 'dashboard splits main and pilot');
ok(/Screened out \(under 1 month in post\) \| 2/.test(dash), 'dashboard counts screened-out PGs');
ok(/Pulmonology \| 2 \| 50%/.test(dash) && /Obstetrics & Gynaecology \| 1 \| 25%/.test(dash) && /\nOther \| 1/.test(dash) && /Radiology \| 0/.test(dash), 'dashboard counts by department');
ok(/PGY-3 \| 3 \| 75%/.test(dash) && /PGY-5 \| 1 \| 25%/.test(dash), 'dashboard counts by year of residency');
ok(/STS-0002 \| Finished in 200 seconds/.test(dash) && /STS-0003 \| Repeat of STS-0001 \(same mobile number\)/.test(dash), 'dashboard lists fast and repeat flags');
// switches
S.ui.alerts.length = 0; G('menuLive()'); eq(S.props.LIVE, 'off', 'survey closed from the menu');
eq(call({ op: 'submit', rid: rid(9), dev: dev(9), a: full({ p_name: 'Hina', p_phone: '03331234567' }) }).code, 'closed', 'a closed survey refuses answers');
G('menuLive()'); eq(S.props.LIVE, 'on', 'survey opened again');
S.ui.alerts.length = 0; G('menuNames()'); eq(S.props.NAMES, 'off', 'name register can be switched off');
eq(call({ op: 'submit', rid: rid(10), dev: dev(10), a: full({ p_name: 'Dropped', p_phone: '03001112223' }), secs: 600 }).ok, true, 'with the register off no name or number is needed');
eq([rows('REGISTER').pop().p_name, rows('REGISTER').pop().p_phone], ['', ''], 'and none is stored');
S.ui.answers = [{ text: '' }]; G('menuNames()'); ok(/Not changed/.test(S.ui.alerts.pop().title) && S.props.NAMES === 'off', 'switching it back on needs a typed reference');
S.ui.answers = [{ text: 'UHS-IRB-TEST' }]; G('menuNames()'); S.ui.alerts.pop(); eq(S.props.NAMES, 'on', 'name register on again');
S.props.SCHEMA_VER = '1'; eq(call({ op: 'hello' }).code, 'setup', 'a workbook not yet set up for this version refuses everything'); S.props.SCHEMA_VER = '2';

// ================================================================ 3b. debug link
{
  const nResp = rows('RESPONSES').length, nReg = rows('REGISTER').length, nOut = rows('SCREENED_OUT').length;
  S.props.LIVE = 'off';
  const d1 = call({ op: 'submit', debug: 1, rid: rid(900), dev: dev(1), a: full({ p_name: 'Debug Tester', p_phone: '03001234567' }), secs: 30 });
  eq([d1.ok, d1.debug, d1.id], [true, true, 'DBG-0001'], 'debug answer accepted even with the survey closed, from a phone that already answered');
  ok(d1.derived && d1.derived.cl_sum !== undefined && typeof d1.derived.cl_mean === 'number', 'debug answer returns the worked-out values');
  S.props.LIVE = 'on';
  eq(call({ op: 'submit', debug: 1, rid: rid(900), dev: dev(1), a: full() }).id, 'DBG-0001', 'a repeated debug send is not saved twice');
  eq(call({ op: 'submit', debug: 1, rid: rid(901), dev: dev(901), a: full({ p_name: 'Debug Tester', p_phone: '03001234567' }), secs: 400 }).id, 'DBG-0002', 'second debug answer numbered DBG-0002');
  eq(call({ op: 'submit', debug: 1, rid: rid(902), dev: dev(902), a: full({ age: 99 }) }).code, 'invalid', 'debug answers get the same checks');
  eq(call({ op: 'screenout', debug: 1, rid: rid(903) }).debug, true, 'a debug screen-out is accepted');
  eq([rows('RESPONSES').length, rows('REGISTER').length, rows('SCREENED_OUT').length], [nResp, nReg, nOut], 'debug never touches responses, register or screened-out count');
  const dbg = rows('DEBUG');
  eq(dbg.length, 2, 'two rows in the DEBUG tab');
  ok(!JSON.stringify(dbg).includes('Debug Tester') && !JSON.stringify(dbg).includes('3001234567') && !('device' in dbg[0]), 'no name, mobile number or phone id in the DEBUG tab');
  ok(dbg[0].cl_sum === d1.derived.cl_sum && dbg[0].age === full().age, 'DEBUG tab holds the answers and worked-out values');
  const dsh = book.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n');
  ok(/Debug answers \(DEBUG tab\) \| 2 \| not study data/.test(dsh), 'dashboard shows the debug count apart');
  ok(new RegExp('Responses received \\(main \\+ pilot\\) \\| ' + nResp + ' of').test(dsh), 'debug answers not counted towards the target');
  S.ui.alerts.length = 0; S.ui.okcancel = ['cancel']; G('menuClearDebug()'); eq(rows('DEBUG').length, 2, 'Cancel keeps the debug answers');
  S.ui.alerts.length = 0; G('menuClearDebug()'); eq(rows('DEBUG').length, 0, 'PI: clear debug answers empties the DEBUG tab');
  eq(rows('RESPONSES').length, nResp, 'clearing debug leaves study responses alone');
  S.ui.alerts.length = 0; G('menuClearDebug()'); ok(/Nothing to clear/.test(S.ui.alerts.pop().title), 'nothing to clear says so');
  call({ op: 'submit', debug: 1, rid: rid(904), dev: dev(904), a: full(), secs: 400 });
  S.user = 'other@x.org'; S.ui.alerts.length = 0; G('menuClearDebug()'); ok(/Not allowed/.test(S.ui.alerts.pop().title) && rows('DEBUG').length === 1, 'only the PI can clear debug answers'); S.user = PI;
}

// ================================================================ 3e. PI app filled forms (checked inside 3c once the key exists)
function piFormsChecks(key) {
  eq(call({ op: 'forms', token: 'f'.repeat(48) }).code, 'auth', 'filled forms refused without the PI key');
  const li = call({ op: 'forms', token: key });
  ok(li.ok && li.list.length === rows('RESPONSES').length && li.list.every((x) => /^STS-\d{4}$/.test(x[0]) && /^\d\d-\d\d-\d{4}$/.test(x[1])), 'forms list: response number and date for each');
  const one = call({ op: 'forms', token: key, ids: [li.list[0][0]] });
  const reg = rows('REGISTER').filter((g) => g.response_id === li.list[0][0])[0];
  ok(one.ok && one.n === 1 && one.html.includes('Proforma for Data Collection') && (!reg.p_name || one.html.includes(String(reg.p_name).replace(/&/g, '&amp;'))), 'one response: consent with name and filled proforma');
  eq(call({ op: 'forms', token: key, ids: 'all' }).n, rows('RESPONSES').length, 'all responses');
  const pdf = call({ op: 'forms', token: key, ids: [li.list[0][0]], pdf: 1 });
  ok(pdf.ok && pdf.name === 'STS form ' + li.list[0][0] + '.pdf' && Buffer.from(pdf.pdf, 'base64').length > 1000, 'PDF for the iPhone share sheet');
  const bl = call({ op: 'forms', token: key, ids: 'blank' });
  ok(bl.n === 1 && !/STS-\d/.test(bl.html) && /Participant Consent Form/.test(bl.html), 'blank forms');
}
// ================================================================ 3c. PI phone app: private link, then the dashboard summary
{
  S.webAppUrl = null; S.ui.alerts.length = 0; G('menuPhone()'); ok(/Not deployed/.test(S.ui.alerts.pop().title), 'app link needs a deployed web app');
  S.webAppUrl = 'https://script.google.com/macros/s/AKfycbTEST_deployment_id_123456/exec';
  eq(call({ op: 'pi', token: 'f'.repeat(48) }).code, 'auth', 'the dashboard refuses an unknown key');
  eq(call({ op: 'pair', code: 'ABCD2345' }).code, 'bad', 'no code step any more');
  // a pasted web app address wins over Google's guess
  S.ui.answers = [{ text: 'not a link' }]; S.ui.alerts.length = 0; G('menuWebApp()'); ok(/Not changed/.test(S.ui.alerts.pop().title), 'a wrong web app address is refused');
  S.ui.answers = [{ text: ' https://script.google.com/macros/s/AKfycbPASTED_deployment_id_9999/exec ' }]; G('menuWebApp()'); S.ui.alerts.pop();
  G('menuLink()'); ok(S.ui.alerts.pop().msg.includes('?d=AKfycbPASTED_deployment_id_9999&debug=1'), 'links use the pasted web app address');
  delete S.props.WEBAPP_ID;
  S.ui.alerts.length = 0; G('menuPhone()');
  const msg = S.ui.alerts.pop().msg, key = (/pi\.html\?d=AKfycbTEST_deployment_id_123456&k=([0-9a-f]{48})/.exec(msg) || [])[1];
  ok(!!key, 'menu gives the private app link with its key');
  G('menuPhone()'); ok(S.ui.alerts.pop().msg.includes(key), 'the same link is shown again later');
  const sm = call({ op: 'pi', token: key });
  const nR = rows('RESPONSES').length;
  ok(sm.ok && sm.n === nR && sm.target === 157 && sm.days.length === 14 && sm.dept.length > 10 && sm.pgy.length === 5, 'summary: counts, 14 days, departments and years');
  ok(sm.days[13][1] === nR, 'today counts every response made today');
  ok(sm.links.main.endsWith('?d=AKfycbTEST_deployment_id_123456') && sm.links.pilot.endsWith('&pilot=1') && sm.links.debug.endsWith('&debug=1'), 'summary carries the three links');
  ok(sm.flags.length > 0 && sm.flags.every((f) => /^STS-/.test(f[0])), 'summary lists flags by response number');
  ok(!/Ayesha|Hira|Bilal|3001234567|0300/.test(JSON.stringify(sm)), 'summary never holds names or mobile numbers');
  piFormsChecks(key);
  eq(call({ op: 'data', token: 'f'.repeat(48) }).code, 'auth', 'data refused without the PI key');
  const dt = call({ op: 'data', token: key });
  ok(dt.ok && dt.rows.length === rows('RESPONSES').length && dt.keys.indexOf('cl_mean') >= 0 && dt.keys.indexOf('q5b_dev_total') >= 0 && dt.labels.dept && dt.labels.q1_total, 'data feed: every response with scores and code labels');
  ok(['p_name', 'p_phone', 'device', 'rid', 'con_read'].every((k) => dt.keys.indexOf(k) < 0) && !/Ayesha|Hira|Bilal|0300\d/.test(JSON.stringify(dt.rows)), 'data feed holds no names, numbers or phone ids');
  S.user = 'other@x.org'; S.ui.alerts.length = 0; G('menuPhone()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'only the PI gets the app link');
  G('menuPhoneOff()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'only the PI can disconnect phones'); S.user = PI;
  S.ui.alerts.length = 0; S.ui.okcancel = ['cancel']; G('menuPhoneOff()'); ok(call({ op: 'pi', token: key }).ok, 'Cancel keeps the link working');
  S.ui.alerts.length = 0; G('menuPhoneOff()'); eq(call({ op: 'pi', token: key }).code, 'auth', 'disconnect all phones: the old link stops working');
  S.ui.alerts.length = 0; G('menuPhoneOff()'); ok(/No phones/.test(S.ui.alerts.pop().title), 'nothing to disconnect says so');
  G('menuPhone()'); const key2 = (/&k=([0-9a-f]{48})/.exec(S.ui.alerts.pop().msg) || [])[1];
  ok(key2 && key2 !== key && call({ op: 'pi', token: key2 }).ok, 'a new link is made after disconnecting, and works');
}

// ================================================================ 3d. printable forms (Annexure A and B)
{
  const text = (h) => h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/_+/g, '___').replace(/\s+/g, ' ');
  const blank = text(G('formHtml_({}, {})'));
  const wantA = JSON.parse(fs.readFileSync(path.join(__dirname, 'annexure_a.json'), 'utf8')).map((t) => t.replace(/_+/g, '___').replace(/\s+/g, ' '));
  const missA = wantA.filter((t) => !blank.includes(t));
  ok(missA.length === 0, 'blank proforma holds every line of Annexure A (' + wantA.length + '); missing: ' + missA.join(' | '));
  const wantB = JSON.parse(fs.readFileSync(path.join(__dirname, 'annexure_b.json'), 'utf8'));
  ok(wantB.every((t) => blank.includes(t.replace(/\s+/g, ' '))), 'blank consent holds every line of Annexure B');
  ctx.__a = full({ dept: 5, p_name: 'Hira <Saleem>' });
  const filled = text(G("formHtml_(clean_(__a, {names:true}), { date: '23-12-2026', online: true, ref: 'STS-0009' })"));
  ok(/\u2611 Other \(Specify\): Pulmonology/.test(filled) && /\u2610 Int\. Medicine/.test(filled), 'a department not on the paper list prints as Other (Specify) with its name');
  ok(filled.includes('Hira <Saleem>') && !G("formHtml_({p_name:'<b>x</b>'}, {})").includes('<b>x</b>'), 'typed text is escaped');
  ok(/Signature: given online/.test(filled) && /Date: 23-12-2026/.test(filled) && /STS-0009/.test(filled), 'filled consent: online signature, date and response number');
  const a1 = full({ dept: 5 }), ticks = (G("formHtml_(" + JSON.stringify(a1) + ", {consent:false})").match(/\u2713/g) || []).length;
  eq(ticks, 21, 'one tick per rating item (21)');
  // the board PDFs
  S.ui.alerts.length = 0; S.ui.okcancel = ['cancel']; G('menuForms()'); ok(!([...S.files.values()].some((f) => /^STS printable forms/.test(f.name || ''))), 'Cancel makes nothing');
  S.ui.alerts.length = 0; G('menuForms()');
  const fm = S.ui.alerts.pop();
  const fold = [...S.files.values()].filter((f) => f.constructor.name === 'DFolder' && /^STS printable forms/.test(f.name)).pop();
  const pdfs = fold ? fold.children() : [];
  ok(/Printable forms ready/.test(fm.title) && pdfs.length === Math.ceil(rows('RESPONSES').length / 40) && pdfs.every((f) => /\.pdf$/.test(f.name)), 'board PDFs saved in a new Drive folder');
  const blob = pdfs[0] && pdfs[0].getBlob();
  ok(blob && blob.getContentType() === 'application/pdf' && blob.convertedFrom === 'text/html', 'made by converting the forms page to PDF');
  const html = blob ? blob.getDataAsString() : '';
  const nR = rows('RESPONSES').length;
  ok((html.match(/Participant Consent Form/g) || []).length === nR && (html.match(/Proforma for Data Collection/g) || []).length === nR, 'one consent and one proforma per response (' + nR + ')');
  ok(rows('REGISTER').filter((g) => g.p_name).every((g) => html.includes(String(g.p_name).replace(/&/g, '&amp;'))), 'each consent page carries the trainee name from the register');
  ok(!/DBG-/.test(html), 'debug answers are not in the board forms');
  S.user = 'other@x.org'; S.ui.alerts.length = 0; G('menuForms()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'only the PI can make the board forms'); S.user = PI;
}

// ================================================================ 4. links, export, erase
S.webAppUrl = null; G('menuLink()'); ok(/Not deployed/.test(S.ui.alerts.pop().title), 'link menu explains deploying first');
S.webAppUrl = 'https://script.google.com/macros/s/AKfycbTEST_deployment_id_123456/exec'; G('menuLink()');
const linkMsg = S.ui.alerts.pop().msg;
ok(linkMsg.includes('https://ir1s-vir1s.github.io/dps-survey/?d=AKfycbTEST_deployment_id_123456\n') && linkMsg.includes('?d=AKfycbTEST_deployment_id_123456&pilot=1') && linkMsg.includes('&pilot=1&poster=1') && /TEST copy/.test(linkMsg), 'link menu gives main and pilot links and both posters');
ok(linkMsg.includes('?d=AKfycbTEST_deployment_id_123456&debug=1') && /DEBUG link/.test(linkMsg), 'link menu gives the debug link');
G('setup()'); ok(/Nothing else is needed/.test(S.ui.alerts.pop().msg), 'setup on a deployed workbook says nothing else is needed');
G('menuExport()');
ok(/5 responses exported/.test(S.ui.alerts.pop().msg), 'export done');
const folder = [...S.files.values()].filter((f) => f.constructor.name === 'DFolder' && /^STS export/.test(f.name)).pop();
const file = (n) => folder.children().filter((f) => f.name === n)[0];
const csv = file('STS_data.csv').getContent(), sps = file('STS_syntax.sps').getContent(), cb = file('STS_codebook.csv').getContent();
const hdr = csv.split('\r\n')[0].split(',');
ok(hdr[0] === 'response_id' && ['device', 'rid', 'p_name', 'p_phone', 'build'].every((k) => hdr.indexOf(k) < 0), 'export has no phone id, request id, name or number');
ok(!csv.includes('Ayesha') && !csv.includes('3001234567'), 'no names or numbers anywhere in the export');
eq(csv.trim().split('\r\n').length, 6, 'export has a header and five rows');
ok(/VALUE LABELS/.test(sps) && /dept 1 'Medicine' 2 'Surgery'/.test(sps) && /pilot 0 'Main link' 1 'Pilot link'/.test(sps) && /cl_mean F\d+\.2/.test(sps) && /q5b_dev_total F\d+\.2/.test(sps), 'syntax has value labels and two decimals for means and hours');
ok(cb.split('\r\n').length > 50 && /ts_mean/.test(cb), 'codebook written');
// the Excel copy, read by an independent reader (openpyxl)
const xl = file('STS_data.xlsx').getBlob();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sts-'));
fs.writeFileSync(path.join(dir, 'STS_data.xlsx'), Buffer.from(xl.getBytes().map((b) => b & 255)));
const py = cp.spawnSync('python3', ['-c', "import openpyxl,sys,json; wb=openpyxl.load_workbook(sys.argv[1]); r=wb['Responses']; c=wb['Codebook']; print(json.dumps([wb.sheetnames, r.max_row, [x.value for x in r[1]][:3], r['A2'].value, [x.value for x in r[1]].index('cl_mean'), r.cell(2,[x.value for x in r[1]].index('cl_mean')+1).value, c.max_row, r['A1'].font.b]))", path.join(dir, 'STS_data.xlsx')], { encoding: 'utf8' });
const xr = py.status === 0 ? JSON.parse(py.stdout) : null;
ok(xr && xr[0].join() === 'Responses,Codebook' && xr[1] === 6 && xr[2].join() === 'response_id,submitted_at,pilot' && xr[3] === 'STS-0001' && xr[5] === 4 && xr[6] > 50 && xr[7] === true, 'Excel file opens in openpyxl: two sheets, five rows, numbers as numbers, bold header' + (py.status ? ': ' + py.stderr.slice(0, 300) : ''));
ok(xl.getContentType() === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && xl.getName() === 'STS_data.xlsx', 'Excel file named and typed');
// PSPP reads the export the way SPSS will (PSPP is not IBM SPSS)
if (cp.spawnSync('which', ['pspp']).status === 0) {
  fs.writeFileSync(path.join(dir, 'STS_data.csv'), csv);
  fs.writeFileSync(path.join(dir, 'STS_syntax.sps'), sps.replace("CD 'C:/STS'.", "CD '" + dir + "'.") + "\r\nFREQUENCIES VARIABLES=dept pilot nonacad_excess.\r\nDESCRIPTIVES VARIABLES=cl_mean ts_mean q5b_dev_total.\r\nSAVE TRANSLATE /OUTFILE='back.csv' /TYPE=CSV /FIELDNAMES /REPLACE.\r\n");
  const run = cp.spawnSync('pspp', ['-o', path.join(dir, 'out.txt'), path.join(dir, 'STS_syntax.sps')], { cwd: dir, encoding: 'utf8' });
  const out = fs.existsSync(path.join(dir, 'out.txt')) ? fs.readFileSync(path.join(dir, 'out.txt'), 'utf8') : '';
  ok(run.status === 0 && !/error/i.test(out + run.stderr), 'PSPP runs the syntax without errors' + (run.status || /error/i.test(out) ? ': ' + (run.stderr + out).slice(0, 600) : ''));
  ok(fs.existsSync(path.join(dir, 'STS_data.sav')), 'PSPP saves the .sav file');
  ok(/Pulmonology/.test(out) && /Pilot link/.test(out) && /Excessive/.test(out), 'PSPP shows the value labels');
  const back = fs.existsSync(path.join(dir, 'back.csv')) ? fs.readFileSync(path.join(dir, 'back.csv'), 'utf8').trim().split(/\r?\n/) : [];
  eq(back.length, 6, 'PSPP reads all five cases back');
  const bh = back[0].split(','), b1 = back[1].split(','); eq([Number(b1[bh.indexOf('q5b_dev_total')]), Number(b1[bh.indexOf('cl_mean')]), Number(b1[bh.indexOf('dept')])], [6.5, 4, 5], 'PSPP reads hours, means and codes as numbers');
} else console.log('NOTE: PSPP not installed, export not run through PSPP');
// export without Drive permission explains the one-time manifest line
const realCreate = M.DriveApp.createFolder; M.DriveApp.createFolder = () => { throw new Error('You do not have permission to call DriveApp.createFolder.'); };
G('menuExport()'); ok(/Export needs Drive permission/.test(S.ui.alerts.pop().title), 'export explains the Drive permission when Google refuses'); M.DriveApp.createFolder = realCreate;
S.ui.answers = [{ text: 'erase' }]; G('menuErase()'); ok(/Nothing erased/.test(S.ui.alerts.pop().title) && rows('RESPONSES').length === 5, 'erase needs ERASE typed exactly');
S.ui.answers = [{ text: 'ERASE' }]; G('menuErase()'); const er = S.ui.alerts.pop();
ok(/Erased/.test(er.title) && rows('RESPONSES').length === 0 && rows('REGISTER').length === 0 && rows('SCREENED_OUT').length === 0, 'erase clears answers, register and screened-out count');
const copy = [...S.files.values()].filter((f) => f.ss && /backup before erase/.test(f.name))[0];
ok(copy && copy.ss.getSheetByName('RESPONSES').getLastRow() === 6, 'a full backup copy with every row is made first');
eq(call({ op: 'submit', rid: rid(20), dev: dev(20), a: full(), secs: 500 }).id, 'STS-0001', 'numbering starts again after an erase');
S.user = 'other@x.org'; G('menuExport()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'only the PI can export'); S.user = PI;

// ================================================================ 5. replacing the dual-practice survey in the same workbook
function oldWorkbook(name, withRows) {
  clearProps(); M.CacheService._store.clear();
  ctx = fresh(OLD);
  const b = M.SpreadsheetApp.create(name); M.SpreadsheetApp._active = b;
  G('setup()'); S.ui.alerts.length = 0;
  if (withRows) { ctx.__b = JSON.stringify({ op: 'submit', rid: rid(90), dev: dev(90), secs: 400, a: { con_read: 1, con_agree: 1, con_withdraw: 1, con_publish: 1, age: 30, gender: 1, marital: 1, program: 1, specialty: 1, pgy: 1, dp: 0,
    cl1: 3, cl2: 3, cl3: 3, cl4: 3, cl5: 3, cl6: 3, cl7: 3, cl8: 3, cl9: 3, cl10: 3, cl11: 3, cl12: 3, cl13: 3, cl14: 3, js1: 3, js2: 3, js3: 3, js4: 3, js5: 3, js6: 3, js7: 3 } }); G('doPost({postData:{contents:__b}})'); }
  ctx = fresh(CODE);
  return b;
}
{
  const b = oldWorkbook('DPS Survey', false);
  eq(S.props.NAMES, 'off', 'the old survey had its name register off');
  G('setup()'); const m = S.ui.alerts.pop();
  eq(b.getSheets().map((s) => s.getName()).sort(), ['CODEBOOK', 'DASHBOARD', 'DEBUG', 'LOG', 'REGISTER', 'RESPONSES', 'SCREENED_OUT'], 'an empty dual-practice workbook becomes the screen time workbook');
  ok(head('RESPONSES', b).indexOf('dp') < 0 && head('RESPONSES', b).indexOf('js1') < 0 && head('RESPONSES', b).indexOf('ts1') > 0, 'no old columns are left');
  eq([S.props.NAMES, S.props.SYSTEM, S.props.SCHEMA_VER], ['on', 'STS', '2'], 'name register switched ON, system and version recorded');
  ok(/dual-practice survey has been replaced \(old empty tabs removed\)/.test(m.msg), 'setup says the old survey was replaced');
  ok(rows('LOG', b).some((r) => /replaced/.test(r.detail)) && rows('LOG', b).some((r) => r.event === 'setup' && /1\.0/.test(r.detail)), 'the old log is kept and the change is logged');
  G('setup()'); eq(b.getSheets().length, 7, 'running setup again changes nothing');
}
{
  const b = oldWorkbook('DPS Survey', true);
  G('setup()'); S.ui.alerts.pop();
  const names = b.getSheets().map((s) => s.getName()).sort();
  ok(names.indexOf('DPS_OLD_RESPONSES') >= 0 && names.indexOf('DPS_OLD_REGISTER') >= 0 && names.indexOf('RESPONSES') >= 0, 'a dual-practice workbook that holds rows keeps them in DPS_OLD_ tabs');
  eq(rows('DPS_OLD_RESPONSES', b).length, 1, 'the old row is untouched');
  eq(rows('RESPONSES', b).length, 0, 'the new responses tab starts empty');
}

// ================================================================ 6. the Loader (install from GitHub, undo, refusals)
(function loaderTests() {
  const L = fs.readFileSync(path.join(ROOT, 'script', 'Loader.gs'), 'utf8');
  clearProps(); M.CacheService._store.clear();
  const lctx = vm.createContext(services());
  S.ctx = lctx; S.run = (c) => vm.runInContext(c, lctx);
  vm.runInContext(L, lctx, { filename: 'Loader.gs' });
  const LG = (e) => vm.runInContext(e, lctx);
  const lb = M.SpreadsheetApp.create('DPS Survey'); M.SpreadsheetApp._active = lb;
  S.webAppUrl = 'https://script.google.com/macros/s/AKfycbTEST_deployment_id_123456/exec';
  // the PI's workbook today: version 1.0 of the dual-practice survey installed through the Loader
  S.web = { github: OLD, calls: [] };
  S.ui.alerts.length = 0; LG('menuInstallUpdate()');
  ok(/version 1\.0/.test(S.props.INSTALLED), 'starting point: the dual-practice survey 1.0 installed');
  S.web.github = CODE;
  S.ui.alerts.length = 0; LG('menuInstallUpdate()');
  const VER = /VERSION: '([\d.]+)'/.exec(CODE)[1];
  ok(S.ui.alerts.some((a) => /Install update/.test(a.title) && a.msg.includes('version ' + VER + ': Version ' + VER)), 'install shows the version and the release note');
  ok(S.ui.alerts.some((a) => /Set up complete/.test(a.title) && /Nothing else is needed/.test(a.msg)), 'install runs setup and says nothing else is needed (link unchanged)');
  eq(JSON.parse(S.props.MENU_ITEMS).map((x) => x[0]), J('MENU_ITEMS').map((x) => x[0]), 'menu rebuilt from the new version');
  eq(S.props.MENU_NAME, 'Screen Time Survey', 'menu renamed');
  ok(/raw\.githubusercontent\.com\/IR1S-VIR1S\/dps-survey\/main\/script\/DPS_Survey\.gs/.test(S.web.calls[0].url), 'fetches the published script from the same address');
  eq(lb.getSheets().map((s) => s.getName()).sort(), ['CODEBOOK', 'DASHBOARD', 'DEBUG', 'LOG', 'REGISTER', 'RESPONSES', 'SCREENED_OUT'], 'the workbook now holds the screen time tabs');
  lctx.__b = JSON.stringify({ op: 'hello' });
  eq(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).system, 'STS', 'the same web app address now answers as the screen time survey');
  S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Already up to date/.test(S.ui.alerts.pop().title), 'second install: already up to date');
  S.web.github = 'function broken( {';
  S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Update not installed/.test(S.ui.alerts[0].title) && S.props.INSTALLED.includes('version ' + VER), 'a broken file changes nothing');
  S.user = 'other@x.org'; S.web.github = CODE; S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Not allowed/.test(S.ui.alerts[0].title), 'only the PI can install'); S.user = PI;
  S.ui.alerts.length = 0; LG('m2()'); ok(/Survey links|Not deployed/.test(S.ui.alerts.pop().title), 'menu slot runs the installed function');

  // ---------------------------------------------------------------- 7. automatic updates (hourly clock calls doGet)
  const clocks = () => S.triggers.filter((t) => t.fn === 'doGet' && t.kind === 'clock');
  eq([clocks().length, clocks()[0] && clocks()[0].hours, S.props.AUTO_UPDATE], [1, 1, 'on'], 'install sets one hourly clock; automatic updates ON by default');
  LG('m1()'); S.ui.alerts.length = 0; eq(clocks().length, 1, 'set-up again does not add a second clock');
  const tick = () => { LG('IMPL_ = null'); const n = S.web.calls.length; const r = LG("doGet({triggerUid: 'clock1'})"); LG('IMPL_ = null'); return { r, fetched: S.web.calls.length - n }; };
  const shaNow = () => S.props.CODE_SHA, respN = () => lb.getSheetByName('RESPONSES').getLastRow(), logs = () => rows2('LOG');
  const rows2 = (n) => { const v = lb.getSheetByName(n).getDataRange().getValues(); return v.slice(1).map((r) => Object.fromEntries(v[0].map((k, i) => [k, r[i]]))); };
  lctx.__b = JSON.stringify({ op: 'submit', rid: 'c'.repeat(16), dev: 'd'.repeat(32), secs: 500, a: { elig_month: 1, con_read: 1, con_agree: 1, con_withdraw: 1, con_publish: 1, p_name: 'Auto Test', p_phone: '03001112223', age: 30, gender: 1, marital: 1, program: 1, dept: 1, pgy: 1,
    cl1: 3, cl2: 3, cl3: 3, cl4: 3, cl5: 3, cl6: 3, cl7: 3, cl8: 3, cl9: 3, cl10: 3, cl11: 3, cl12: 3, cl13: 3, cl14: 3, ts1: 3, ts2: 3, ts3: 3, ts4: 3, ts5: 3, ts6: 3, ts7: 3, q1_total: 1, q2_nonacad: 1, q3_acad: 1, q4_bed: 1, q5a_dev_acad: 1, q5b_dev_total: 2, s5_study: 1, s5_phys: 1, s5_social: 1, s5_creative: 1, s5_other: 1 } });
  eq(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).ok, true, 'a response saved before the updates');
  const n0 = respN(), sha0 = shaNow();
  S.web.github = CODE; S.ui.alerts.length = 0;
  let t = tick();
  ok(t.fetched === 1 && shaNow() === sha0 && S.ui.alerts.length === 0, 'same version on GitHub: one quiet check, nothing installed');
  lctx.__b = JSON.stringify({ op: 'hello' });
  const bump = (v, extra) => CODE.replace("VERSION: '" + VER + "'", "VERSION: '" + v + "'").replace("const RELEASE_NOTE = '", "const RELEASE_NOTE = 'Version " + v + ": test change. ") + (extra || '');
  S.web.github = bump('9.1');
  t = tick();
  ok(shaNow() !== sha0 && /version 9\.1: Version 9\.1: test change.*automatic/.test(S.props.INSTALLED) && S.ui.alerts.length === 0, 'a higher version installs itself with no pop-up');
  eq(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).version, '9.1', 'the survey now answers as the new version');
  ok(S.props.PREV_SHA === sha0, 'the old version is kept for "PI: undo last update"');
  ok(logs().some((r) => r.event === 'automatic update' && /-> 9\.1: Version 9\.1: test change/.test(r.detail)), 'the install and its changes are written to LOG');
  ok(/updated automatically to 9\.1/.test(lb.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n')), 'the Dashboard shows the automatic update');
  eq(respN(), n0, 'responses untouched by the update');
  eq(clocks().length, 1, 'still one clock after the update');
  const sha1 = shaNow();
  S.web.github = bump('2.0'); tick(); ok(shaNow() === sha1, 'a lower version is never installed');
  S.web.github = 'function broken( {'; tick(); ok(shaNow() === sha1 && logs().some((r) => r.event === 'automatic update refused'), 'a broken file is refused and logged');
  S.web.github = bump('9.2').replace('function setupQuiet() { return setupCore_(); }', "function setupQuiet() { throw new Error('boom'); }");
  tick();
  ok(shaNow() === sha1 && S.props.INSTALLED.includes('9.1') && logs().some((r) => r.event === 'automatic update undone' && /boom/.test(r.detail)), 'a version that fails set-up is put back automatically');
  eq(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).version, '9.1', 'the survey keeps answering after a failed update');
  S.web.githubDown = true; S.web.github = bump('9.3'); tick(); ok(shaNow() === sha1, 'GitHub unreachable: nothing changes'); S.web.githubDown = false;
  S.web.githubCode = 404; tick(); ok(shaNow() === sha1, 'GitHub 404: nothing changes'); delete S.web.githubCode;
  ok(/^\{"ok":true,"system":"STS"/.test(LG('doGet({parameter:{}})').getContent()), 'an ordinary visit to the web app still answers');
  // switch off and on
  S.ui.alerts.length = 0; LG('IMPL_ = null');
  const autoSlot = JSON.parse(S.props.MENU_ITEMS).findIndex((x) => x[1] === 'menuAuto') + 1;
  ok(autoSlot > 0, 'menu has "PI: automatic updates on or off"');
  LG('m' + autoSlot + '()');
  eq([S.props.AUTO_UPDATE, clocks().length], ['off', 0], 'switching OFF removes the clock');
  t = tick(); ok(shaNow() === sha1 && t.fetched === 0, 'while OFF a clock call fetches nothing');
  S.user = 'other@x.org'; S.ui.alerts.length = 0; LG('m' + autoSlot + '()'); ok(/Not allowed/.test(S.ui.alerts.pop().title) && S.props.AUTO_UPDATE === 'off', 'only the PI can switch it'); S.user = PI;
  LG('m' + autoSlot + '()'); eq([S.props.AUTO_UPDATE, clocks().length], ['on', 1], 'switching ON makes the clock again');
  tick(); ok(/9\.3/.test(S.props.INSTALLED), 'and the waiting version installs at the next check');
  // the clock cannot be made (permission missing)
  const realNew = M.ScriptApp.newTrigger; M.ScriptApp.newTrigger = () => { throw new Error('Specified permissions are not sufficient to call ScriptApp.newTrigger'); };
  S.triggers.length = 0; LG('IMPL_ = null'); S.ui.alerts.length = 0; LG('m1()');
  ok(/Automatic updates: NOT RUNNING/.test(S.ui.alerts.pop().msg) && /NOT RUNNING/.test(lb.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n')), 'a missing permission is shown on set-up and the Dashboard');
  M.ScriptApp.newTrigger = realNew; S.ui.alerts.length = 0; LG('m1()'); ok(/Automatic updates: ON/.test(S.ui.alerts.pop().msg) && clocks().length === 1, 'after the permission is added, set-up makes the clock');
})();

// ================================================================ 8. a brand-new workbook: paste the Loader, install, deploy
(function freshBook() {
  const L = fs.readFileSync(path.join(ROOT, 'script', 'Loader.gs'), 'utf8');
  clearProps(); M.CacheService._store.clear(); S.triggers.length = 0;
  const fctx = vm.createContext(services()); S.ctx = fctx; S.run = (c) => vm.runInContext(c, fctx);
  vm.runInContext(L, fctx, { filename: 'Loader.gs' });
  const FG = (e) => vm.runInContext(e, fctx);
  const fb = M.SpreadsheetApp.create('PG Screen Time Survey'); M.SpreadsheetApp._active = fb;
  S.webAppUrl = null; S.ui.alerts.length = 0;
  FG('onOpen()');
  ok(S.menu.name === 'Screen Time Survey' && S.menu.items.join() === 'menuInstallUpdate', 'a new Sheet with only the Loader shows "Screen Time Survey > PI: install update"');
  S.web = { github: CODE, calls: [] };
  FG('menuInstallUpdate()');
  const msgs = S.ui.alerts.map((a) => a.title + ': ' + a.msg).join('\n');
  ok(/Set up complete/.test(msgs) && /Next: Deploy > New deployment > Web app/.test(msgs) && /Automatic updates: ON/.test(msgs) && !/TEST copy/.test(msgs), 'first install sets up a live (not TEST) workbook and says to deploy');
  eq(fb.getSheets().map((s) => s.getName()).sort(), ['CODEBOOK', 'DASHBOARD', 'DEBUG', 'LOG', 'REGISTER', 'RESPONSES', 'SCREENED_OUT'], 'the new Sheet gets the survey tabs');
  eq([S.props.LIVE, S.props.NAMES, S.props.AUTO_UPDATE, S.props.PI_EMAIL], ['on', 'on', 'on', PI], 'open, names on, automatic updates on, PI recorded');
  ok(S.triggers.filter((t) => t.fn === 'doGet').length === 1, 'hourly update clock made on first install');
  S.webAppUrl = 'https://script.google.com/macros/s/AKfycbNEW_deployment_id_987654/exec';
  S.ui.alerts.length = 0; FG('m2()');
  ok(/\?d=AKfycbNEW_deployment_id_987654\n/.test(S.ui.alerts.pop().msg), 'after deploying, the links menu gives the new link');
})();

console.log('\nscript tests: ' + pass + '/' + (pass + fail) + (fail ? '  FAILED' : '  all passed'));
process.exit(fail ? 1 : 0);
