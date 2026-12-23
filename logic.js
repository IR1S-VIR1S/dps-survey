// GENERATED from script/DPS_Survey.gs by dev/build.js. Do not edit by hand.
'use strict';
const CFG = {
  VERSION: '2.6',
  SCHEMA_VER: 2,
  MENU: 'Screen Time Survey',
  SYSTEM: 'STS',
  ID_PREFIX: 'STS-',
  ID_DIGITS: 4,
  TARGET: 157,
  AGE_MIN: 22,
  AGE_MAX: 45,
  FAST_SECONDS: 240,
  TEXT_MAX: 80,
  HOURS_MAX: 24,
  TITLE: 'Academic and Non-Academic Total Screen Time of Postgraduate Trainees and Its Impact on Their Clinical Training Quality',
  SHORT: 'PG Screen Time Survey',
  INSTITUTION: 'Lahore General Hospital, Lahore',
  PI_NAME: 'Dr Muhammad Irfan Alam',
  CONTACT: 'Dr.Irfan@gmail.com',
  MINUTES: 10,
  APP_URL: 'https://ir1s-vir1s.github.io/dps-survey/'
};

const STEM = 'During your PG-ship year, how often do you experience these feelings or thoughts?';
const LIKERT = [[5, 'Very often'], [4, 'Often'], [3, 'Sometimes'], [2, 'Rarely'], [1, 'Never']];

// Item wording exactly as Annexure A of the revised synopsis.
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
const TS_ITEMS = [
  'I am proud of what I can do to help as a medical PG.',
  'I believe I can make a difference through my work.',
  'I believe that I am a success as a medical PG.',
  'I am happy that I chose to do this work.',
  'My PG-ship work makes me feel satisfied.',
  'My ability to keep up with clinical techniques and protocols makes me feel pleased.',
  'My PG-ship experience met my expectation.'
];

// The 17 clinical departments named in the inclusion criteria, then Other.
const DEPTS = [[1, 'Medicine'], [2, 'Surgery'], [3, 'Obstetrics & Gynaecology'], [4, 'Paediatrics'], [5, 'Pulmonology'], [6, 'Neurology'],
  [7, 'Nephrology'], [8, 'Psychiatry'], [9, 'Dermatology'], [10, 'Neurosurgery'], [11, 'Orthopaedics'], [12, 'Plastic Surgery'], [13, 'Urology'],
  [14, 'Ophthalmology'], [15, 'ENT'], [16, 'Anaesthesia'], [17, 'Radiology'], [99, 'Other']];
const WEEKLY = [[0, 'None'], [1, 'Less than 1 hour a week'], [2, '1 to 3 hours a week'], [3, '4 to 6 hours a week'], [4, '7 to 9 hours a week'], [5, '10 hours a week or more']];

const SECTIONS = [
  { id: 'screen', title: 'Before you start' },
  { id: 'consent', title: 'Participant Consent Form' },
  { id: 's1', title: 'Section 1: Demographic information' },
  { id: 's2', title: 'Section 2: Clinical learning and supervision', stem: STEM, note: '1 = Never, 5 = Very often' },
  { id: 's3', title: 'Section 3: Training satisfaction', stem: STEM, note: '1 = Never, 5 = Very often' },
  { id: 's4', title: 'Section 4: Screen time' },
  { id: 's5', title: 'Section 5: Non-screen academic and recreational time' }
];

// Annexure B of the ASRB synopsis (Synopsis_Irfan_ASRB.docx), word for word, including its spelling and punctuation.
// The survey page shows it on screen and prints it (filled in, or blank for hard copies).
const FORM_B = {
  title: 'Participant Consent Form',
  head: [
    ['Research Title', 'Academic and Non-Academic Total Screen Time of Postgraduate Trainees and Its Impact on Their Clinical Training Quality at a Tertiary Care Hospital in Punjab, Pakistan'],
    ['Principal Investigator', 'Muhammad Irfan Alam'],
    ['Institution', 'University Of Health Sciences'],
    ['Contact', 'Dr.Irfan@gmail.com']
  ],
  greeting: 'Dear Participant,',
  opening: 'You are invited to participate in a research study conducted by Muhammad Irfan Alam. The purpose of this study is to assess academic, non-academic and total screen time and its correlation with clinical learning, supervision and training satisfaction among PG trainees at a tertiary care hospital in Punjab. Your participation is voluntary, and you may withdraw at any time without consequences.',
  sections: [
    ['1. Purpose of the Study', ['This research aims to determine the correlation of academic, non-academic and total screen time with clinical learning, supervision and training satisfaction.']],
    ['2. What Participation Involves', ['You will be asked to fill in survey form.', 'The estimated time required for participation is 10 minutes.']],
    ['3. Confidentiality & Anonymity', ['All responses will be kept strictly confidential.', 'Your name and personal information will not be disclosed in any reports or publications.', 'Data will be securely stored and only used for research purposes.']],
    ['4. Risks and Benefits', ['There are no significant risks associated with participation in this study.', 'The findings will describe screen time among PG trainees and its correlation with clinical learning, supervision and training satisfaction. These results aim to inform context-specific policy reforms, balancing PGs\u2019 digital needs with educational quality']],
    ['5. Voluntary Participation', ['Your participation is entirely voluntary.', 'You may refuse to answer any question or withdraw at any stage without any consequences.']]
  ],
  statementTitle: '6. Consent Statement',
  statementLead: 'By signing this form, you confirm that:',
  nameLabel: 'Participant\u2019s Name:',
  researcherLabel: 'Researcher\u2019s Name:',
  researcher: 'Muhammad Irfan Alam'
};
// Consent statements: Annexure B section 6, word for word.
const CONSENT = [
  ['con_read', 'You have read and understood the information provided.'],
  ['con_agree', 'You voluntarily agree to participate in this study.'],
  ['con_withdraw', 'You understand that you can withdraw at any time without consequences.'],
  ['con_publish', 'You give permission for your anonymized data to be used in research publications.']
];

