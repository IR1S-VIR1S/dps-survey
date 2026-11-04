'use strict';
// Workbook tests: the real DPS_Survey.gs (and Loader.gs) in a Node sandbox with a simulated Google environment.
const fs = require('fs'), vm = require('vm'), path = require('path'), cp = require('child_process'), os = require('os');
const M = require('./mock');
const { S } = M;
const ROOT = path.join(__dirname, '..', '..');
const CODE = fs.readFileSync(path.join(ROOT, 'script', 'DPS_Survey.gs'), 'utf8');

let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } }
function eq(a, b, m) { ok(JSON.stringify(a) === JSON.stringify(b), m + '\n      expected ' + JSON.stringify(b) + '\n      got      ' + JSON.stringify(a)); }

class FakeDate extends Date { constructor(...a) { if (a.length === 0) super(S.now); else super(...a); } static now() { return S.now; } }
const services = () => ({ console, Date: FakeDate, SpreadsheetApp: M.SpreadsheetApp, DriveApp: M.DriveApp, Session: M.Session, PropertiesService: M.PropertiesService,
  LockService: M.LockService, ScriptApp: M.ScriptApp, UrlFetchApp: M.UrlFetchApp, Utilities: M.Utilities, MimeType: M.MimeType, ContentService: M.ContentService, CacheService: M.CacheService });
let ctx = vm.createContext(services());
S.ctx = ctx; S.run = (c) => vm.runInContext(c, ctx);
vm.runInContext(CODE, ctx, { filename: 'DPS_Survey.gs' });
const G = (e) => vm.runInContext(e, ctx);
const J = (e) => JSON.parse(JSON.stringify(G(e)));
const PI = 'dr.irfan@gmail.com';

// A complete, valid answer set (made-up data).
function full(over) {
  const a = { con_read: 1, con_agree: 1, con_withdraw: 1, con_publish: 1, age: 29, gender: 1, marital: 2, program: 2, specialty: 1, pgy: 3, hospital: '' };
  for (let i = 1; i <= 14; i++) a['cl' + i] = 2;
  for (let i = 1; i <= 7; i++) a['js' + i] = 3;
  a.cl1 = 3;
  Object.assign(a, { dp: 1, dp_hours: 15, dp_reason: 1, dp_income: 45000, dp_eff_fatigue: 1 });
  return Object.assign(a, over || {});
}
const V = (a, names, sec) => { ctx.__a = a; return J(`validate_(clean_(__a, {names:${!!names}}), {names:${!!names}}${sec ? ",'" + sec + "'" : ''})`); };
const C = (a, names) => { ctx.__a = a; return J(`clean_(__a, {names:${!!names}})`); };
const Dv = (a) => { ctx.__a = a; return J('derive_(clean_(__a, {}))'); };

