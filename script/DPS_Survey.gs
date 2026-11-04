/**
 * DUAL PRACTICE PG SURVEY (DPS). One script for the workbook and the survey page.
 *
 * Study: Dual Practice and Its Effects on Clinical Training Quality: a cross-sectional study at a tertiary care
 * hospital in Punjab, Pakistan. PI: Dr Muhammad Irfan Alam. Instrument: Annexure A of the synopsis (MIES items
 * adapted by Zhao et al. 2023), with the PI's decisions of 4 Nov 2026 (see STUDY-SPEC.md).
 *
 * The block from "const CFG" down to the GOOGLE SERVICES marker is copied into the survey page (logic.js) by
 * dev/build.js, so the page and the workbook check answers with the same code. Keep that block free of Google calls.
 */

const CFG = {
  VERSION: '1.0',
  SCHEMA_VER: 1,
  MENU: 'DP Survey',
  SYSTEM: 'DPS',
  ID_PREFIX: 'DPS-',
  ID_DIGITS: 4,
  TARGET: 244,
  AGE_MIN: 22,
  AGE_MAX: 45,
  FAST_SECONDS: 180,
  TEXT_MAX: 80,
  TITLE: 'Dual Practice and Its Effects on Clinical Training Quality',
  INSTITUTION: 'Lahore General Hospital, Lahore',
  PI_NAME: 'Dr Muhammad Irfan Alam',
  CONTACT: 'Dr.Irfan@gmail.com',
  MINUTES: 10,
  APP_URL: 'https://ir1s-vir1s.github.io/dps-survey/'
};

const STEM = 'During your PG-ship year, how often do you experience these feelings or thoughts?';
const LIKERT = [[5, 'Very often'], [4, 'Often'], [3, 'Sometimes'], [2, 'Rarely'], [1, 'Never']];

// Item wording exactly as Annexure A (pilot vetted).
const CL_ITEMS = [
  'My clinical supervisors are enthusiastic about teaching and supervision.',
  'The clinical supervisors provide me with regular feedback.',
  'My clinical supervisors are accessible for teaching and supervision.',
  'My clinical supervisors have good mentoring skills.',
  'The clinical supervisors provide me with feedback on my strengths and weaknesses to ensure my professional development.',
  'My clinical supervisors have good communication skills.',
  'I have enough clinical learning opportunities for my needs during the PG-ship period.',
  'I have good clinical supervision at all times during my PG-ship.',
  'My clinical supervisors encourage me to be an independent learner.',
  'My clinical supervisors have set clear expectations',
  'I am able to participate actively in educational sessions (e.g. continuing medical educations) during my PG-ship.',
  'I have opportunities to acquire the appropriate practical procedures for clinical practice during my PG-ship.',
  'I have access to educational sessions and programmes that are relevant to my needs during my PG-ship.',
  'My clinical supervisors promote an atmosphere of mutual respect.'
];
const JS_ITEMS = [
  'I am proud of what I can do to help as a medical PG.',
  'I believe I can make a difference through my work.',
  'I believe that I am a success as a medical PG.',
  'I am happy that I chose to do this work.',
  'My PG-ship work makes me feel satisfied on my strengths and weaknesses to ensure my professional development.',
  'My ability to keep up with clinical techniques and protocols makes me feel pleased.',
  'My PG-ship experience met my expectation.'
];

const SECTIONS = [
  { id: 'consent', title: 'Information and consent' },
  { id: 's1', title: 'Section 1: About you' },
  { id: 's2', title: 'Section 2: Clinical supervision quality', stem: STEM, note: '1 = Never, 5 = Very often' },
  { id: 's3', title: 'Section 3: Job satisfaction', stem: STEM, note: '1 = Never, 5 = Very often' },
  { id: 's4', title: 'Section 4: Dual practice / moonlighting / double job' }
];

// Consent statements, as Annexure B section 6.
const CONSENT = [
  ['con_read', 'I have read and understood the information provided.'],
  ['con_agree', 'I voluntarily agree to participate in this study.'],
  ['con_withdraw', 'I understand that I can withdraw at any time without consequences.'],
  ['con_publish', 'I give permission for my anonymised data to be used in research publications.']
];