const FIELDS = [].concat(
  [{ key: 'elig_month', sec: 'screen', label: 'Have you been in your current training post for at least 1 month?', type: 'one', codes: [[1, 'Yes'], [0, 'No']] }],
  CONSENT.map(function (c) { return { key: c[0], sec: 'consent', label: c[1], type: 'tick', store: 'register' }; }),
  [{ key: 'p_name', sec: 'consent', label: 'Participant\u2019s Name', type: 'name', store: 'register', show: function (a, ctx) { return !!(ctx && ctx.names); } },
   { key: 'p_phone', sec: 'consent', label: 'Your mobile number (for the researcher only)', type: 'phone', store: 'register', show: function (a, ctx) { return !!(ctx && ctx.names); },
    hint: 'For example 03001234567. Kept with your name only.' }],
  [
    { key: 'age', sec: 's1', label: 'Age (years)', type: 'int', min: CFG.AGE_MIN, max: CFG.AGE_MAX },
    { key: 'gender', sec: 's1', label: 'Gender', type: 'one', codes: [[1, 'Male'], [2, 'Female']] },
    { key: 'marital', sec: 's1', label: 'Marital status', type: 'one', codes: [[1, 'Single'], [2, 'Married']] },
    { key: 'program', sec: 's1', label: 'Current postgraduation programme', type: 'one', codes: [[1, 'MD/MS'], [2, 'FCPS'], [3, 'Clinical Diploma']] },
    { key: 'dept', sec: 's1', label: 'Postgraduation specialty', type: 'one', codes: DEPTS },
    { key: 'dept_other', sec: 's1', label: 'Other specialty (please specify)', type: 'text', show: function (a) { return String(a.dept) === '99'; } },
    { key: 'pgy', sec: 's1', label: 'Year of residency', type: 'one', codes: [[1, 'PGY-1'], [2, 'PGY-2'], [3, 'PGY-3'], [4, 'PGY-4'], [5, 'PGY-5']] }
  ],
  CL_ITEMS.map(function (t, i) { return { key: 'cl' + (i + 1), sec: 's2', n: i + 1, label: t, type: 'likert', codes: LIKERT }; }),
  TS_ITEMS.map(function (t, i) { return { key: 'ts' + (i + 1), sec: 's3', n: i + 1, label: t, type: 'likert', codes: LIKERT }; }),
  [
    { key: 'q1_total', sec: 's4', n: 1, label: 'Over the past 7 days, on average, how many total hours per day did you spend using screens (smartphone, tablet, computer, TV) for any purpose?',
      type: 'one', codes: [[1, '2 hours or less'], [2, 'More than 2 to 5 hours'], [3, 'More than 5 hours']] },
    { key: 'q2_nonacad', sec: 's4', n: 2, label: 'Over the past 7 days, on average, how many hours per day did you spend on non-academic (recreational) screen use (i.e., non-academic, non-clinical activities such as social media, YouTube/Netflix, gaming, and general browsing)?',
      type: 'one', codes: [[1, '2 hours or less'], [2, 'More than 2 to 4 hours'], [3, 'More than 4 to 6 hours'], [4, 'More than 6 hours']] },
    { key: 'q3_acad', sec: 's4', n: 3, label: 'Over the past 7 days, on average, how many hours per day did you spend on academic / work related screen use (e.g. EMR, reading articles, online CMEs, preparing presentations, reading PDFs)?',
      type: 'one', codes: [[1, 'Less than 1 hour'], [2, '1 to 2 hours'], [3, 'More than 2 to 5 hours'], [4, 'More than 5 hours']] },
    { key: 'q4_bed', sec: 's4', n: 4, label: 'When you use screens before sleep, for how long do you usually use them after getting into bed?',
      type: 'one', codes: [[1, 'Less than 15 minutes'], [2, '15 to 30 minutes'], [3, '30 to 60 minutes'], [4, '1 to 2 hours'], [5, 'More than 2 hours']] },
    { key: 'q5a_dev_acad', sec: 's4', n: 5, label: 'From your phone: academic / work-related apps (e.g., PDF readers, learning platforms, medical-education apps, EMR-related apps, productivity tools used for study or clinical work)',
      type: 'dec', min: 0, max: CFG.HOURS_MAX, unit: 'hours a day',
      hint: 'Open your phone\u2019s built-in "Screen Time" (iPhone) or "Digital Wellbeing" (Android) and give the average hours per day over the past week. 1 hour 30 minutes = 1.5 (or type 1:30).' },
    { key: 'q5b_dev_total', sec: 's4', label: 'From your phone: total screen time (as shown in "Daily Average" or "Total Screen Time" on your device over the past 7 days)',
      type: 'dec', min: 0, max: CFG.HOURS_MAX, unit: 'hours a day' }
  ],
  [
    { key: 's5_study', sec: 's5', n: 1, label: 'During a typical week, outside of scheduled college/clinical hours, how many hours per day on average do you spend on academic or clinical study that does NOT involve any screen (e.g., reading printed textbooks or notes, solving questions on paper, using physical flashcards, attending non-digital study groups or tutorials)?',
      type: 'one', codes: [[0, 'None'], [1, 'Less than 1 hour per day'], [2, '1 to 2 hours per day'], [3, '3 to 4 hours per day'], [4, '5 to 6 hours per day']] },
    { key: 's5_phys', sec: 's5', label: 'How much time do you spend on physical recreation? (walking, sports, exercise)', type: 'one', codes: WEEKLY },
    { key: 's5_social', sec: 's5', label: 'How much time do you spend on social recreation? (meeting friends, family time)', type: 'one', codes: WEEKLY },
    { key: 's5_creative', sec: 's5', label: 'How much time do you spend on creative hobbies? (reading, drawing, music, crafts)', type: 'one', codes: WEEKLY },
    { key: 's5_other', sec: 's5', label: 'How much time do you spend on other non-screen leisure activities? (prayer, volunteering, attending events)', type: 'one', codes: WEEKLY }
  ]
);