// ================================================================ 1. questions, checks and totals
eq(G('FIELDS.filter(function(f){return f.type==="likert"&&f.sec==="s2";}).length'), 14, '14 clinical supervision items');
eq(G('FIELDS.filter(function(f){return f.type==="likert"&&f.sec==="s3";}).length'), 7, '7 job satisfaction items');
eq(G('LIKERT.map(function(x){return x[0];}).join("")'), '54321', 'scale 5 Very often to 1 Never, no "Don\'t know" option');
eq(G('CL_ITEMS[4]'), 'The clinical supervisors provide me with feedback on my strengths and weaknesses to ensure my professional development.', 'CL5 wording as Annexure A');
eq(G('JS_ITEMS[4]'), 'My PG-ship work makes me feel satisfied on my strengths and weaknesses to ensure my professional development.', 'JS5 kept word for word');
eq(V(full()), {}, 'a complete answer set has no problems');
eq(Object.keys(V({})).sort().slice(0, 4), ['age', 'cl1', 'cl10', 'cl11'], 'an empty form lists what is missing');
ok(V({}).con_read && V({}).con_publish, 'all four consent ticks are required');
ok(!('p_name' in V({}, false)), 'no name asked while the register is off');
ok('p_name' in V({}, true), 'name asked when the register is on');
ok(V(full({ p_name: 'A' }), true).p_name && !V(full({ p_name: 'Ayesha Khan' }), true).p_name && V(full({ p_name: '12345' }), true).p_name, 'name: 2 to 60 letters');
ok(!V(full({ p_name: "Sana O'Neil-Ali" }), true).p_name, 'name may hold an apostrophe and a hyphen');
eq(C(full({ p_name: 'Ayesha' }), false).p_name, undefined, 'a name sent while the register is off is dropped');
eq([V(full({ age: 21 })).age, V(full({ age: 22 })).age, V(full({ age: 45 })).age, V(full({ age: 46 })).age].map(Boolean), [true, false, false, true], 'age 22 to 45');
ok(V(full({ age: '29.5' })).age && V(full({ age: 'abc' })).age, 'age must be a whole number');
ok(V(full({ gender: 3 })).gender, 'a code not on the list is refused');
ok(V(full({ specialty: 9 })).specialty_other && !V(full({ specialty: 9, specialty_other: 'Pulmonology' })).specialty_other, 'Other specialty needs the text');
eq(C(full({ specialty: 1, specialty_other: 'left over' })).specialty_other, undefined, 'Other text dropped when the specialty is not Other');
ok(!V(full({ hospital: '' })).hospital, 'hospital name is optional');
ok(V(full({ hospital: 'x'.repeat(81) })).hospital, 'free text limited to 80 characters');
const no = full({ dp: 0 });
eq(V(no), {}, 'dp = No needs no dual practice details');
eq(['dp_hours', 'dp_reason', 'dp_income', 'dp_eff_fatigue', 'dp_eff_none'].map((k) => C(no)[k]), [undefined, undefined, undefined, undefined, undefined], 'dp = No drops hours, reason, income and effects left from an earlier Yes');
ok(V(full({ dp_hours: '' })).dp_hours && V(full({ dp_income: '' })).dp_income && V(full({ dp_reason: '' })).dp_reason, 'dp = Yes needs hours, reason and income');
ok(!V(full({ dp_hours: 120 })).dp_hours && !V(full({ dp_income: 5000000 })).dp_income, 'no upper limits on hours or income');
ok(V(full({ dp_hours: 0 })).dp_hours, 'hours at least 1');
ok(!V(full({ dp_income: '45,000' })).dp_income && C(full({ dp_income: '45,000' })).dp_income === 45000, 'income may be typed with commas');
ok(V(full({ dp_eff_fatigue: 0 })).dp_eff, 'at least one effect');
ok(V(full({ dp_eff_none: 1 })).dp_eff && !V(full({ dp_eff_fatigue: 0, dp_eff_none: 1 })).dp_eff, '"No impact" stands alone');
ok(V(full({ dp_eff_other: 1 })).dp_eff_other_txt && !V(full({ dp_eff_other: 1, dp_eff_other_txt: 'Less sleep' })).dp_eff_other_txt, 'Other effect needs the text');
ok(V(full({ dp_reason: 9 })).dp_reason_other, 'Other reason needs the text');
eq(Object.keys(V(full({ age: '' }), false, 's1'))[0], 'age', 'a section check sees only its own fields');
eq(Object.keys(V(full({ age: '' }), false, 's2')).length, 0, 'other sections are not checked early');
// totals and printed cut-offs
const lik = (cl, js) => { const a = full(); for (let i = 1; i <= 14; i++) a['cl' + i] = cl[i - 1]; for (let i = 1; i <= 7; i++) a['js' + i] = js[i - 1]; return a; };
eq(Dv(lik(Array(14).fill(1), Array(7).fill(1))).cl_total, 14, 'clinical learning minimum 14');
eq(Dv(lik(Array(14).fill(5), Array(7).fill(5))).js_total, 35, 'job satisfaction maximum 35');
eq([Dv(lik([2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1], Array(7).fill(1))).cl_total, Dv(lik([2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1], Array(7).fill(1))).cl_cat], [23, 0], 'clinical learning 23 = inadequate');
eq(Dv(lik([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1], Array(7).fill(1))).cl_cat, 1, 'clinical learning 24 = adequate');
eq([Dv(lik(Array(14).fill(3), [2, 2, 2, 2, 2, 1, 1])).js_total, Dv(lik(Array(14).fill(3), [2, 2, 2, 2, 2, 1, 1])).js_cat], [12, 0], 'job satisfaction 12 = dissatisfied');
eq(Dv(lik(Array(14).fill(3), [2, 2, 2, 2, 2, 2, 1])).js_cat, 1, 'job satisfaction 13 = satisfied');
eq([9, 10, 19, 20, 29, 30, 80].map((h) => G('hoursBand_(' + h + ')')), [1, 2, 2, 3, 3, 4, 4], 'hours bands: under 10, 10 to 19, 20 to 29, 30 or more');
eq([0, 19999, 20000, 49999, 50000, 99999, 100000].map((p) => G('incomeBand_(' + p + ')')), [1, 1, 2, 2, 3, 3, 4], 'income bands without overlap');
eq([Dv(no).dp_hours_band, Dv(no).dp_income_band], ['', ''], 'no bands when dp = No');
eq(Dv(full({ cl5: '' })).cl_total, '', 'no total when an item is missing');