const yes_ = function (a, k) { return String(a[k]) === '1'; };
const FIELDS = [].concat(
  CONSENT.map(function (c) { return { key: c[0], sec: 'consent', label: c[1], type: 'tick', store: 'register' }; }),
  [{ key: 'p_name', sec: 'consent', label: 'Your name', type: 'name', store: 'register', show: function (a, ctx) { return !!(ctx && ctx.names); },
    hint: 'Kept in a separate, locked register. It never appears with your answers.' }],
  [
    { key: 'age', sec: 's1', label: 'Age (years)', type: 'int', min: CFG.AGE_MIN, max: CFG.AGE_MAX },
    { key: 'gender', sec: 's1', label: 'Gender', type: 'one', codes: [[1, 'Male'], [2, 'Female']] },
    { key: 'marital', sec: 's1', label: 'Marital status', type: 'one', codes: [[1, 'Single'], [2, 'Married']] },
    { key: 'program', sec: 's1', label: 'Current residency programme', type: 'one', codes: [[1, 'MD/MS'], [2, 'FCPS'], [3, 'Clinical Diploma']] },
    { key: 'specialty', sec: 's1', label: 'Postgraduation specialty', type: 'one', codes: [[1, 'Internal Medicine'], [2, 'Surgery'], [3, 'Paediatrics'], [4, 'Obstetrics/Gynaecology'], [9, 'Other']] },
    { key: 'specialty_other', sec: 's1', label: 'Other specialty (please specify)', type: 'text', show: function (a) { return String(a.specialty) === '9'; } },
    { key: 'pgy', sec: 's1', label: 'Year of residency', type: 'one', codes: [[1, 'PGY-1'], [2, 'PGY-2'], [3, 'PGY-3'], [4, 'PGY-4'], [5, 'PGY-5']] },
    { key: 'hospital', sec: 's1', label: 'Hospital name (optional)', type: 'text', opt: true }
  ],
  CL_ITEMS.map(function (t, i) { return { key: 'cl' + (i + 1), sec: 's2', n: i + 1, label: t, type: 'likert', codes: LIKERT }; }),
  JS_ITEMS.map(function (t, i) { return { key: 'js' + (i + 1), sec: 's3', n: i + 1, label: t, type: 'likert', codes: LIKERT }; }),
  [
    { key: 'dp', sec: 's4', label: 'Do you engage in moonlighting (private practice / locum work)?', type: 'one', codes: [[1, 'Yes'], [0, 'No']],
      hint: 'If No, you can send the survey straight away.' },
    { key: 'dp_hours', sec: 's4', label: 'Average hours spent moonlighting per week', type: 'int', min: 1, unit: 'hours a week', show: function (a) { return yes_(a, 'dp'); } },
    { key: 'dp_reason', sec: 's4', label: 'Primary reason for moonlighting / dual practice', type: 'one',
      codes: [[1, 'Financial need'], [2, 'Skill development'], [3, 'Career networking'], [4, 'Clinic owner'], [9, 'Other']], show: function (a) { return yes_(a, 'dp'); } },
    { key: 'dp_reason_other', sec: 's4', label: 'Other reason (please specify)', type: 'text', show: function (a) { return yes_(a, 'dp') && String(a.dp_reason) === '9'; } },
    { key: 'dp_income', sec: 's4', label: 'Estimated monthly income from dual practice (PKR)', type: 'int', min: 0, unit: 'PKR a month', show: function (a) { return yes_(a, 'dp'); } },
    { key: 'dp_eff', sec: 's4', label: 'How does moonlighting affect your residency duties? You may choose more than one.', type: 'many', alone: 'dp_eff_none',
      items: [['dp_eff_focus', 'Improves focus'], ['dp_eff_none', 'No impact'], ['dp_eff_fatigue', 'Causes fatigue/stress'], ['dp_eff_hinder', 'Hinders learning'], ['dp_eff_other', 'Other']],
      show: function (a) { return yes_(a, 'dp'); } },
    { key: 'dp_eff_other_txt', sec: 's4', label: 'Other effect (please specify)', type: 'text', show: function (a) { return yes_(a, 'dp') && yes_(a, 'dp_eff_other'); } }
  ]
);

// Values the workbook works out; never typed.
const DERIVED = [
  { key: 'cl_total', label: 'Clinical learning total (14 to 70)' },
  { key: 'cl_cat', label: 'Clinical learning category (printed cut-off)', codes: [[0, 'Inadequate (14 to 23)'], [1, 'Adequate (24 to 70)']] },
  { key: 'js_total', label: 'Job satisfaction total (7 to 35)' },
  { key: 'js_cat', label: 'Job satisfaction category (printed cut-off)', codes: [[0, 'Dissatisfied (7 to 12)'], [1, 'Satisfied (13 to 35)']] },
  { key: 'dp_hours_band', label: 'Dual practice hours a week, band', codes: [[1, 'Under 10'], [2, '10 to 19'], [3, '20 to 29'], [4, '30 or more']] },
  { key: 'dp_income_band', label: 'Dual practice monthly income, band (PKR)', codes: [[1, 'Under 20,000'], [2, '20,000 to 49,999'], [3, '50,000 to 99,999'], [4, '100,000 or more']] }
];

function fieldOf_(key) { for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i]; return null; }
function shown_(f, a, ctx) { return !f.show || !!f.show(a, ctx); }
function blank_(v) { return v === undefined || v === null || String(v).trim() === ''; }
function hasCode_(f, v) { for (var i = 0; i < f.codes.length; i++) if (String(f.codes[i][0]) === String(v)) return true; return false; }
// The keys one field stores: a "many" field stores one 0/1 key per choice.
function keysOf_(f) { return f.type === 'many' ? f.items.map(function (x) { return x[0]; }) : [f.key]; }

