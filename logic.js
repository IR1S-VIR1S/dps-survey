// GENERATED from script/DPS_Survey.gs by dev/build.js. Do not edit by hand.
'use strict';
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