// ================================================================ 2. setup
S.user = PI; S.now = Date.UTC(2026, 10, 4, 6, 0, 0);
const book = M.SpreadsheetApp.create('DPS Survey TEST'); M.SpreadsheetApp._active = book;
G('setup()');
const tabs = book.getSheets().map((s) => s.getName());
eq(tabs.sort(), ['CODEBOOK', 'DASHBOARD', 'LOG', 'REGISTER', 'RESPONSES'], 'setup makes the five tabs and removes the blank one');
eq([S.props.PI_EMAIL, S.props.LIVE, S.props.NAMES, S.props.SCHEMA_VER], [PI, 'on', 'off', '1'], 'PI recorded, survey open, name register off');
ok(book.getSheetByName('REGISTER').isSheetHidden(), 'register tab hidden');
ok(book.getProtections('SHEET').some((p) => p.sheet.getName() === 'REGISTER' && p.getEditors().map((u) => u.getEmail()).join() === PI), 'register protected: owner only');
ok(/Set up complete/.test(S.ui.alerts.pop().title), 'setup says complete');
const head = (n) => book.getSheetByName(n).getRange(1, 1, 1, book.getSheetByName(n).getLastColumn()).getValues()[0];
ok(head('RESPONSES').indexOf('p_name') < 0 && head('RESPONSES').indexOf('con_read') < 0, 'answers tab has no name or consent columns');
ok(head('REGISTER').indexOf('p_name') > 0, 'register tab holds the name column');
eq(head('RESPONSES').filter((h) => /^(cl|js)\d+$/.test(h)).length, 21, '21 rating columns');
G('setup()'); S.ui.alerts.pop();
eq(head('RESPONSES').length, G('R_HEAD.length'), 'setup twice adds nothing');
S.user = 'other@x.org'; G('setup()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'another account cannot run setup'); S.user = PI;

// ================================================================ 3. the survey page's requests
const call = (o) => { ctx.__b = JSON.stringify(o); return JSON.parse(G('doPost({postData:{contents:__b}})').getContent()); };
const rid = (n) => 'a' + String(n).padStart(15, '0');
const dev = (n) => 'b' + String(n).padStart(31, '0');
const rows = (n) => { const sh = book.getSheetByName(n); const v = sh.getDataRange().getValues(); return v.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(v[0].map((k, i) => [k, r[i]]))); };
eq(call({ op: 'hello' }), { ok: true, system: 'DPS', version: '1.0', live: true, names: false, test: true }, 'hello reports open, names off, TEST copy');
eq(call({ x: 1 }).code, 'bad', 'unknown request refused');
let r1 = call({ op: 'submit', rid: rid(1), dev: dev(1), a: full(), secs: 420, build: 'abc' });
eq([r1.ok, r1.id], [true, 'DPS-0001'], 'first response numbered DPS-0001');
const resp = rows('RESPONSES');
eq([resp.length, resp[0].age, resp[0].cl_total, resp[0].js_total, resp[0].dp_hours_band, resp[0].dp_income_band, resp[0].dp_eff_fatigue, resp[0].dp_eff_none, resp[0].flag_fast], [1, 29, 29, 21, 2, 2, 1, 0, 0], 'answers, totals, bands and effect ticks saved');
ok(resp[0].device !== dev(1) && String(resp[0].device).length === 16, 'phone id stored only as a hash');
eq(rows('REGISTER').map((r) => [r.response_id, r.con_read, r.con_publish, r.p_name]), [['DPS-0001', 1, 1, '']], 'consent ticks in the register, no name while off');
eq(call({ op: 'submit', rid: rid(1), dev: dev(1), a: full(), secs: 420 }), { ok: true, id: 'DPS-0001', again: true }, 'a repeated send (same request) is not saved twice');
eq(rows('RESPONSES').length, 1, 'still one row after the repeat');
eq(call({ op: 'submit', rid: rid(2), dev: dev(1), a: full(), secs: 400 }).code, 'already', 'the same phone cannot answer twice');
const bad = call({ op: 'submit', rid: rid(3), dev: dev(3), a: full({ age: 50, dp_hours: '' }), secs: 400 });
eq([bad.code, Object.keys(bad.errors).sort()], ['invalid', ['age', 'dp_hours']], 'the workbook repeats the page checks');
eq(call({ op: 'submit', rid: 'zz', dev: dev(3), a: full() }).code, 'bad', 'a malformed request id is refused');
const r2 = call({ op: 'submit', rid: rid(4), dev: dev(4), a: full({ dp: 0, dp_hours: 99 }), secs: 100 });
const row2 = rows('RESPONSES')[1];
eq([r2.id, row2.dp, row2.dp_hours, row2.dp_hours_band, row2.flag_fast, row2.flag_straight], ['DPS-0002', 0, '', '', 1, 0], 'dp = No saves no hours; under 3 minutes is flagged');
const straight = full(); for (let i = 1; i <= 14; i++) straight['cl' + i] = 4; for (let i = 1; i <= 7; i++) straight['js' + i] = 4;
call({ op: 'submit', rid: rid(5), dev: dev(5), a: straight, secs: 600 });
eq(rows('RESPONSES')[2].flag_straight, 1, 'same answer to all 21 items is flagged');
// names on
S.ui.answers = [{ text: '' }]; G('menuNames()'); ok(/Not changed/.test(S.ui.alerts.pop().title) && S.props.NAMES === 'off', 'name register needs a typed reference to switch on');
S.ui.answers = [{ text: 'ERC-TEST-1' }]; G('menuNames()'); S.ui.alerts.pop();
eq([S.props.NAMES, S.props.ETHICS_REF], ['on', 'ERC-TEST-1'], 'name register on, reference kept');
eq(call({ op: 'hello' }).names, true, 'hello tells the page to ask the name');
eq(Object.keys(call({ op: 'submit', rid: rid(6), dev: dev(6), a: full(), secs: 500 }).errors), ['p_name'], 'with the register on, a missing name is refused');
eq(call({ op: 'submit', rid: rid(7), dev: dev(7), a: full({ p_name: '  Ayesha   Khan ' }), secs: 500 }).id, 'DPS-0004', 'response with a name saved');
eq(rows('REGISTER')[3].p_name, 'Ayesha Khan', 'name kept tidy in the register');
ok(!JSON.stringify(rows('RESPONSES')).includes('Ayesha'), 'the name never reaches the answers tab');
ok(!JSON.stringify(rows('LOG')).includes('Ayesha') && !JSON.stringify(rows('LOG')).includes('45000'), 'the log holds events, never answers or names');
call({ op: 'submit', rid: rid(8), dev: dev(8), a: full({ p_name: 'ayesha khan' }), secs: 500 });
call({ op: 'submit', rid: rid(10), dev: dev(10), a: full({ p_name: 'Zara', specialty: 9, specialty_other: '=HYPERLINK("http://x")' }), secs: 500 });
eq(rows('RESPONSES')[5].specialty_other, '=HYPERLINK("http://x")', 'typed text that looks like a formula is stored as plain text');
book.getSheetByName('RESPONSES').deleteRow(7); book.getSheetByName('REGISTER').deleteRow(7); G('refresh_()');
// dashboard
const dash = book.getSheetByName('DASHBOARD').getDataRange().getValues().map((r) => r.join(' | ')).join('\n');
ok(/Responses received \| 5 of 244/.test(dash), 'dashboard counts responses against 244');
ok(/Dual practice: Yes \| 4 \(80%\)/.test(dash), 'dashboard shows dual practice prevalence');
ok(/DPS-0002 \| Finished in 100 seconds/.test(dash) && /DPS-0003 \| All 21 rating items/.test(dash) && /DPS-0005 \| Same name as DPS-0004/.test(dash), 'dashboard lists fast, straight-line and same-name flags');
ok(/Name register \| ON \(ERC-TEST-1\)/.test(dash), 'dashboard shows the register switch and reference');
// closed
S.ui.alerts.length = 0; G('menuLive()'); eq(S.props.LIVE, 'off', 'survey closed from the menu');
eq(call({ op: 'submit', rid: rid(9), dev: dev(9), a: full({ p_name: 'Bilal' }) }).code, 'closed', 'a closed survey refuses answers');
G('menuLive()'); eq(S.props.LIVE, 'on', 'survey opened again');
S.props.SCHEMA_VER = '0'; eq(call({ op: 'hello' }).code, 'setup', 'a workbook not yet set up for this version refuses everything'); S.props.SCHEMA_VER = '1';