// Keeps only what a visible field may hold, in clean types. Hidden fields are dropped, so a "No" to dual practice
// can never carry hours or income left over from an earlier "Yes".
function clean_(a, ctx) {
  a = a || {};
  var out = {};
  FIELDS.forEach(function (f) {
    if (f.type === 'many') { f.items.forEach(function (x) { out[x[0]] = String(a[x[0]]) === '1' ? 1 : 0; }); return; }
    var v = a[f.key];
    if (blank_(v)) return;
    if (f.type === 'tick') { if (String(v) === '1' || v === true) out[f.key] = 1; return; }
    if (f.type === 'text' || f.type === 'name') { out[f.key] = String(v).replace(/\s+/g, ' ').trim(); return; }
    var s = String(v).trim().replace(/,/g, '');
    out[f.key] = /^-?\d+$/.test(s) ? Number(s) : s;
  });
  FIELDS.forEach(function (f) { if (!shown_(f, out, ctx)) keysOf_(f).forEach(function (k) { delete out[k]; }); });
  return out;
}

// One message per field that needs fixing; keys limited to the given section when sec is set.
function validate_(a, ctx, sec) {
  var e = {};
  FIELDS.forEach(function (f) {
    if (sec && f.sec !== sec) return;
    if (!shown_(f, a, ctx)) return;
    var v = a[f.key];
    if (f.type === 'many') {
      var on = f.items.filter(function (x) { return String(a[x[0]]) === '1'; }).map(function (x) { return x[0]; });
      if (!on.length) e[f.key] = 'Choose at least one.';
      else if (f.alone && on.indexOf(f.alone) >= 0 && on.length > 1) e[f.key] = '"No impact" cannot be chosen with another effect.';
      return;
    }
    if (blank_(v)) { if (!f.opt) e[f.key] = f.type === 'tick' ? 'Tick to agree, or close this page if you do not wish to take part.' : f.type === 'likert' || f.type === 'one' ? 'Choose one.' : 'Please fill this in.'; return; }
    var s = String(v).trim();
    if (f.type === 'tick') { if (s !== '1' && s !== 'true') e[f.key] = 'Tick to agree.'; return; }
    if (f.type === 'name') { if (!/^[\p{L}][\p{L} .'-]{1,59}$/u.test(s)) e[f.key] = 'Write your name in letters (2 to 60).'; return; }
    if (f.type === 'text') { if (s.length > CFG.TEXT_MAX) e[f.key] = 'Keep it to ' + CFG.TEXT_MAX + ' characters.'; return; }
    if (f.type === 'int') {
      var t = s.replace(/,/g, '');
      if (!/^\d+$/.test(t) || !Number.isSafeInteger(Number(t))) { e[f.key] = 'Whole number only.'; return; }
      var n = Number(t);
      if (f.min !== undefined && n < f.min) e[f.key] = f.max !== undefined ? 'Between ' + f.min + ' and ' + f.max + '.' : 'At least ' + f.min + '.';
      else if (f.max !== undefined && n > f.max) e[f.key] = 'Between ' + f.min + ' and ' + f.max + '.';
      return;
    }
    if ((f.type === 'one' || f.type === 'likert') && !hasCode_(f, s)) e[f.key] = 'Choose one of the options.';
  });
  return e;
}

function sum_(a, prefix, n) {
  var t = 0;
  for (var i = 1; i <= n; i++) { var v = Number(a[prefix + i]); if (!(v >= 1 && v <= 5) || Math.floor(v) !== v) return ''; t += v; }
  return t;
}
function hoursBand_(h) { h = Number(h); return h < 10 ? 1 : h < 20 ? 2 : h < 30 ? 3 : 4; }
function incomeBand_(p) { p = Number(p); return p < 20000 ? 1 : p < 50000 ? 2 : p < 100000 ? 3 : 4; }
// Totals and the printed cut-offs (synopsis, operational definitions); bands only for dual practitioners.
function derive_(a) {
  var cl = sum_(a, 'cl', CL_ITEMS.length), js = sum_(a, 'js', JS_ITEMS.length), dp = String(a.dp) === '1';
  return {
    cl_total: cl, cl_cat: cl === '' ? '' : (cl <= 23 ? 0 : 1),
    js_total: js, js_cat: js === '' ? '' : (js <= 12 ? 0 : 1),
    dp_hours_band: dp && !blank_(a.dp_hours) ? hoursBand_(a.dp_hours) : '',
    dp_income_band: dp && !blank_(a.dp_income) ? incomeBand_(a.dp_income) : ''
  };
}
function sectionKeys_(sec) { var out = []; FIELDS.forEach(function (f) { if (f.sec === sec) out = out.concat(keysOf_(f)); }); return out; }

// ======================================================================================================
//  GOOGLE SERVICES (workbook side only; never copied into the survey page)
// ======================================================================================================

const TABS = { R: 'RESPONSES', G: 'REGISTER', C: 'CODEBOOK', D: 'DASHBOARD', L: 'LOG' };
const DATA_KEYS = (function () { var k = []; FIELDS.forEach(function (f) { if (f.store !== 'register') k = k.concat(keysOf_(f)); }); return k; })();
const R_HEAD = ['response_id', 'submitted_at', 'duration_sec', 'device', 'rid', 'build'].concat(DATA_KEYS).concat(DERIVED.map(function (d) { return d.key; })).concat(['flag_fast', 'flag_straight']);
const G_HEAD = ['response_id', 'consent_at'].concat(CONSENT.map(function (c) { return c[0]; })).concat(['p_name']);
const C_HEAD = ['variable', 'label', 'type', 'codes', 'shown_when', 'source'];
const L_HEAD = ['time', 'event', 'detail', 'by'];
const TZ = 'Asia/Karachi';
const MENU_ITEMS = [
  ['PI: set up or repair', 'setup'],
  ['PI: refresh the dashboard', 'menuRefresh'],
  ['PI: survey link and QR poster', 'menuLink'],
  ['PI: export for SPSS', 'menuExport'],
  ['PI: open or close the survey', 'menuLive'],
  ['PI: name register on or off', 'menuNames'],
  ['PI: erase all test responses', 'menuErase']
];
const RELEASE_NOTE = 'first version: consent, four sections from Annexure A, totals and printed cut-offs, flags, dashboard, SPSS export, name register switch';
function exports_() {
  return { VERSION: CFG.VERSION, RELEASE_NOTE: RELEASE_NOTE, SCHEMA_VER: CFG.SCHEMA_VER, MENU: CFG.MENU, MENU_ITEMS: MENU_ITEMS,
    setup: setup, doPost: doPost, doGet: doGet, menuRefresh: menuRefresh, menuLink: menuLink, menuExport: menuExport,
    menuLive: menuLive, menuNames: menuNames, menuErase: menuErase, onOpen: onOpen };
}

function props_() { return PropertiesService.getScriptProperties(); }
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function ui_() { return SpreadsheetApp.getUi(); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function me_() { return (Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '').toLowerCase(); }
function sha_(text) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function on_(k) { return props_().getProperty(k) === 'on'; }
function isPi_() { var pi = (props_().getProperty('PI_EMAIL') || '').toLowerCase(); return !pi || me_() === pi; }
function piOnly_() { if (isPi_()) return true; ui_().alert('Not allowed', 'Only the PI (' + props_().getProperty('PI_EMAIL') + ') can use this.', ui_().ButtonSet.OK); return false; }
function isTest_() { return /test/i.test(ss_().getName()); }

function onOpen() {
  var m = ui_().createMenu(CFG.MENU);
  MENU_ITEMS.forEach(function (it) { m.addItem(it[0], it[1]); });
  m.addToUi();
}

// Opens a tab, creating it with its header, and adds any missing header cells at the end (older layouts keep working).
function tab_(name, head) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  var have = sh.getRange(1, 1, 1, sh.getMaxColumns()).getDisplayValues()[0];
  var last = 0; have.forEach(function (h, i) { if (h !== '') last = i + 1; });
  if (!last) { sh.getRange(1, 1, 1, head.length).setValues([head]); sh.setFrozenRows(1); return sh; }
  var missing = head.filter(function (h) { return have.indexOf(h) < 0; });
  if (missing.length) {
    if (sh.getMaxColumns() < last + missing.length) sh.insertColumnsAfter(sh.getMaxColumns(), last + missing.length - sh.getMaxColumns());
    sh.getRange(1, last + 1, 1, missing.length).setValues([missing]);
  }
  return sh;
}
function rows_(sh) {
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 2 || lc < 1) return [];
  var v = sh.getRange(1, 1, lr, lc).getValues(), h = v[0].map(String);
  return v.slice(1).filter(function (r) { return r.some(function (x) { return x !== ''; }); }).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i]; }); return o; });
}
function append_(sh, obj) {
  var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  // Typed text that starts with = + - or @ is stored as text, never run as a formula.
  sh.appendRow(h.map(function (k) { var v = obj[k]; if (v === undefined || v === null) return ''; return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }));
}
function log_(event, detail) {
  try { append_(tab_(TABS.L, L_HEAD), { time: now_(), event: event, detail: detail || '', by: me_() || 'survey page' }); } catch (e) { /* the log must never stop an answer being saved */ }
}

