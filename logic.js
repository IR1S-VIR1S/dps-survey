// GENERATED from script/DPS_Survey.gs by dev/build.js. Do not edit by hand.
'use strict';
const CFG = {
  VERSION: '3.2',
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

// ---------------------------------------------------------------- Annexure A and B as a printable page (HTML text)
// Annexure A of Synopsis_Irfan_ASRB.docx, word for word. Each printed box maps to the survey's own code, so a filled
// copy shows exactly what the trainee answered. The specialty list on paper has five boxes; the survey's other
// departments print as "Other (Specify)" with the department written in.
const FORM_A = {
  title: 'Proforma for Data Collection',
  note: 'To be completed by postgraduate trainees only (not by supervisors).',
  s1: 'Section 1: Demographic Information',
  s2: 'Section 2: Clinical Learning and Supervision (MIES factor 1; modified PHEEM items)',
  s3: 'Section 3: Training Satisfaction (MIES job satisfaction factor; modified ProQOL items)',
  rate: 'Rate how often each statement applies to you during your PG training (1 = Never, 5 = Very Often):',
  stem: 'During your PG-ship year, how often do you experience these feelings or thoughts?',
  cols: ['5= Very Often', '4= Often', '3= Sometimes', '2= Rarely', '1= Never'],
  cl: CL_ITEMS,
  ts: ['I am proud of what I can do to help as a medical PG.', 'I believe I can make a difference through my work.', 'I believe that I am a success as a medical PG.', 'I am happy that I chose to do this work.',
    'My PG-ship work makes me feel satisfied.', 'My ability to keep up with clinical techniques and protocols makes me feel pleased.', 'My PG-ship experience met my expectation.'],
  s4: 'Section 4: Screen Time',
  q4: [
    ['q1_total', 'Over the past 7 days, on average, how many total hours per day did you spend using screens (smartphone, tablet, computer, TV) for any purpose?', ['\u22642 hours', '>2\u20135 hours', '>5 hours']],
    ['q2_nonacad', 'Over the past 7 days, on average, how many hours per day did you spend on non-academic (recreational) screen use (i.e., non-academic, non-clinical activities such as social media, YouTube/Netflix, gaming, and general browsing)?', ['\u22642 hours', '>2\u20134 hours', '>4\u20136 hours', '>6 hours']],
    ['q3_acad', 'Over the past 7 days, on average, how many hours per day did you spend on academic / work related screen use (e.g. EMR, reading articles, online CMEs, preparing presentations, Reading PDFs)?', ['<1 hour', '1\u20132 hours', '>2\u20135 hours', '>5 hours']],
    ['q4_bed', 'When you use screens before sleep, for how long do you usually use them after getting into bed?', ['<15 mins', '15\u201330 mins', '30\u201360 mins', '1\u20132 hours', '>2 hours']]
  ],
  q5: 'Please open your phone\u2019s built\u2011in \u201cScreen Time\u201d on apple devices or \u201cDigital Wellbeing\u201d on android devices and report the total time under each of the following categories as shown on your device, consider your average daily use and answer. For each item, write the average hours per day over the past week (e.g., 1.5 hours = 1 hour 30 minutes).',
  q5rows: [['q5a_dev_acad', 'a)', 'Academic/Work\u2011related apps (e.g., PDF readers, learning platforms, medical\u2011education apps, EMR\u2011related apps, productivity tools used for study or clinical work)'],
    ['q5b_dev_total', 'b)', 'Total screen time (as shown in \u201cDaily Average\u201d or \u201cTotal Screen Time\u201d on your device over the past 7 days)']],
  s5: 'Section 5: Non-Screen Academic and Recreational Time',
  s5q1: 'During a typical week, outside of scheduled college/clinical hours, how many hours per day on average do you spend on academic or clinical study that does NOT involve any screen (e.g., reading printed textbooks or notes, solving questions on paper, using physical flashcards, attending non-digital study groups or tutorials)?',
  s5q1opts: ['None', 'Less than 1 hour per day', '1\u20132 hours per day', '3\u20134 hours per day', '5\u20136 hours per day'],
  s5q2: 'Tick the appropriate boxes corresponding to the average time you spend on following activities :',
  s5cols: ['None', '\u02c21 hr/week', '1-3 hr/week', '4-6 hr/week', '7-9 hr/week', '\u226510 hr/week'],
  s5rows: [['s5_phys', 'a)', 'How much time do you spend on physical recreation?', 'Examples: walking, sports, exercise.'],
    ['s5_social', 'b)', 'How much time do you spend on social recreation?', 'Examples: meeting friends, family time.'],
    ['s5_creative', 'c)', 'How much time do you spend on creative hobbies?', 'Examples: reading, drawing, music, crafts.'],
    ['s5_other', 'd)', 'How much time do you spend on other non-screen leisure activities?', 'Examples: prayer, volunteering, attending events.']],
  footer: 'Proforma Designed by Dr. Muhammad Irfan Alam'
};
function esc_(t) { return String(t === undefined || t === null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const FORM_CSS = '@page{size:A4;margin:15mm}body{font-family:"Times New Roman",Times,serif;font-size:11.5pt;line-height:1.4;color:#000}' +
  '.pf{page-break-after:always;break-after:page}.pf:last-child{page-break-after:auto;break-after:auto}h2{text-align:center;font-size:15pt;margin:0 0 10px}h3{font-size:12pt;margin:14px 0 6px}' +
  'p{margin:0 0 5px}table{border-collapse:collapse;width:100%;margin:4px 0 8px;page-break-inside:auto}td,th{border:1px solid #000;padding:3px 5px;vertical-align:top;font-size:10.5pt}' +
  'th{font-weight:bold;text-align:center}td.c{text-align:center;width:9%}.u{text-decoration:underline}.keep{page-break-inside:avoid;break-inside:avoid}.ref{font-size:9pt;text-align:right;color:#444}' +
  '.pfoot{margin-top:14px;font-style:italic}.opts{margin:0 0 6px 22px}' +
  '.pfc{font-size:10.5pt;line-height:1.3}.pfc h2{font-size:14pt;margin:0 0 6px}.pfc h3{font-size:11pt;margin:7px 0 2px}.pfc p{margin:0 0 3px}.pfc .sg{margin-top:10px}';
// One trainee's forms (or blank ones when a is empty): consent (Annexure B) then proforma (Annexure A).
// o: { consent: true, proforma: true, date: 'DD-MM-YYYY', ref: 'STS-0001', online: true }
function formHtml_(a, o) {
  a = a || {}; o = o || {};
  var box = function (on) { return on ? '\u2611' : '\u2610'; }, line = '_________________________';
  var is = function (k, code) { return a[k] !== undefined && a[k] !== '' && String(a[k]) === String(code); };
  var codesOf = function (k) { return fieldOf_(k).codes.map(function (c) { return c[0]; }); };
  var h = [];
  if (o.consent !== false) {
    h.push('<div class="pf pfc">' + (o.ref ? '<p class="ref">' + esc_(o.ref) + '</p>' : '') + '<h2>' + esc_(FORM_B.title) + '</h2>');
    FORM_B.head.forEach(function (x) { h.push('<p><b>' + esc_(x[0]) + ':</b> ' + esc_(x[1]) + '</p>'); });
    h.push('<p>' + esc_(FORM_B.greeting) + '</p><p>' + esc_(FORM_B.opening) + '</p>');
    FORM_B.sections.forEach(function (x) { h.push('<h3>' + esc_(x[0]) + '</h3>'); x[1].forEach(function (t) { h.push('<p>' + esc_(t) + '</p>'); }); });
    h.push('<div class="keep"><h3>' + esc_(FORM_B.statementTitle) + '</h3><p>' + esc_(FORM_B.statementLead) + '</p>');
    CONSENT.forEach(function (c) { h.push('<p>' + box(String(a[c[0]]) === '1') + ' ' + esc_(c[1]) + '</p>'); });
    h.push('<p class="sg">' + esc_(FORM_B.nameLabel) + ' ' + (a.p_name ? '<span class="u">' + esc_(a.p_name) + '</span>' : line) + '</p>');
    h.push('<p>Signature: ' + (o.online ? '<span class="u">given online by ticking the boxes and sending the form</span>' : line) + '</p>');
    h.push('<p>Date: ' + (o.date ? '<span class="u">' + esc_(o.date) + '</span>' : line) + '</p>');
    h.push('<p class="sg">' + esc_(FORM_B.researcherLabel) + ' ' + esc_(FORM_B.researcher) + '</p><p>Signature: ' + line + '</p><p>Date: ' + line + '</p></div></div>');
    // Double-sided printing: the back of the consent sheet stays empty, so the proforma starts on a fresh sheet.
    if (o.duplex !== false && o.proforma !== false) h.push('<div class="pf blankpg">&nbsp;</div>');
  }
  if (o.proforma !== false) {
    h.push('<div class="pf">' + (o.ref ? '<p class="ref">' + esc_(o.ref) + '</p>' : '') + '<h2>' + esc_(FORM_A.title) + '</h2><p>' + esc_(FORM_A.note) + '</p>');
    h.push('<h3>' + esc_(FORM_A.s1) + '</h3>');
    var opts = function (k, labels) { var cs = codesOf(k); return labels.map(function (l, i) { return box(is(k, cs[i])) + ' ' + esc_(l); }).join('&nbsp;&nbsp;'); };
    h.push('<p>1.&nbsp; Age: ' + (a.age ? '<span class="u">' + esc_(a.age) + '</span>' : '______') + ' years</p>');
    h.push('<p>2.&nbsp; Gender:</p><p class="opts">' + opts('gender', ['Male', 'Female']) + '</p>');
    h.push('<p>3.&nbsp; Marital Status</p><p class="opts">' + opts('marital', ['Single', 'Married']) + '</p>');
    h.push('<p>4.&nbsp; Current Post Graduation Program:</p><p class="opts">' + opts('program', ['MD/MS', 'FCPS', 'Clinical Diploma']) + '</p>');
    var d = String(a.dept || ''), paper = { '1': 'Int. Medicine', '2': 'Surgery', '4': 'Pediatrics', '3': 'Obstetrics/Gynecology' };
    var other = d && !paper[d] ? (d === '99' ? (a.dept_other || '') : (fieldOf_('dept').codes.filter(function (c) { return String(c[0]) === d; })[0] || ['', ''])[1]) : '';
    h.push('<p>5.&nbsp; Post Graduation Specialty:</p><p class="opts">' + ['1', '2', '4', '3'].map(function (c) { return box(d === c) + ' ' + paper[c]; }).join('&nbsp;&nbsp;') +
      '<br>' + box(!!other || d === '99') + ' Other (Specify): ' + (other ? '<span class="u">' + esc_(other) + '</span>' : line) + '</p>');
    h.push('<p>6.&nbsp; Year of Residency:</p><p class="opts">' + opts('pgy', ['PGY-1', 'PGY-2', 'PGY-3', 'PGY-4', 'PGY-5']) + '</p>');
    var grid = function (title, items, prefix) {
      h.push('<h3>' + esc_(title) + '</h3><p>' + esc_(FORM_A.rate) + '</p><table><tr><th></th><th>' + esc_(FORM_A.stem) + '</th>' + FORM_A.cols.map(function (c) { return '<th>' + esc_(c) + '</th>'; }).join('') + '</tr>');
      items.forEach(function (t, i) { h.push('<tr><td>' + (i + 1) + '.</td><td>' + esc_(t) + '</td>' + [5, 4, 3, 2, 1].map(function (v) { return '<td class="c">' + (is(prefix + (i + 1), v) ? '\u2713' : '') + '</td>'; }).join('') + '</tr>'); });
      h.push('</table>');
    };
    var page = function () { h.push('</div><div class="pf">' + (o.ref ? '<p class="ref">' + esc_(o.ref) + '</p>' : '')); };
    page(); grid(FORM_A.s2, FORM_A.cl, 'cl'); page(); grid(FORM_A.s3, FORM_A.ts, 'ts');
    h.push('<h3>' + esc_(FORM_A.s4) + '</h3>');
    FORM_A.q4.forEach(function (q, i) { h.push('<div class="keep"><p>' + (i + 1) + '.&nbsp; ' + esc_(q[1]) + '</p><p class="opts">' + opts(q[0], q[2]) + '</p></div>'); });
    page();
    h.push('<div class="keep"><p>5.&nbsp; ' + esc_(FORM_A.q5) + '</p><table><tr><th></th><th></th><th>Average hours per day:</th></tr>');
    FORM_A.q5rows.forEach(function (r) { var v = a[r[0]]; h.push('<tr><td>' + r[1] + '</td><td>' + esc_(r[2]) + '</td><td>' + (v !== undefined && v !== '' ? '<span class="u">' + esc_(v) + '</span> hours' : '___hours') + '</td></tr>'); });
    h.push('</table></div><h3>' + esc_(FORM_A.s5) + '</h3>');
    h.push('<div class="keep"><p>1.&nbsp; ' + esc_(FORM_A.s5q1) + '</p><p class="opts">' + opts('s5_study', FORM_A.s5q1opts) + '</p></div>');
    h.push('<div class="keep"><p>2.&nbsp; ' + esc_(FORM_A.s5q2) + '</p><table><tr><th></th><th></th>' + FORM_A.s5cols.map(function (c) { return '<th>' + esc_(c) + '</th>'; }).join('') + '</tr>');
    FORM_A.s5rows.forEach(function (r) { h.push('<tr><td>' + r[1] + '</td><td>' + esc_(r[2]) + '<br>' + esc_(r[3]) + '</td>' + [0, 1, 2, 3, 4, 5].map(function (v) { return '<td class="c">' + box(is(r[0], v)) + '</td>'; }).join('') + '</tr>'); });
    h.push('</table></div><p class="pfoot">' + esc_(FORM_A.footer) + '</p></div>');
  }
  return h.join('');
}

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