// ================================================================ 4. link, export, erase
S.webAppUrl = null; G('menuLink()'); ok(/Not deployed/.test(S.ui.alerts.pop().title), 'link menu explains deploying first');
S.webAppUrl = 'https://script.google.com/macros/s/AKfycbTEST_deployment_id_123456/exec'; G('menuLink()');
const linkMsg = S.ui.alerts.pop().msg;
ok(linkMsg.includes('https://ir1s-vir1s.github.io/dps-survey/?d=AKfycbTEST_deployment_id_123456') && linkMsg.includes('&poster=1') && /TEST copy/.test(linkMsg), 'link menu gives the survey link and the poster link');
G('menuExport()');
ok(/5 responses exported/.test(S.ui.alerts.pop().msg), 'export done');
const folder = [...S.files.values()].filter((f) => f.constructor.name === 'DFolder' && /^DPS export/.test(f.name)).pop();
const file = (n) => folder.children().filter((f) => f.name === n)[0].getContent();
const csv = file('DPS_data.csv'), sps = file('DPS_syntax.sps'), cb = file('DPS_codebook.csv');
const hdr = csv.split('\r\n')[0].split(',');
ok(hdr[0] === 'response_id' && hdr.indexOf('device') < 0 && hdr.indexOf('rid') < 0 && hdr.indexOf('p_name') < 0, 'export has no phone id, request id or name');
ok(!csv.includes('Ayesha'), 'no names anywhere in the export');
eq(csv.trim().split('\r\n').length, 6, 'export has a header and five rows');
ok(/VALUE LABELS/.test(sps) && /cl_cat 0 'Inadequate \(14 to 23\)' 1 'Adequate \(24 to 70\)'/.test(sps) && /dp_eff_none 0 'Not chosen' 1 'Chosen'/.test(sps), 'syntax has value labels for codes, cut-offs and effect ticks');
ok(cb.split('\r\n').length > 40 && /cl_total/.test(cb), 'codebook written');
// PSPP reads the export the way SPSS will (PSPP is not IBM SPSS)
const pspp = cp.spawnSync('which', ['pspp']).status === 0;
if (pspp) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dps-'));
  fs.writeFileSync(path.join(dir, 'DPS_data.csv'), csv);
  fs.writeFileSync(path.join(dir, 'DPS_syntax.sps'), sps.replace("CD 'C:/DPS'.", "CD '" + dir + "'.") + "\r\nFREQUENCIES VARIABLES=dp cl_cat.\r\nDESCRIPTIVES VARIABLES=cl_total js_total dp_income.\r\nSAVE TRANSLATE /OUTFILE='back.csv' /TYPE=CSV /FIELDNAMES /REPLACE.\r\n");
  if (process.env.KEEP) console.log('pspp dir', dir);
  const run = cp.spawnSync('pspp', ['-o', path.join(dir, 'out.txt'), path.join(dir, 'DPS_syntax.sps')], { cwd: dir, encoding: 'utf8' });
  const out = fs.existsSync(path.join(dir, 'out.txt')) ? fs.readFileSync(path.join(dir, 'out.txt'), 'utf8') : '';
  ok(run.status === 0 && !/error/i.test(out + run.stderr), 'PSPP runs the syntax without errors' + (run.status ? ': ' + (run.stderr || out).slice(0, 400) : ''));
  ok(fs.existsSync(path.join(dir, 'DPS_data.sav')), 'PSPP saves the .sav file');
  ok(/Inadequate \(14 to 23\)|Adequate \(24 to 70\)/.test(out) && /Yes/.test(out), 'PSPP shows the value labels');
  const back = fs.existsSync(path.join(dir, 'back.csv')) ? fs.readFileSync(path.join(dir, 'back.csv'), 'utf8').trim().split(/\r?\n/) : [];
  eq(back.length, 6, 'PSPP reads all five cases back');
  ok(/45000/.test(out) || /45000/.test(back.join('\n')), 'income read as a number');
} else console.log('NOTE: PSPP not installed, export not run through PSPP');
S.ui.answers = [{ text: 'erase' }]; G('menuErase()'); ok(/Nothing erased/.test(S.ui.alerts.pop().title) && rows('RESPONSES').length === 5, 'erase needs ERASE typed exactly');
const files0 = S.files.size;
S.ui.answers = [{ text: 'ERASE' }]; G('menuErase()'); const er = S.ui.alerts.pop();
ok(/Erased/.test(er.title) && rows('RESPONSES').length === 0 && rows('REGISTER').length === 0, 'erase clears answers and register');
const copy = [...S.files.values()].filter((f) => f.ss && /backup before erase/.test(f.name))[0];
ok(copy && S.files.size > files0 && copy.ss.getSheetByName('RESPONSES').getLastRow() === 6, 'a full backup copy with every row is made first');
eq(call({ op: 'submit', rid: rid(20), dev: dev(20), a: full({ p_name: 'Bilal Ahmad' }), secs: 500 }).id, 'DPS-0001', 'numbering starts again after an erase');
S.user = 'other@x.org'; G('menuExport()'); ok(/Not allowed/.test(S.ui.alerts.pop().title), 'only the PI can export'); S.user = PI;