function codebookRows_() {
  var rows = [['response_id', 'Response number', 'text', '', '', 'assigned by the workbook'], ['submitted_at', 'Date and time received (Pakistan time)', 'text', '', '', 'workbook'],
    ['duration_sec', 'Seconds from consent to send', 'number', '', '', 'survey page clock']];
  FIELDS.forEach(function (f) {
    if (f.store === 'register') return;
    var when = f.key === 'specialty_other' ? 'specialty = 9' : f.key === 'dp_reason_other' ? 'dp_reason = 9' : f.key === 'dp_eff_other_txt' ? 'dp_eff_other = 1' : /^dp_/.test(f.key) ? 'dp = 1' : '';
    if (f.type === 'many') { f.items.forEach(function (x) { rows.push([x[0], f.label.replace(/ You may.*$/, '') + ': ' + x[1], 'number', '0 = not chosen; 1 = chosen', 'dp = 1', 'Annexure A, section 4 item 5']); }); return; }
    var codes = f.codes ? f.codes.map(function (c) { return c[0] + ' = ' + c[1]; }).join('; ') : f.type === 'int' ? (f.min !== undefined ? 'whole number, min ' + f.min : '') + (f.max !== undefined ? ', max ' + f.max : ', no upper limit') : '';
    rows.push([f.key, (f.n ? f.n + '. ' : '') + f.label, f.type === 'text' ? 'text' : 'number', codes, when, f.sec === 's2' || f.sec === 's3' ? 'Annexure A, MIES (Zhao et al. 2023) as adapted' : 'Annexure A']);
  });
  DERIVED.forEach(function (d) { rows.push([d.key, d.label, 'number', d.codes ? d.codes.map(function (c) { return c[0] + ' = ' + c[1]; }).join('; ') : '', /^dp_/.test(d.key) ? 'dp = 1' : '', 'worked out by the workbook; synopsis operational definitions']); });
  rows.push(['flag_fast', 'Finished in under ' + CFG.FAST_SECONDS + ' seconds', 'number', '0 = no; 1 = yes', '', 'workbook check, not an exclusion']);
  rows.push(['flag_straight', 'All 21 rating items have the same answer', 'number', '0 = no; 1 = yes', '', 'workbook check, not an exclusion']);
  return rows;
}