// Values the workbook works out; never typed.
const DERIVED = [
  { key: 'cl_sum', label: 'Clinical learning and supervision, sum of 14 items (14 to 70)' },
  { key: 'cl_mean', label: 'Clinical learning and supervision, mean score (1 to 5)' },
  { key: 'ts_sum', label: 'Training satisfaction, sum of 7 items (7 to 35)' },
  { key: 'ts_mean', label: 'Training satisfaction, mean score (1 to 5)' },
  { key: 'nonacad_excess', label: 'Non-academic screen time more than 2 hours a day', codes: [[0, 'Normal (2 hours or less)'], [1, 'Excessive (more than 2 hours)']] }
];

function fieldOf_(key) { for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i]; return null; }
function shown_(f, a, ctx) { return !f.show || !!f.show(a, ctx); }
function blank_(v) { return v === undefined || v === null || String(v).trim() === ''; }
function hasCode_(f, v) { for (var i = 0; i < f.codes.length; i++) if (String(f.codes[i][0]) === String(v)) return true; return false; }
function keysOf_(f) { return [f.key]; }
function codeText_(f, v) { for (var i = 0; i < f.codes.length; i++) if (String(f.codes[i][0]) === String(v)) return f.codes[i][1]; return ''; }

// Hours typed as 1.5, 1,5 or 1:30 become a number with at most two decimals; anything else gives NaN.
function hours_(v) {
  var s = String(v).trim().replace(/\s+/g, '');
  var m = /^(\d{1,2}):([0-5]\d)$/.exec(s);
  if (m) return Math.round((Number(m[1]) + Number(m[2]) / 60) * 100) / 100;
  s = s.replace(',', '.');
  if (!/^\d{1,2}(\.\d{1,2})?$|^\.\d{1,2}$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}
// Pakistani mobile numbers in any usual form (0300 1234567, +92 300 1234567, 923001234567) become 03001234567.
function phone_(v) {
  var s = String(v).replace(/[\s\-()]/g, '');
  if (/^\+92/.test(s)) s = '0' + s.slice(3); else if (/^0092/.test(s)) s = '0' + s.slice(4); else if (/^92\d{10}$/.test(s)) s = '0' + s.slice(2);
  else if (/^3\d{9}$/.test(s)) s = '0' + s;
  return /^03\d{9}$/.test(s) ? s : '';
}

// Keeps only what a visible field may hold, in clean types. Hidden fields are dropped.
function clean_(a, ctx) {
  a = a || {};
  var out = {};
  FIELDS.forEach(function (f) {
    var v = a[f.key];
    if (blank_(v)) return;
    if (f.type === 'tick') { if (String(v) === '1' || v === true) out[f.key] = 1; return; }
    if (f.type === 'text' || f.type === 'name') { out[f.key] = String(v).replace(/\s+/g, ' ').trim(); return; }
    if (f.type === 'phone') { out[f.key] = phone_(v) || String(v).trim(); return; }
    if (f.type === 'dec') { var h = hours_(v); out[f.key] = isNaN(h) ? String(v).trim() : h; return; }
    var s = String(v).trim().replace(/,/g, '');
    out[f.key] = /^-?\d+$/.test(s) ? Number(s) : s;
  });
  FIELDS.forEach(function (f) { if (!shown_(f, out, ctx)) delete out[f.key]; });
  return out;
}

// One message per field that needs fixing; keys limited to the given section when sec is set.
function validate_(a, ctx, sec) {
  var e = {};
  FIELDS.forEach(function (f) {
    if (sec && f.sec !== sec) return;
    if (!shown_(f, a, ctx)) return;
    var v = a[f.key];
    if (blank_(v)) { if (!f.opt) e[f.key] = f.type === 'tick' ? 'Tick to agree, or close this page if you do not wish to take part.' : f.type === 'likert' || f.type === 'one' ? 'Choose one.' : 'Please fill this in.'; return; }
    var s = String(v).trim();
    if (f.type === 'tick') { if (s !== '1' && s !== 'true') e[f.key] = 'Tick to agree.'; return; }
    if (f.type === 'name') { if (!/^[\p{L}][\p{L} .'-]{1,59}$/u.test(s)) e[f.key] = 'Write your name in letters (2 to 60).'; return; }
    if (f.type === 'phone') { if (!phone_(s)) e[f.key] = 'A Pakistani mobile number, for example 03001234567.'; return; }
    if (f.type === 'text') { if (s.length > CFG.TEXT_MAX) e[f.key] = 'Keep it to ' + CFG.TEXT_MAX + ' characters.'; return; }
    if (f.type === 'dec') {
      var h = hours_(s);
      if (isNaN(h)) e[f.key] = 'Hours as a number, for example 2.5 or 2:30.';
      else if (h < f.min || h > f.max) e[f.key] = 'Between ' + f.min + ' and ' + f.max + ' hours.';
      return;
    }
    if (f.type === 'int') {
      var t = s.replace(/,/g, '');
      if (!/^\d+$/.test(t) || !Number.isSafeInteger(Number(t))) { e[f.key] = 'Whole number only.'; return; }
      var n = Number(t);
      if (f.min !== undefined && n < f.min) e[f.key] = 'Between ' + f.min + ' and ' + f.max + '.';
      else if (f.max !== undefined && n > f.max) e[f.key] = 'Between ' + f.min + ' and ' + f.max + '.';
      return;
    }
    if ((f.type === 'one' || f.type === 'likert') && !hasCode_(f, s)) e[f.key] = 'Choose one of the options.';
  });
  // Cross-field checks (same on the page and in the workbook).
  if ((!sec || sec === 'screen') && String(a.elig_month) === '0') e.elig_month = 'This survey is for PGs who have been in their current post for at least 1 month.';
  if ((!sec || sec === 's4') && !e.q5a_dev_acad && !e.q5b_dev_total && !blank_(a.q5a_dev_acad) && !blank_(a.q5b_dev_total) && hours_(a.q5a_dev_acad) > hours_(a.q5b_dev_total))
    e.q5a_dev_acad = 'Academic apps cannot be more than your total screen time.';
  return e;
}

function scores_(a, prefix, n) {
  var t = 0;
  for (var i = 1; i <= n; i++) { var v = Number(a[prefix + i]); if (!(v >= 1 && v <= 5) || Math.floor(v) !== v) return ['', '']; t += v; }
  return [t, Math.round(100 * t / n) / 100];
}
// Sums and mean factor scores (Zhao et al. 2023 report factor means; the synopsis analyses them as continuous scores).
function derive_(a) {
  var cl = scores_(a, 'cl', CL_ITEMS.length), ts = scores_(a, 'ts', TS_ITEMS.length);
  return { cl_sum: cl[0], cl_mean: cl[1], ts_sum: ts[0], ts_mean: ts[1],
    nonacad_excess: blank_(a.q2_nonacad) ? '' : (Number(a.q2_nonacad) > 1 ? 1 : 0) };
}
function sectionKeys_(sec) { var out = []; FIELDS.forEach(function (f) { if (f.sec === sec) out = out.concat(keysOf_(f)); }); return out; }