// ================================================================ 5. the Loader (install from GitHub, undo, refusals)
(function loaderTests() {
  const L = fs.readFileSync(path.join(ROOT, 'script', 'Loader.gs'), 'utf8');
  for (const k of Object.keys(S.props)) delete S.props[k];
  M.CacheService._store.clear();
  const lctx = vm.createContext(services());
  S.ctx = lctx; S.run = (c) => vm.runInContext(c, lctx);
  vm.runInContext(L, lctx, { filename: 'Loader.gs' });
  const LG = (e) => vm.runInContext(e, lctx);
  const lb = M.SpreadsheetApp.create('DPS Survey'); M.SpreadsheetApp._active = lb;
  S.web = { github: CODE };
  LG('onOpen()'); eq(S.menu.items, ['menuInstallUpdate'], 'before install the menu offers only the update');
  S.ui.alerts.length = 0; LG('menuInstallUpdate()');
  ok(S.ui.alerts.some((a) => /Install update/.test(a.title) && /version 1\.0: first version/.test(a.msg)), 'install shows version and release note');
  ok(S.ui.alerts.some((a) => /Set up complete/.test(a.title)), 'install runs setup');
  eq(S.menu.items.slice(0, 7), ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'], 'menu built from the installed version');
  ok(/raw\.githubusercontent\.com\/IR1S-VIR1S\/dps-survey\/main\/script\/DPS_Survey\.gs/.test(S.web.calls[0].url), 'fetches the published script');
  lctx.__b = JSON.stringify({ op: 'hello' });
  eq(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).live, true, 'the web app answers through the loader');
  S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Already up to date/.test(S.ui.alerts.pop().title), 'second install: already up to date');
  S.web.github = CODE.replace("VERSION: '1.0'", "VERSION: '1.1'").replace("first version:", "test change:");
  S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(S.props.INSTALLED.indexOf('1.1') === 8, 'a new version installs');
  S.ui.alerts.length = 0; LG('menuUndoUpdate()'); ok(S.props.INSTALLED.indexOf('version 1.0') === 0, 'undo goes back to 1.0');
  S.web.github = 'function broken( {';
  S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Update not installed/.test(S.ui.alerts[0].title) && S.props.INSTALLED.indexOf('version 1.0') === 0, 'a broken file changes nothing');
  S.web.githubDown = true; S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Update not installed/.test(S.ui.alerts[0].title), 'GitHub down: nothing changes'); S.web.githubDown = false;
  lctx.__b = JSON.stringify({ op: 'hello' }); ok(JSON.parse(LG('doPost({postData:{contents:__b}})').getContent()).ok, 'normal use works with GitHub down');
  S.user = 'other@x.org'; S.web.github = CODE; S.ui.alerts.length = 0; LG('menuInstallUpdate()'); ok(/Not allowed/.test(S.ui.alerts[0].title), 'only the PI can install'); S.user = PI;
  LG('m2()'); ok(/Dashboard updated/.test(S.ui.alerts.pop().title), 'menu slot runs the installed function');
})();

console.log('\nscript tests: ' + pass + '/' + (pass + fail) + (fail ? '  FAILED' : '  all passed'));
process.exit(fail ? 1 : 0);