// ---------------------------------------------------------------- setup (safe to repeat)
function setup() {
  var P = props_(), ui = ui_(), me = me_();
  var pi = (P.getProperty('PI_EMAIL') || '').toLowerCase();
  if (pi && me && pi !== me) { ui.alert('Not allowed', 'This workbook belongs to ' + pi + '. Only that account can run setup.', ui.ButtonSet.OK); return; }
  if (!pi && me) P.setProperty('PI_EMAIL', me);
  var ss = ss_();
  ss.setSpreadsheetTimeZone(TZ);
  tab_(TABS.R, R_HEAD);
  var g = tab_(TABS.G, G_HEAD);
  var c = tab_(TABS.C, C_HEAD);
  var rows = codebookRows_();
  if (c.getMaxRows() < rows.length + 1) c.insertRowsAfter(c.getMaxRows(), rows.length + 1 - c.getMaxRows());
  if (c.getLastRow() > 1) c.getRange(2, 1, c.getLastRow() - 1, C_HEAD.length).clearContent();
  c.getRange(2, 1, rows.length, C_HEAD.length).setValues(rows);
  dash_();
  tab_(TABS.L, L_HEAD);
  var blank = ss.getSheetByName('Sheet1');
  if (blank && ss.getSheets().length > 1 && blank.getLastRow() === 0) ss.deleteSheet(blank);
  // The register holds names: only the owner may edit it, and it stays hidden.
  var prot = g.protect().setDescription('Name register: PI only');
  try { prot.removeEditors(prot.getEditors()); if (prot.canDomainEdit()) prot.setDomainEdit(false); } catch (e) { /* owner always keeps access */ }
  try { g.hideSheet(); } catch (e) { /* hiding is a courtesy, the protection is the control */ }
  ['RESPONSES', 'CODEBOOK', 'LOG'].forEach(function (n) {
    var p = ss.getSheetByName(n).protect().setDescription(n + ': written by the script only');
    try { p.removeEditors(p.getEditors()); } catch (e) { /* ignore */ }
  });
  if (P.getProperty('LIVE') === null) P.setProperty('LIVE', 'on');
  if (P.getProperty('NAMES') === null) P.setProperty('NAMES', 'off');
  P.setProperty('SCHEMA_VER', String(CFG.SCHEMA_VER));
  P.setProperty('VERSION', CFG.VERSION);
  refresh_();
  log_('setup', 'version ' + CFG.VERSION);
  ui.alert('Set up complete', 'Version ' + CFG.VERSION + (isTest_() ? ' (TEST copy)' : '') + '.\n\nSurvey: ' + (on_('LIVE') ? 'OPEN' : 'CLOSED') + '\nName register: ' + (on_('NAMES') ? 'ON' : 'OFF') +
    '\n\nNext: Deploy > Manage deployments (or New deployment the first time only), then "' + CFG.MENU + ' > PI: survey link and QR poster".', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- the survey page talks to these
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return json_({ ok: true, system: CFG.SYSTEM, version: CFG.VERSION }); }
function doPost(e) {
  var req;
  try { req = JSON.parse(e && e.postData ? e.postData.contents : ''); } catch (err) { return json_({ ok: false, code: 'bad', error: 'Bad request.' }); }
  if (!req || typeof req !== 'object') return json_({ ok: false, code: 'bad', error: 'Bad request.' });
  if (props_().getProperty('SCHEMA_VER') !== String(CFG.SCHEMA_VER)) return json_({ ok: false, code: 'setup', error: 'The survey is being updated. Your answers are kept on this phone; try again later.' });
  if (req.op === 'hello') return json_({ ok: true, system: CFG.SYSTEM, version: CFG.VERSION, live: on_('LIVE'), names: on_('NAMES'), test: isTest_() });
  if (req.op === 'submit') return json_(submit_(req));
  return json_({ ok: false, code: 'bad', error: 'Unknown request.' });
}

function submit_(req) {
  if (!on_('LIVE')) return { ok: false, code: 'closed', error: 'The survey is closed.' };
  var rid = String(req.rid || ''), dev = String(req.dev || '');
  if (!/^[0-9a-f]{16,40}$/.test(rid) || !/^[0-9a-f]{16,40}$/.test(dev)) return { ok: false, code: 'bad', error: 'Bad request.' };
  var ctx = { names: on_('NAMES') };
  var a = clean_(req.a || {}, ctx);
  var errors = validate_(a, ctx);
  if (Object.keys(errors).length) return { ok: false, code: 'invalid', errors: errors, error: 'Some answers need attention.' };
  var secs = Number(req.secs);
  if (!(secs >= 0 && secs < 7 * 86400)) secs = '';
  else secs = Math.round(secs);
  var dh = sha_('dev:' + dev).slice(0, 16);
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return { ok: false, code: 'busy', error: 'Busy, trying again shortly.' }; }
  var id;
  try {
    var r = tab_(TABS.R, R_HEAD), have = rows_(r), max = 0, i;
    for (i = 0; i < have.length; i++) {
      if (String(have[i].rid) === rid) return { ok: true, id: String(have[i].response_id), again: true };
      if (String(have[i].device) === dh) return { ok: false, code: 'already', error: 'This phone has already sent a response.' };
      var n = Number(String(have[i].response_id).replace(CFG.ID_PREFIX, ''));
      if (n > max) max = n;
    }
    id = CFG.ID_PREFIX + ('0000000' + (max + 1)).slice(-CFG.ID_DIGITS);
    var d = derive_(a), straight = 1, first = a.cl1;
    for (i = 1; i <= CL_ITEMS.length; i++) if (String(a['cl' + i]) !== String(first)) straight = 0;
    for (i = 1; i <= JS_ITEMS.length; i++) if (String(a['js' + i]) !== String(first)) straight = 0;
    var row = Object.assign({ response_id: id, submitted_at: now_(), duration_sec: secs, device: dh, rid: rid, build: String(req.build || '').slice(0, 20),
      flag_fast: secs !== '' && secs < CFG.FAST_SECONDS ? 1 : 0, flag_straight: straight }, d);
    DATA_KEYS.forEach(function (k) { row[k] = a[k] === undefined ? '' : a[k]; });
    append_(r, row);
    var reg = { response_id: id, consent_at: now_(), p_name: ctx.names ? (a.p_name || '') : '' };
    CONSENT.forEach(function (c) { reg[c[0]] = a[c[0]] || 0; });
    append_(tab_(TABS.G, G_HEAD), reg);
  } finally { lock.releaseLock(); }
  log_('response', id);                                   // the event only, never the answers or the name
  try { refresh_(); } catch (err) { log_('dashboard error', String(err && err.message || err)); }
  return { ok: true, id: id };
}

// ---------------------------------------------------------------- dashboard
function dash_() { var ss = ss_(); return ss.getSheetByName(TABS.D) || ss.insertSheet(TABS.D); }
function pct_(n, d) { return d ? Math.round(1000 * n / d) / 10 + '%' : ''; }
function refresh_() {
  var resp = rows_(tab_(TABS.R, R_HEAD)), reg = rows_(tab_(TABS.G, G_HEAD)), n = resp.length;
  var dpY = resp.filter(function (r) { return String(r.dp) === '1'; }).length;
  var names = {}, dupes = [];
  reg.forEach(function (r) { var k = String(r.p_name || '').toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim(); if (!k) return; if (names[k]) dupes.push([names[k], r.response_id]); else names[k] = r.response_id; });
  var out = [
    [CFG.TITLE + (isTest_() ? ' (TEST copy)' : ''), ''],
    ['Updated', now_()],
    ['Survey', on_('LIVE') ? 'OPEN' : 'CLOSED'],
    ['Name register', on_('NAMES') ? 'ON' + (props_().getProperty('ETHICS_REF') ? ' (' + props_().getProperty('ETHICS_REF') + ')' : '') : 'OFF'],
    ['', ''],
    ['Responses received', n + ' of ' + CFG.TARGET + ' (' + pct_(n, CFG.TARGET) + ')'],
    ['Dual practice: Yes', dpY + (n ? ' (' + pct_(dpY, n) + ')' : '')],
    ['Dual practice: No', (n - dpY) + (n ? ' (' + pct_(n - dpY, n) + ')' : '')],
    ['', ''],
    ['Flags (for your decision; nothing is removed)', '']
  ];
  var flags = [];
  resp.forEach(function (r) {
    if (String(r.flag_fast) === '1') flags.push([String(r.response_id), 'Finished in ' + r.duration_sec + ' seconds (under ' + CFG.FAST_SECONDS + ')']);
    if (String(r.flag_straight) === '1') flags.push([String(r.response_id), 'All 21 rating items have the same answer']);
  });
  dupes.forEach(function (p) { flags.push([String(p[1]), 'Same name as ' + p[0] + ' in the register']); });
  if (!flags.length) flags.push(['None', '']);
  out = out.concat(flags);
  var sh = dash_();
  if (sh.getMaxRows() < out.length + 2) sh.insertRowsAfter(sh.getMaxRows(), out.length + 2 - sh.getMaxRows());
  if (sh.getMaxColumns() < 2) sh.insertColumnsAfter(sh.getMaxColumns(), 2 - sh.getMaxColumns());
  sh.clear();
  sh.getRange(1, 1, out.length, 2).setValues(out);
  return { n: n, dpYes: dpY, flags: flags[0][0] === 'None' ? 0 : flags.length };
}
function menuRefresh() { if (!piOnly_()) return; var r = refresh_(); ui_().alert('Dashboard updated', r.n + ' of ' + CFG.TARGET + ' responses. Flags: ' + r.flags + '.', ui_().ButtonSet.OK); }

// ---------------------------------------------------------------- link and poster
function deploymentId_() {
  var url = ScriptApp.getService().getUrl() || '';
  var m = /\/macros\/s\/([A-Za-z0-9_-]{20,})\/(exec|dev)/.exec(url);
  return m && m[2] === 'exec' ? m[1] : '';
}
function surveyLink_() { var d = deploymentId_(); return d ? CFG.APP_URL + '?d=' + d : ''; }
function menuLink() {
  if (!piOnly_()) return;
  var link = surveyLink_(), ui = ui_();
  if (!link) { ui.alert('Not deployed yet', 'Deploy the web app first: Deploy > New deployment > type Web app, Execute as Me, Who has access Anyone > Deploy. Then use this menu again.', ui.ButtonSet.OK); return; }
  ui.alert('Survey link', 'Survey link (send or print this):\n' + link + '\n\nPrintable QR poster (open on a computer and print):\n' + link + '&poster=1' +
    (on_('LIVE') ? '' : '\n\nThe survey is CLOSED: the link shows "closed" until you open it.') + (isTest_() ? '\n\nThis is the TEST copy: use this link only for practice.' : ''), ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- switches
function menuLive() {
  if (!piOnly_()) return;
  var ui = ui_(), open = on_('LIVE');
  if (ui.alert(open ? 'Close the survey?' : 'Open the survey?', open ? 'The link will show "The survey is closed". Answers waiting on phones are kept there until you open it again.' : 'Anyone with the link can answer.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  props_().setProperty('LIVE', open ? 'off' : 'on');
  log_('survey ' + (open ? 'closed' : 'opened'), '');
  refresh_();
  ui.alert('Done', 'Survey is now ' + (open ? 'CLOSED' : 'OPEN') + '.', ui.ButtonSet.OK);
}
function menuNames() {
  if (!piOnly_()) return;
  var ui = ui_(), P = props_();
  if (on_('NAMES')) {
    if (ui.alert('Turn the name register OFF?', 'New responses will be consented by the four ticks only. Names already in the register stay there.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
    P.setProperty('NAMES', 'off'); log_('names off', ''); refresh_();
    ui.alert('Done', 'Name register is OFF.', ui.ButtonSet.OK);
    return;
  }
  var r = ui.prompt('Turn the name register ON', 'Names are identifiers. Type the ethics committee approval or exemption reference that covers collecting names (for example ERC/2026/123).', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var ref = String(r.getResponseText() || '').trim();
  if (ref.length < 3) { ui.alert('Not changed', 'No reference typed. The name register stays OFF.', ui.ButtonSet.OK); return; }
  P.setProperties({ NAMES: 'on', ETHICS_REF: ref.slice(0, 80) });
  log_('names on', 'reference ' + ref.slice(0, 80));
  refresh_();
  ui.alert('Done', 'Name register is ON. The survey now asks each PG for a name, kept only in the hidden REGISTER tab.\n\nThe consent text says "anonymised data" for publications; your Methods should call the data confidential.', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- export for SPSS
function csvCell_(v) { var s = v === undefined || v === null ? '' : String(v).replace(/[\r\n]+/g, ' '); return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function exportCols_() { return R_HEAD.filter(function (k) { return k !== 'device' && k !== 'rid' && k !== 'build'; }); }
function colInfo_(k) {
  var f = fieldOf_(k), d = null, i;
  for (i = 0; i < DERIVED.length; i++) if (DERIVED[i].key === k) d = DERIVED[i];
  var many = null;
  FIELDS.forEach(function (x) { if (x.type === 'many') x.items.forEach(function (it) { if (it[0] === k) many = [x, it]; }); });
  if (k === 'response_id') return { label: 'Response number', str: true };
  if (k === 'submitted_at') return { label: 'Date and time received', str: true };
  if (k === 'duration_sec') return { label: 'Seconds from consent to send' };
  if (k === 'flag_fast') return { label: 'Flag: finished in under ' + CFG.FAST_SECONDS + ' seconds', codes: [[0, 'No'], [1, 'Yes']] };
  if (k === 'flag_straight') return { label: 'Flag: same answer to all 21 rating items', codes: [[0, 'No'], [1, 'Yes']] };
  if (many) return { label: 'Effect: ' + many[1][1], codes: [[0, 'Not chosen'], [1, 'Chosen']] };
  if (d) return { label: d.label, codes: d.codes };
  return { label: (f.n ? (f.sec === 's2' ? 'CL' : 'JS') + f.n + '. ' : '') + f.label, codes: f.codes, str: f.type === 'text' };
}
function spsText_(s) { return "'" + String(s).replace(/'/g, "''").slice(0, 250) + "'"; }
function buildExport_() {
  var cols = exportCols_(), rows = rows_(tab_(TABS.R, R_HEAD)), widths = {};
  var lines = [cols.join(',')];
  rows.forEach(function (r) { lines.push(cols.map(function (k) { var v = r[k]; if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm'); var s = v === undefined ? '' : String(v).replace(/[\r\n]+/g, ' '); if (!widths[k] || s.length > widths[k]) widths[k] = s.length; return csvCell_(s); }).join(',')); });
  var vars = [], vl = [], val = [];
  cols.forEach(function (k) {
    var ci = colInfo_(k);
    vars.push('  ' + k + ' ' + (ci.str ? 'A' + Math.max(1, Math.min(255, widths[k] || 1)) : 'F' + Math.max(2, Math.min(40, widths[k] || 2)) + '.0'));
    vl.push('  ' + k + ' ' + spsText_(ci.label));
    if (ci.codes) val.push('  ' + k + ' ' + ci.codes.map(function (c) { return c[0] + ' ' + spsText_(c[1]); }).join(' '));
  });
  var sps = ['* ' + CFG.TITLE + ': SPSS syntax made by the workbook on ' + now_() + '.',
    '* Put this file and DPS_data.csv in one folder and change the folder in the CD line below.',
    '* Blank = not asked (for example dual practice details when dp = 0); SPSS reads these as system-missing.',
    "CD 'C:/DPS'.",
    "GET DATA /TYPE=TXT /FILE='DPS_data.csv' /ENCODING='UTF8' /ARRANGEMENT=DELIMITED /DELCASE=LINE /FIRSTCASE=2 /DELIMITERS=\",\" /QUALIFIER='\"'",
    ' /VARIABLES='].concat(vars).concat(['.', 'VARIABLE LABELS']).concat(vl.map(function (x, i) { return x + (i === vl.length - 1 ? '.' : ' /'); }))
    .concat(val.length ? ['VALUE LABELS'].concat(val.map(function (x, i) { return x + (i === val.length - 1 ? '.' : ' /'); })) : [])
    .concat(['EXECUTE.', "SAVE OUTFILE='DPS_data.sav'.", '']).join('\r\n');
  var cb = codebookRows_().filter(function (r) { return cols.indexOf(r[0]) >= 0; });
  var cbCsv = [C_HEAD.join(',')].concat(cb.map(function (r) { return r.map(csvCell_).join(','); })).join('\r\n') + '\r\n';
  return { csv: lines.join('\r\n') + '\r\n', sps: sps, codebook: cbCsv, n: rows.length };
}
function menuExport() {
  if (!piOnly_()) return;
  var x = buildExport_(), folder = DriveApp.createFolder('DPS export ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm'));
  folder.createFile('DPS_data.csv', x.csv, MimeType.CSV);
  folder.createFile('DPS_syntax.sps', x.sps, MimeType.PLAIN_TEXT);
  folder.createFile('DPS_codebook.csv', x.codebook, MimeType.CSV);
  log_('export', x.n + ' responses');
  ui_().alert('Export ready', x.n + ' responses exported, with no names.\n\nIn Google Drive, folder "' + folder.getName() + '":\n- DPS_data.csv\n- DPS_syntax.sps (open in SPSS, change the CD folder, Run All)\n- DPS_codebook.csv', ui_().ButtonSet.OK);
}

// ---------------------------------------------------------------- erase test responses
function menuErase() {
  if (!piOnly_()) return;
  var ui = ui_(), r = ui.prompt('Erase all responses', 'This removes every response and every register row. A full copy of the workbook is made first.\n\nType ERASE to go on.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK || String(r.getResponseText()).trim() !== 'ERASE') { ui.alert('Nothing erased', 'You did not type ERASE.', ui.ButtonSet.OK); return; }
  var ss = ss_(), copyName = ss.getName() + ' backup before erase ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm');
  try { DriveApp.getFileById(ss.getId()).makeCopy(copyName); }
  catch (e) { ui.alert('Nothing erased', 'The backup copy could not be made: ' + (e.message || e), ui.ButtonSet.OK); return; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var n = 0;
  try {
    [TABS.R, TABS.G].forEach(function (t) {
      var sh = ss.getSheetByName(t); if (!sh) return;
      var lr = sh.getLastRow(); if (t === TABS.R) n = Math.max(0, lr - 1);
      if (lr > 1) sh.getRange(2, 1, lr - 1, sh.getMaxColumns()).clearContent();
    });
  } finally { lock.releaseLock(); }
  log_('erase', n + ' responses; backup "' + copyName + '"');
  refresh_();
  ui.alert('Erased', n + ' responses removed. Backup: "' + copyName + '" in your Drive. Delete it when you are sure.\n\nPhones that already answered will say "already sent"; on those phones use the survey page in a private tab to answer again.', ui.ButtonSet.OK);
}
