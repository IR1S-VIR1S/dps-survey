/**
 * SCREEN TIME PG SURVEY (STS). One script for the workbook and the survey page.
 * (The file keeps its old name, DPS_Survey.gs, so the Loader already pasted in the workbook finds it.)
 *
 * Study: Academic and Non-Academic Total Screen Time of Postgraduate Trainees and Its Impact on Their Clinical
 * Training Quality at a Tertiary Care Hospital in Punjab, Pakistan. PI: Dr Muhammad Irfan Alam (MHPE, UHS).
 * Instrument: Annexure A of the revised synopsis (MIES clinical learning and supervision and job satisfaction
 * factors, Zhao et al. 2023, as adapted), with the PI's decisions of 21 Dec 2026 (see dev/STUDY-SPEC.md).
 *
 * The block from "const CFG" down to the GOOGLE SERVICES marker is copied into the survey page (logic.js) by
 * dev/build.js, so the page and the workbook check answers with the same code. Keep that block free of Google calls.
 */

const CFG = {
  VERSION: '3.3',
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
    // Double-sided printing: consent (1 page) + proforma (3 pages) = 2 sheets per trainee, so trainees never share a sheet.
  }
  if (o.proforma !== false) {
    // Proforma on 3 pages: S1 + S2 | S3 + S4 Q1-4 | S4 Q5 + S5.
    var page = function () { h.push('</div><div class="pf pfc">' + (o.ref ? '<p class="ref">' + esc_(o.ref) + '</p>' : '')); };
    h.push('<div class="pf pfc">' + (o.ref ? '<p class="ref">' + esc_(o.ref) + '</p>' : '') + '<h2>' + esc_(FORM_A.title) + '</h2><p>' + esc_(FORM_A.note) + '</p>');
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
    grid(FORM_A.s2, FORM_A.cl, 'cl'); page(); grid(FORM_A.s3, FORM_A.ts, 'ts');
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

// ======================================================================================================
//  GOOGLE SERVICES (workbook side only; never copied into the survey page)
// ======================================================================================================

const TABS = { R: 'RESPONSES', G: 'REGISTER', C: 'CODEBOOK', D: 'DASHBOARD', S: 'SCREENED_OUT', L: 'LOG', X: 'DEBUG' };
const DATA_KEYS = (function () { var k = []; FIELDS.forEach(function (f) { if (f.store !== 'register') k = k.concat(keysOf_(f)); }); return k; })();
const R_HEAD = ['response_id', 'submitted_at', 'pilot', 'duration_sec', 'device', 'rid', 'build'].concat(DATA_KEYS).concat(DERIVED.map(function (d) { return d.key; })).concat(['flag_fast', 'flag_dup', 'dup_of']);
const G_HEAD = ['response_id', 'consent_at'].concat(CONSENT.map(function (c) { return c[0]; })).concat(['p_name', 'p_phone']);
const S_HEAD = ['time', 'rid', 'pilot'];
// Debug link answers: kept apart from the study, never counted or exported, no name or mobile number stored.
const X_HEAD = ['debug_id', 'submitted_at', 'duration_sec', 'build', 'rid'].concat(DATA_KEYS).concat(DERIVED.map(function (d) { return d.key; }));
const C_HEAD = ['variable', 'label', 'type', 'codes', 'shown_when', 'source'];
const L_HEAD = ['time', 'event', 'detail', 'by'];
const OLD_TABS = ['RESPONSES', 'REGISTER', 'CODEBOOK', 'DASHBOARD'];
const TZ = 'Asia/Karachi';
const MENU_ITEMS = [
  ['PI: set up or repair', 'setup'],
  ['PI: survey, pilot and debug links, QR posters', 'menuLink'],
  ['PI: export (SPSS and Excel)', 'menuExport'],
  ['PI: printable forms for the board (PDF)', 'menuForms'],
  ['PI: open or close the survey', 'menuLive'],
  ['PI: name register on or off', 'menuNames'],
  ['PI: erase all test responses', 'menuErase'],
  ['PI: clear debug answers', 'menuClearDebug'],
  ['PI: my phone app link (PI app)', 'menuPhone'],
  ['PI: disconnect all phones', 'menuPhoneOff'],
  ['PI: set the web app address', 'menuWebApp'],
  ['PI: automatic updates on or off', 'menuAuto']
];
const RELEASE_NOTE = 'Version 3.3: the proforma now prints on 3 pages, so each trainee is 4 pages, exactly 2 double-sided sheets (consent backed by proforma page 1, then pages 2 and 3), with no blank pages. Version 3.2: duplex layout. Version 3.1: the consent form prints on one A4 page. Version 3.0: Data tab in the PI app (answers without names or numbers, for live statistics on the phone). Version 2.9: the PI app forms list shows names and can be filtered by pilot or main link, or searched. Version 2.8: the PI app prints filled forms: each trainee\u2019s consent form and proforma together, one at a time or all at once. Version 2.7: printable proforma (Annexure A of the ASRB synopsis, word for word): blank for hard copies, a filled copy for each trainee after sending, and "PI: printable forms for the board (PDF)" makes consent plus proforma for every response in Drive. Version 2.6: the consent screen is Annexure B of the ASRB synopsis word for word, and can be printed (filled in, or blank for hard copies). Version 2.5: "PI: set the web app address": paste the Web app URL from Deploy > Manage deployments once, and every link (survey, pilot, debug, PI app) uses it. Fixes links that showed "Page not found". Version 2.4: the PI app connects by its link alone, no code: "PI: my phone app link" gives a private link; "PI: disconnect all phones" makes it stop working. Version 2.3: PI phone app (dashboard and link sharing). Connect a phone once with a code from "PI: connect my phone"; the app shows counts, flags and the links, never names or mobile numbers. Version 2.2: debug link for testing (works even when the survey is closed; answers go to a separate DEBUG tab, are never counted or exported, and no name or mobile number is kept; the page shows the worked-out scores after each test). Version 2.1: updates now install themselves every hour (switch in the menu); the Dashboard shows the script version. Version 2.0 replaced the dual-practice survey with the screen time study: 1-month screening question, consent with name and mobile number, Sections 1 to 5 of the revised Annexure A, pilot link, factor sums and means, flags for fast and repeat responses, dashboard by department and PGY, SPSS and Excel export.';
function exports_() {
  return { VERSION: CFG.VERSION, RELEASE_NOTE: RELEASE_NOTE, SCHEMA_VER: CFG.SCHEMA_VER, MENU: CFG.MENU, MENU_ITEMS: MENU_ITEMS,
    setup: setup, setupQuiet: setupQuiet, doPost: doPost, doGet: doGet, menuRefresh: menuRefresh, menuLink: menuLink, menuExport: menuExport,
    menuLive: menuLive, menuNames: menuNames, menuErase: menuErase, menuClearDebug: menuClearDebug, menuPhone: menuPhone, menuPhoneOff: menuPhoneOff, menuWebApp: menuWebApp, menuForms: menuForms, menuAuto: menuAuto, onOpen: onOpen };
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

function whenOf_(k) { return k === 'dept_other' ? 'dept = 99' : ''; }
function codebookRows_() {
  var rows = [['response_id', 'Response number', 'text', '', '', 'assigned by the workbook'], ['submitted_at', 'Date and time received (Pakistan time)', 'text', '', '', 'workbook'],
    ['pilot', 'Came through the pilot link', 'number', '0 = main link; 1 = pilot link', '', 'survey link (pilot responses are part of the main sample)'],
    ['duration_sec', 'Seconds from consent to send', 'number', '', '', 'survey page clock']];
  FIELDS.forEach(function (f) {
    if (f.store === 'register') return;
    var codes = f.codes ? f.codes.map(function (c) { return c[0] + ' = ' + c[1]; }).join('; ') : f.type === 'int' ? 'whole number, ' + f.min + ' to ' + f.max : f.type === 'dec' ? 'hours a day, 0 to ' + f.max + ', two decimals' : '';
    var src = f.sec === 's2' || f.sec === 's3' ? 'Annexure A, MIES (Zhao et al. 2023) as adapted' : f.sec === 'screen' ? 'exclusion criterion (synopsis)' : 'Annexure A';
    rows.push([f.key, (f.n ? f.n + '. ' : '') + f.label, f.type === 'text' ? 'text' : 'number', codes, whenOf_(f.key), src]);
  });
  DERIVED.forEach(function (d) { rows.push([d.key, d.label, 'number', d.codes ? d.codes.map(function (c) { return c[0] + ' = ' + c[1]; }).join('; ') : '', '', 'worked out by the workbook; synopsis operational definitions']); });
  rows.push(['flag_fast', 'Finished in under ' + CFG.FAST_SECONDS + ' seconds', 'number', '0 = no; 1 = yes', '', 'workbook check, not an exclusion']);
  rows.push(['flag_dup', 'Same name or mobile number as an earlier response', 'number', '0 = no; 1 = yes', '', 'workbook check; the PI decides which to keep']);
  rows.push(['dup_of', 'Earlier response with the same name or mobile number', 'text', '', 'flag_dup = 1', 'workbook check']);
  return rows;
}

// A workbook that ran the dual-practice survey (version 1) is cleared for this study. Empty old tabs are deleted;
// an old tab that holds rows is kept, renamed DPS_OLD_<name>, and never touched again.
function fromDps_(ss, P) {
  if (P.getProperty('SYSTEM') === CFG.SYSTEM) return '';
  var r = ss.getSheetByName('RESPONSES');
  if (!r) return '';
  var head = r.getRange(1, 1, 1, Math.max(1, r.getLastColumn())).getValues()[0].map(String);
  if (head.indexOf('dp') < 0 && head.indexOf('js1') < 0) return '';
  var kept = [];
  OLD_TABS.forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) return;
    var hasRows = (n === 'RESPONSES' || n === 'REGISTER') && sh.getLastRow() > 1;
    if (hasRows) { var nm = 'DPS_OLD_' + n, k = 2; while (ss.getSheetByName(nm)) nm = 'DPS_OLD_' + n + '_' + (k++); sh.setName(nm); kept.push(nm); return; }
    if (ss.getSheets().length === 1) ss.insertSheet('LOG');
    ss.deleteSheet(sh);
  });
  P.setProperty('NAMES', 'on');                         // PI, 21 Dec 2026: ethics approval in place, names collected
  return kept.length ? 'kept with their rows: ' + kept.join(', ') : 'old empty tabs removed';
}

// ---------------------------------------------------------------- setup (safe to repeat)
function setup() {
  var P = props_(), ui = ui_(), me = me_();
  var pi = (P.getProperty('PI_EMAIL') || '').toLowerCase();
  if (pi && me && pi !== me) { ui.alert('Not allowed', 'This workbook belongs to ' + pi + '. Only that account can run setup.', ui.ButtonSet.OK); return; }
  var r = setupCore_();
  var deployed = !!deploymentId_();
  ui.alert('Set up complete', 'Version ' + CFG.VERSION + (isTest_() ? ' (TEST copy)' : '') + ': ' + CFG.SHORT + '.\n\nSurvey: ' + (on_('LIVE') ? 'OPEN' : 'CLOSED') + '\nName register: ' + (on_('NAMES') ? 'ON' : 'OFF') +
    '\nAutomatic updates: ' + autoText_() +
    (r.moved ? '\n\nThe dual-practice survey has been replaced (' + r.moved + ').' : '') +
    (deployed ? '\n\nNothing else is needed: the survey link is unchanged. "' + CFG.MENU + ' > PI: survey, pilot and debug links, QR posters" shows the links.'
      : '\n\nNext: Deploy > New deployment > Web app (Execute as Me, Anyone), then "' + CFG.MENU + ' > PI: survey, pilot and debug links, QR posters".'), ui.ButtonSet.OK);
}
// The same set-up with no pop-ups: run by an automatic update (no one is at the screen).
function setupQuiet() { return setupCore_(); }
function setupCore_() {
  var P = props_(), me = me_();
  if (!P.getProperty('PI_EMAIL') && me) P.setProperty('PI_EMAIL', me);
  var ss = ss_();
  ss.setSpreadsheetTimeZone(TZ);
  var moved = fromDps_(ss, P);
  tab_(TABS.R, R_HEAD);
  var g = tab_(TABS.G, G_HEAD);
  var c = tab_(TABS.C, C_HEAD);
  var rows = codebookRows_();
  if (c.getMaxRows() < rows.length + 1) c.insertRowsAfter(c.getMaxRows(), rows.length + 1 - c.getMaxRows());
  if (c.getLastRow() > 1) c.getRange(2, 1, c.getLastRow() - 1, C_HEAD.length).clearContent();
  c.getRange(2, 1, rows.length, C_HEAD.length).setValues(rows);
  dash_();
  tab_(TABS.S, S_HEAD);
  tab_(TABS.X, X_HEAD);
  tab_(TABS.L, L_HEAD);
  var blank = ss.getSheetByName('Sheet1');
  if (blank && ss.getSheets().length > 1 && blank.getLastRow() === 0) ss.deleteSheet(blank);
  // The register holds names and mobile numbers: only the owner may edit it, and it stays hidden.
  var prot = g.protect().setDescription('Name register: PI only');
  try { prot.removeEditors(prot.getEditors()); if (prot.canDomainEdit()) prot.setDomainEdit(false); } catch (e) { /* owner always keeps access */ }
  try { g.hideSheet(); } catch (e) { /* hiding is a courtesy, the protection is the control */ }
  [TABS.R, TABS.C, TABS.S, TABS.L, TABS.X].forEach(function (n) {
    var p = ss.getSheetByName(n).protect().setDescription(n + ': written by the script only');
    try { p.removeEditors(p.getEditors()); } catch (e) { /* ignore */ }
  });
  if (P.getProperty('LIVE') === null) P.setProperty('LIVE', 'on');
  if (P.getProperty('NAMES') === null) P.setProperty('NAMES', 'on');
  P.setProperties({ SCHEMA_VER: String(CFG.SCHEMA_VER), VERSION: CFG.VERSION, SYSTEM: CFG.SYSTEM });
  if (P.getProperty('AUTO_UPDATE') === null) P.setProperty('AUTO_UPDATE', 'on');
  autoTrigger_();
  refresh_();
  log_('setup', 'version ' + CFG.VERSION + (moved ? '; dual-practice survey replaced, ' + moved : ''));
  return { moved: moved };
}

// ---------------------------------------------------------------- the survey page talks to these
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// The hourly clock calls doGet too (the Loader's only free entry point); a clock event carries triggerUid.
function doGet(e) {
  if (e && e.triggerUid) { autoUpdate_(false); return null; }
  return json_({ ok: true, system: CFG.SYSTEM, version: CFG.VERSION });
}
function doPost(e) {
  var req;
  try { req = JSON.parse(e && e.postData ? e.postData.contents : ''); } catch (err) { return json_({ ok: false, code: 'bad', error: 'Bad request.' }); }
  if (!req || typeof req !== 'object') return json_({ ok: false, code: 'bad', error: 'Bad request.' });
  if (props_().getProperty('SCHEMA_VER') !== String(CFG.SCHEMA_VER)) return json_({ ok: false, code: 'setup', error: 'The survey is being updated. Your answers are kept on this phone; try again later.' });
  if (req.op === 'hello') return json_({ ok: true, system: CFG.SYSTEM, version: CFG.VERSION, live: on_('LIVE'), names: on_('NAMES'), test: isTest_() });
  if (req.op === 'submit') return json_(submit_(req));
  if (req.op === 'screenout') return json_(screenout_(req));
  if (req.op === 'pi') return json_(piSummary_(req));
  if (req.op === 'forms') return json_(piForms_(req));
  if (req.op === 'data') return json_(piData_(req));
  return json_({ ok: false, code: 'bad', error: 'Unknown request.' });
}

// "No" to the 1-month question: only the event is counted (time, request number, which link). No answers are kept.
function screenout_(req) {
  var rid = String(req.rid || '');
  if (!/^[0-9a-f]{16,40}$/.test(rid)) return { ok: false, code: 'bad', error: 'Bad request.' };
  if (req.debug) return { ok: true, debug: true };            // a debug run is never counted
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return { ok: false, code: 'busy', error: 'Busy.' }; }
  try {
    var sh = tab_(TABS.S, S_HEAD), have = rows_(sh);
    for (var i = 0; i < have.length; i++) if (String(have[i].rid) === rid) return { ok: true, again: true };
    append_(sh, { time: now_(), rid: rid, pilot: req.pilot ? 1 : 0 });
  } finally { lock.releaseLock(); }
  try { refresh_(); } catch (err) { log_('dashboard error', String(err && err.message || err)); }
  return { ok: true };
}

function nameKey_(n) { return String(n || '').toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim(); }
function submit_(req) {
  if (req.debug) return debugSubmit_(req);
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
    // Repeat check against the register: same mobile number, or same name. Both rows are kept; the PI decides.
    var dupOf = '', dupBy = [];
    if (ctx.names) {
      var reg = rows_(tab_(TABS.G, G_HEAD)), nk = nameKey_(a.p_name);
      for (i = 0; i < reg.length && !dupOf; i++) {
        var byPhone = a.p_phone && phone_(String(reg[i].p_phone).replace(/^'/, '')) === a.p_phone, byName = nk && nameKey_(reg[i].p_name) === nk;
        if (byPhone || byName) { dupOf = String(reg[i].response_id); if (byName) dupBy.push('name'); if (byPhone) dupBy.push('mobile number'); }
      }
    }
    var row = Object.assign({ response_id: id, submitted_at: now_(), pilot: req.pilot ? 1 : 0, duration_sec: secs, device: dh, rid: rid, build: String(req.build || '').slice(0, 20),
      flag_fast: secs !== '' && secs < CFG.FAST_SECONDS ? 1 : 0, flag_dup: dupOf ? 1 : 0, dup_of: dupOf ? dupOf + ' (same ' + dupBy.join(' and ') + ')' : '' }, derive_(a));
    DATA_KEYS.forEach(function (k) { row[k] = a[k] === undefined ? '' : a[k]; });
    append_(r, row);
    var regRow = { response_id: id, consent_at: now_(), p_name: ctx.names ? (a.p_name || '') : '', p_phone: ctx.names && a.p_phone ? "'" + a.p_phone : '' };
    CONSENT.forEach(function (c) { regRow[c[0]] = a[c[0]] || 0; });
    append_(tab_(TABS.G, G_HEAD), regRow);
  } finally { lock.releaseLock(); }
  log_('response', id + (req.pilot ? ' (pilot link)' : ''));   // the event only, never the answers, the name or the number
  try { refresh_(); } catch (err) { log_('dashboard error', String(err && err.message || err)); }
  return { ok: true, id: id };
}

// Debug link: same checks as a real answer, but it goes to the DEBUG tab only. No closed-survey refusal, no one-per-phone
// rule, no repeat check, nothing in the register. The worked-out values are sent back so the page can show them.
function debugSubmit_(req) {
  var rid = String(req.rid || '');
  if (!/^[0-9a-f]{16,40}$/.test(rid)) return { ok: false, code: 'bad', error: 'Bad request.' };
  var ctx = { names: on_('NAMES') };
  var a = clean_(req.a || {}, ctx);
  var errors = validate_(a, ctx);
  if (Object.keys(errors).length) return { ok: false, code: 'invalid', errors: errors, error: 'Some answers need attention.' };
  var secs = Number(req.secs);
  secs = secs >= 0 && secs < 7 * 86400 ? Math.round(secs) : '';
  var d = derive_(a), lock = LockService.getScriptLock(), id;
  try { lock.waitLock(20000); } catch (err) { return { ok: false, code: 'busy', error: 'Busy, trying again shortly.' }; }
  try {
    var sh = tab_(TABS.X, X_HEAD), have = rows_(sh), max = 0;
    for (var i = 0; i < have.length; i++) {
      if (String(have[i].rid) === rid) return { ok: true, debug: true, id: String(have[i].debug_id), derived: d, again: true };
      var n = Number(String(have[i].debug_id).replace('DBG-', '')); if (n > max) max = n;
    }
    id = 'DBG-' + ('0000' + (max + 1)).slice(-4);
    var row = Object.assign({ debug_id: id, submitted_at: now_(), duration_sec: secs, build: String(req.build || '').slice(0, 20), rid: rid }, d);
    DATA_KEYS.forEach(function (k) { row[k] = a[k] === undefined ? '' : a[k]; });
    append_(sh, row);
  } finally { lock.releaseLock(); }
  log_('debug answer', id);
  try { refresh_(); } catch (err) { log_('dashboard error', String(err && err.message || err)); }
  return { ok: true, debug: true, id: id, derived: d };
}
function menuClearDebug() {
  if (!piOnly_()) return;
  var ui = ui_(), sh = ss_().getSheetByName(TABS.X), n = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
  if (!n) { ui.alert('Nothing to clear', 'There are no debug answers.', ui.ButtonSet.OK); return; }
  if (ui.alert('Clear debug answers?', n + ' debug answers will be removed from the DEBUG tab. Study responses are not touched.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { sh.getRange(2, 1, sh.getLastRow() - 1, sh.getMaxColumns()).clearContent(); } finally { lock.releaseLock(); }
  log_('debug cleared', n + ' debug answers');
  refresh_();
  ui.alert('Cleared', n + ' debug answers removed.', ui.ButtonSet.OK);
}

function menuWebApp() {
  if (!piOnly_()) return;
  var ui = ui_(), now = deploymentId_();
  var r = ui.prompt('Web app address', 'In Apps Script: Deploy > Manage deployments > click the active deployment > copy the "Web app" URL (it ends in /exec). Paste it here.' +
    (now ? '\n\nThe links now use a web app ending ...' + now.slice(-6) + '.' : ''), ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var m = /\/macros\/s\/([A-Za-z0-9_-]{20,})\/exec/.exec(String(r.getResponseText() || '').trim());
  if (!m) { ui.alert('Not changed', 'That is not a Web app URL. It looks like https://script.google.com/macros/s/.../exec', ui.ButtonSet.OK); return; }
  props_().setProperty('WEBAPP_ID', m[1]);
  log_('web app address set', '...' + m[1].slice(-6));
  ui.alert('Saved', 'All links now use this web app. Next: "' + CFG.MENU + ' > PI: survey, pilot and debug links, QR posters" for the survey links, and "PI: my phone app link" for your app.', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- PI phone app
// The PI's app link carries a long random key (48 hex). Opening it connects the phone; no code to type. The Sheet keeps
// the key in its private script settings so the menu can show the same link again, and checks phones against its hash.
// "PI: disconnect all phones" deletes the key: every connected phone and the old link stop working; the menu then makes a new one.
function piKey_() {
  var P = props_(), k = P.getProperty('PI_KEY');
  if (!/^[0-9a-f]{48}$/.test(k || '')) {
    k = sha_(Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + Date.now()).slice(0, 48);
    P.setProperties({ PI_KEY: k });
    P.setProperty('PHONE_' + sha_('phone:' + k).slice(0, 40), now_());
    log_('PI app link made', '');
  }
  return k;
}
function piLink_() { var d = deploymentId_(); return d ? CFG.APP_URL + 'pi.html?d=' + d + '&k=' + piKey_() : ''; }
function menuPhone() {
  if (!piOnly_()) return;
  var ui = ui_(), link = piLink_();
  if (!link) { ui.alert('Not deployed yet', 'Deploy the web app first: Deploy > New deployment > Web app, Execute as Me, Who has access Anyone. Then use this menu again.', ui.ButtonSet.OK); return; }
  ui.alert('Your PI app link', 'Open this link on your phone (send it to yourself on WhatsApp). The app opens connected; then add it to your Home Screen.\n\n' + link +
    '\n\nThis link is private: anyone who has it sees the dashboard (counts, flags and survey links; never names or mobile numbers). If it ever goes to someone else, use "PI: disconnect all phones" and get a new link here.', ui.ButtonSet.OK);
}
function phoneKeys_() { var all = props_().getProperties(), k = []; Object.keys(all).forEach(function (x) { if (x.indexOf('PHONE_') === 0) k.push(x); }); return k; }
function menuPhoneOff() {
  if (!piOnly_()) return;
  var ui = ui_(), keys = phoneKeys_();
  if (!keys.length) { ui.alert('No phones connected', 'No phone is connected to the PI app.', ui.ButtonSet.OK); return; }
  if (ui.alert('Disconnect all phones?', 'Every phone loses the PI app at its next refresh, and the old link stops working. "PI: my phone app link" then gives a new link.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  keys.forEach(function (k) { props_().deleteProperty(k); });
  props_().deleteProperty('PI_KEY');
  log_('phones disconnected', '');
  ui.alert('Done', 'All phones disconnected. Use "PI: my phone app link" for a new link.', ui.ButtonSet.OK);
}
function phoneOk_(token) { token = String(token || ''); return /^[0-9a-f]{48}$/.test(token) && props_().getProperty('PHONE_' + sha_('phone:' + token).slice(0, 40)) !== null; }
function dayOf_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').slice(0, 10); }
function timeOf_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v || ''); }
function piSummary_(req) {
  if (!phoneOk_(req.token)) return { ok: false, code: 'auth', error: 'This link no longer works. In the Sheet use "' + CFG.MENU + ' > PI: my phone app link" and open the new link.' };
  var resp = rows_(tab_(TABS.R, R_HEAD)), n = resp.length;
  var pilot = resp.filter(function (r) { return String(r.pilot) === '1'; }).length;
  var count = function (key) { return fieldOf_(key).codes.map(function (c) { return [c[1], resp.filter(function (r) { return String(r[key]) === String(c[0]); }).length]; }); };
  var days = [], byDay = {}, last = '';
  resp.forEach(function (r) { var d = dayOf_(r.submitted_at); byDay[d] = (byDay[d] || 0) + 1; var t = timeOf_(r.submitted_at); if (t > last) last = t; });
  for (var i = 13; i >= 0; i--) { var d = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd'); days.push([d, byDay[d] || 0]); }
  var flags = [];
  resp.forEach(function (r) {
    if (String(r.flag_fast) === '1') flags.push([String(r.response_id), 'Finished in ' + Math.round(Number(r.duration_sec) / 6) / 10 + ' minutes (under ' + CFG.FAST_SECONDS / 60 + ')']);
    if (String(r.flag_dup) === '1') flags.push([String(r.response_id), 'Repeat of ' + r.dup_of]);
  });
  return { ok: true, at: now_(), version: CFG.VERSION, title: CFG.SHORT, target: CFG.TARGET, test: isTest_(), live: on_('LIVE'), names: on_('NAMES'), auto: autoText_(),
    n: n, main: n - pilot, pilot: pilot, screened: rows_(tab_(TABS.S, S_HEAD)).length, debug: rows_(tab_(TABS.X, X_HEAD)).length, last: last,
    days: days, dept: count('dept'), pgy: count('pgy'), flags: flags,
    links: { main: surveyLink_(false), pilot: surveyLink_(true), debug: surveyLink_('debug') } };
}

// ---------------------------------------------------------------- dashboard
function dash_() { var ss = ss_(); return ss.getSheetByName(TABS.D) || ss.insertSheet(TABS.D); }
function pct_(n, d) { return d ? Math.round(1000 * n / d) / 10 + '%' : ''; }
function refresh_() {
  var resp = rows_(tab_(TABS.R, R_HEAD)), n = resp.length, outs = rows_(tab_(TABS.S, S_HEAD)).length, dbg = rows_(tab_(TABS.X, X_HEAD)).length;
  var pilot = resp.filter(function (r) { return String(r.pilot) === '1'; }).length;
  var out = [
    [CFG.SHORT + (isTest_() ? ' (TEST copy)' : ''), '', ''],
    ['Updated', now_(), ''],
    ['Survey', on_('LIVE') ? 'OPEN' : 'CLOSED', ''],
    ['Name register', on_('NAMES') ? 'ON' + (props_().getProperty('ETHICS_REF') ? ' (' + props_().getProperty('ETHICS_REF') + ')' : '') : 'OFF', ''],
    ['Workbook script', 'version ' + CFG.VERSION, props_().getProperty('AUTO_LAST') || ''],
    ['Automatic updates', autoText_(), ''],
    ['', '', ''],
    ['Responses received (main + pilot)', n + ' of ' + CFG.TARGET, pct_(n, CFG.TARGET)],
    ['  through the main link', n - pilot, ''],
    ['  through the pilot link', pilot, ''],
    ['Screened out (under 1 month in post)', outs, 'not counted'],
    ['Debug answers (DEBUG tab)', dbg, 'not study data'],
    ['', '', ''],
    ['By department', 'Responses', 'Share']
  ];
  var dept = fieldOf_('dept'), pgy = fieldOf_('pgy');
  dept.codes.forEach(function (c) {
    var k = resp.filter(function (r) { return String(r.dept) === String(c[0]); }).length;
    out.push(['  ' + c[1], k, pct_(k, n)]);
  });
  out.push(['', '', ''], ['By year of residency', 'Responses', 'Share']);
  pgy.codes.forEach(function (c) { var k = resp.filter(function (r) { return String(r.pgy) === String(c[0]); }).length; out.push(['  ' + c[1], k, pct_(k, n)]); });
  out.push(['', '', ''], ['Flags (for your decision; nothing is removed)', '', '']);
  var flags = [];
  resp.forEach(function (r) {
    if (String(r.flag_fast) === '1') flags.push([String(r.response_id), 'Finished in ' + r.duration_sec + ' seconds (under ' + CFG.FAST_SECONDS + ')', '']);
    if (String(r.flag_dup) === '1') flags.push([String(r.response_id), 'Repeat of ' + r.dup_of, '']);
  });
  if (!flags.length) flags.push(['None', '', '']);
  out = out.concat(flags);
  var sh = dash_();
  if (sh.getMaxRows() < out.length + 2) sh.insertRowsAfter(sh.getMaxRows(), out.length + 2 - sh.getMaxRows());
  if (sh.getMaxColumns() < 3) sh.insertColumnsAfter(sh.getMaxColumns(), 3 - sh.getMaxColumns());
  sh.clear();
  sh.getRange(1, 1, out.length, 3).setValues(out);
  return { n: n, pilot: pilot, out: outs, flags: flags[0][0] === 'None' ? 0 : flags.length };
}
function menuRefresh() { if (!piOnly_()) return; var r = refresh_(); ui_().alert('Dashboard updated', r.n + ' of ' + CFG.TARGET + ' responses (' + r.pilot + ' through the pilot link). Screened out: ' + r.out + '. Flags: ' + r.flags + '.', ui_().ButtonSet.OK); }

// ---------------------------------------------------------------- links and posters
// The address the PI pasted (from Deploy > Manage deployments) wins: Google's own guess can name an old deployment.
function deploymentId_() {
  var saved = props_().getProperty('WEBAPP_ID');
  if (/^[A-Za-z0-9_-]{20,}$/.test(saved || '')) return saved;
  var url = ScriptApp.getService().getUrl() || '';
  var m = /\/macros\/s\/([A-Za-z0-9_-]{20,})\/(exec|dev)/.exec(url);
  return m && m[2] === 'exec' ? m[1] : '';
}
function surveyLink_(pilot) { var d = deploymentId_(); return d ? CFG.APP_URL + '?d=' + d + (pilot === 'debug' ? '&debug=1' : pilot ? '&pilot=1' : '') : ''; }
function menuLink() {
  if (!piOnly_()) return;
  var link = surveyLink_(false), pl = surveyLink_(true), ui = ui_();
  if (!link) { ui.alert('Not deployed yet', 'Deploy the web app first: Deploy > New deployment > type Web app, Execute as Me, Who has access Anyone > Deploy. Then use this menu again.', ui.ButtonSet.OK); return; }
  ui.alert('Survey links', 'MAIN survey link (send or print this):\n' + link + '\n\nPILOT link (answers are marked as pilot and still count towards ' + CFG.TARGET + '):\n' + pl +
    '\n\nDEBUG link (for you only, to test; works even when the survey is closed; answers go to the DEBUG tab and are never counted or exported; do not share):\n' + surveyLink_('debug') +
    '\n\nPrintable QR posters (open on a computer and print):\nMain: ' + link + '&poster=1\nPilot: ' + pl + '&poster=1' +
    (on_('LIVE') ? '' : '\n\nThe survey is CLOSED: the links show "closed" until you open it.') + (isTest_() ? '\n\nThis is the TEST copy: use these links only for practice.' : ''), ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- switches
function menuLive() {
  if (!piOnly_()) return;
  var ui = ui_(), open = on_('LIVE');
  if (ui.alert(open ? 'Close the survey?' : 'Open the survey?', open ? 'Both links will show "The survey is closed". Answers waiting on phones are kept there until you open it again.' : 'Anyone with a link can answer.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  props_().setProperty('LIVE', open ? 'off' : 'on');
  log_('survey ' + (open ? 'closed' : 'opened'), '');
  refresh_();
  ui.alert('Done', 'Survey is now ' + (open ? 'CLOSED' : 'OPEN') + '.', ui.ButtonSet.OK);
}
function menuNames() {
  if (!piOnly_()) return;
  var ui = ui_(), P = props_();
  if (on_('NAMES')) {
    if (ui.alert('Turn the name register OFF?', 'New responses will be consented by the four ticks only, with no name or mobile number (so repeat responses can no longer be spotted). Names already in the register stay there.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
    P.setProperty('NAMES', 'off'); log_('names off', ''); refresh_();
    ui.alert('Done', 'Name register is OFF.', ui.ButtonSet.OK);
    return;
  }
  var r = ui.prompt('Turn the name register ON', 'Names and mobile numbers are identifiers. Type the ethics approval reference that covers collecting them (for example UHS/IRB/2026/123).', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var ref = String(r.getResponseText() || '').trim();
  if (ref.length < 3) { ui.alert('Not changed', 'No reference typed. The name register stays OFF.', ui.ButtonSet.OK); return; }
  P.setProperties({ NAMES: 'on', ETHICS_REF: ref.slice(0, 80) });
  log_('names on', 'reference ' + ref.slice(0, 80));
  refresh_();
  ui.alert('Done', 'Name register is ON. The survey asks each PG for a name and mobile number, kept only in the hidden REGISTER tab.', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- export for SPSS and Excel
function csvCell_(v) { var s = v === undefined || v === null ? '' : String(v).replace(/[\r\n]+/g, ' '); return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function exportCols_() { return R_HEAD.filter(function (k) { return k !== 'device' && k !== 'rid' && k !== 'build'; }); }
function colInfo_(k) {
  var f = fieldOf_(k), d = null, i;
  for (i = 0; i < DERIVED.length; i++) if (DERIVED[i].key === k) d = DERIVED[i];
  if (k === 'response_id') return { label: 'Response number', str: true };
  if (k === 'submitted_at') return { label: 'Date and time received', str: true };
  if (k === 'pilot') return { label: 'Came through the pilot link', codes: [[0, 'Main link'], [1, 'Pilot link']] };
  if (k === 'duration_sec') return { label: 'Seconds from consent to send' };
  if (k === 'flag_fast') return { label: 'Flag: finished in under ' + CFG.FAST_SECONDS + ' seconds', codes: [[0, 'No'], [1, 'Yes']] };
  if (k === 'flag_dup') return { label: 'Flag: same name or mobile number as an earlier response', codes: [[0, 'No'], [1, 'Yes']] };
  if (k === 'dup_of') return { label: 'Earlier response with the same name or mobile number', str: true };
  if (d) return { label: d.label, codes: d.codes, dec: /_mean$/.test(k) };
  return { label: (f.n ? (f.sec === 's2' ? 'CL' : f.sec === 's3' ? 'TS' : f.sec === 's4' ? 'Q' : 'S5.') + f.n + '. ' : '') + f.label, codes: f.codes, str: f.type === 'text', dec: f.type === 'dec' };
}
function spsText_(s) { return "'" + String(s).replace(/'/g, "''").slice(0, 250) + "'"; }
function cellText_(v) { if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm'); return v === undefined || v === null ? '' : String(v).replace(/[\r\n]+/g, ' '); }
function buildExport_() {
  var cols = exportCols_(), rows = rows_(tab_(TABS.R, R_HEAD)), widths = {};
  var lines = [cols.join(',')];
  rows.forEach(function (r) { lines.push(cols.map(function (k) { var s = cellText_(r[k]); if (!widths[k] || s.length > widths[k]) widths[k] = s.length; return csvCell_(s); }).join(',')); });
  var vars = [], vl = [], val = [];
  cols.forEach(function (k) {
    var ci = colInfo_(k);
    vars.push('  ' + k + ' ' + (ci.str ? 'A' + Math.max(1, Math.min(255, widths[k] || 1)) : 'F' + Math.max(4, Math.min(40, (widths[k] || 2) + 1)) + (ci.dec ? '.2' : '.0')));
    vl.push('  ' + k + ' ' + spsText_(ci.label));
    if (ci.codes) val.push('  ' + k + ' ' + ci.codes.map(function (c) { return c[0] + ' ' + spsText_(c[1]); }).join(' '));
  });
  var sps = ['* ' + CFG.SHORT + ': SPSS syntax made by the workbook on ' + now_() + '.',
    '* Put this file and STS_data.csv in one folder and change the folder in the CD line below.',
    '* Blank = not asked (for example dept_other when dept is not 99); SPSS reads these as system-missing.',
    "CD 'C:/STS'.",
    "GET DATA /TYPE=TXT /FILE='STS_data.csv' /ENCODING='UTF8' /ARRANGEMENT=DELIMITED /DELCASE=LINE /FIRSTCASE=2 /DELIMITERS=\",\" /QUALIFIER='\"'",
    ' /VARIABLES='].concat(vars).concat(['.', 'VARIABLE LABELS']).concat(vl.map(function (x, i) { return x + (i === vl.length - 1 ? '.' : ' /'); }))
    .concat(val.length ? ['VALUE LABELS'].concat(val.map(function (x, i) { return x + (i === val.length - 1 ? '.' : ' /'); })) : [])
    .concat(['EXECUTE.', "SAVE OUTFILE='STS_data.sav'.", '']).join('\r\n');
  var cb = codebookRows_().filter(function (r) { return cols.indexOf(r[0]) >= 0; });
  var cbCsv = [C_HEAD.join(',')].concat(cb.map(function (r) { return r.map(csvCell_).join(','); })).join('\r\n') + '\r\n';
  var table = [cols].concat(rows.map(function (r) { return cols.map(function (k) { return r[k] instanceof Date ? cellText_(r[k]) : (r[k] === undefined ? '' : r[k]); }); }));
  return { csv: lines.join('\r\n') + '\r\n', sps: sps, codebook: cbCsv, n: rows.length, xlsx: xlsx_([['Responses', table], ['Codebook', [C_HEAD].concat(cb)]]) };
}

// A small .xlsx (Office Open XML) made with no library: inline strings, numbers as numbers, header row bold.
function xmlEsc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
function colName_(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function sheetXml_(table) {
  var rows = table.map(function (r, ri) {
    return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
      var ref = colName_(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
      if (v === '' || v === null || v === undefined) return '';
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>';
      return '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + xmlEsc_(v) + '</t></is></c>';
    }).join('') + '</row>';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>' + rows + '</sheetData></worksheet>';
}
function xlsx_(sheets) {
  var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
  var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
    sheets.map(function (s, i) { return '<sheet name="' + xmlEsc_(s[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
  var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
    '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>';
  var X = 'application/xml';
  var blobs = [Utilities.newBlob(ct, X, '[Content_Types].xml'), Utilities.newBlob(rels, X, '_rels/.rels'), Utilities.newBlob(wb, X, 'xl/workbook.xml'),
    Utilities.newBlob(wbRels, X, 'xl/_rels/workbook.xml.rels'), Utilities.newBlob(styles, X, 'xl/styles.xml')];
  sheets.forEach(function (s, i) { blobs.push(Utilities.newBlob(sheetXml_(s[1]), X, 'xl/worksheets/sheet' + (i + 1) + '.xml')); });
  return Utilities.zip(blobs, 'STS_data.xlsx').setContentType('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
function menuExport() {
  if (!piOnly_()) return;
  var x = buildExport_(), folder;
  try { folder = DriveApp.createFolder('STS export ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm')); }
  catch (e) { ui_().alert('Export needs Drive permission', 'Google refused to create the export folder: ' + String(e.message || e).slice(0, 300) + '\n\nIn Extensions > Apps Script > Project Settings, tick "Show appsscript.json", open it and add the line\n"https://www.googleapis.com/auth/drive",\nto oauthScopes. Save, then run the export again and allow access.', ui_().ButtonSet.OK); return; }
  folder.createFile('STS_data.csv', x.csv, MimeType.CSV);
  folder.createFile('STS_syntax.sps', x.sps, MimeType.PLAIN_TEXT);
  folder.createFile('STS_codebook.csv', x.codebook, MimeType.CSV);
  folder.createFile(x.xlsx);
  log_('export', x.n + ' responses');
  ui_().alert('Export ready', x.n + ' responses exported, with no names or mobile numbers.\n\nIn Google Drive, folder "' + folder.getName() + '":\n- STS_data.csv\n- STS_syntax.sps (open in SPSS, change the CD folder, Run All)\n- STS_codebook.csv\n- STS_data.xlsx (Excel: responses and codebook)', ui_().ButtonSet.OK);
}

// ---------------------------------------------------------------- automatic updates
// Every hour the workbook fetches the published script. A version that is higher, starts, and sets up without an
// error replaces the running one in the Loader's own storage (the running copy is kept for "PI: undo last update").
// If set-up fails, the old version is put back. Each install is written to LOG and shown on the Dashboard.
const UPDATE_URL = 'https://raw.githubusercontent.com/IR1S-VIR1S/dps-survey/main/script/DPS_Survey.gs';
const CHUNK_ = 7000;                                    // the Loader's piece size
function vnum_(v) { return String(v || '0').split('.').map(function (x) { return Number(x) || 0; }); }
function newer_(a, b) { a = vnum_(a); b = vnum_(b); for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y; } return false; }
function storeCopy_(slot, code) {
  var P = props_(), old = Number(P.getProperty(slot + '_N') || 0), n = Math.ceil(code.length / CHUNK_), set = {};
  for (var i = 0; i < n; i++) set[slot + '_' + i] = code.slice(i * CHUNK_, (i + 1) * CHUNK_);
  set[slot + '_N'] = String(n); set[slot + '_SHA'] = sha_(code);
  P.setProperties(set);
  for (var j = n; j < old; j++) P.deleteProperty(slot + '_' + j);
}
function readStored_(slot) {
  var P = props_(), n = Number(P.getProperty(slot + '_N') || 0), code = '';
  if (!n) return null;
  for (var i = 0; i < n; i++) code += P.getProperty(slot + '_' + i) || '';
  return sha_(code) === P.getProperty(slot + '_SHA') ? code : null;
}
function autoText_() {
  var P = props_();
  if (P.getProperty('AUTO_UPDATE') === 'off') return 'OFF (install by hand: PI: install update)';
  if (P.getProperty('AUTO_TRIGGER_ERR')) return 'NOT RUNNING: add the script.scriptapp line to appsscript.json, then PI: set up or repair';
  return 'ON (checked every hour)';
}
// Makes sure exactly one hourly clock exists while automatic updates are on, and none while off.
function autoTrigger_() {
  var P = props_(), want = P.getProperty('AUTO_UPDATE') !== 'off';
  try {
    var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'doGet'; });
    if (!want) mine.forEach(function (t) { ScriptApp.deleteTrigger(t); });
    else { mine.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); }); if (!mine.length) ScriptApp.newTrigger('doGet').timeBased().everyHours(1).create(); }
    P.deleteProperty('AUTO_TRIGGER_ERR');
  } catch (e) { P.setProperty('AUTO_TRIGGER_ERR', String(e && e.message || e).slice(0, 200)); }
}
// Returns { status: off | busy | unreachable | broken | current | noloader | installed | failed, version, note }.
function autoUpdate_(manual) {
  var P = props_();
  if (!manual && P.getProperty('AUTO_UPDATE') === 'off') return { status: 'off' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { status: 'busy' };
  try {
    var code, ex;
    try {
      var r = UrlFetchApp.fetch(UPDATE_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) return { status: 'unreachable', note: 'GitHub answered ' + r.getResponseCode() };
      code = r.getContentText();
    } catch (e) { return { status: 'unreachable', note: String(e && e.message || e) }; }
    try {
      ex = new Function(code + '\n;return exports_();')();
      ['setup', 'setupQuiet', 'doPost', 'doGet'].forEach(function (k) { if (typeof ex[k] !== 'function') throw new Error('it lacks ' + k); });
    } catch (e) { log_('automatic update refused', 'the published script does not start: ' + String(e && e.message || e).slice(0, 150)); return { status: 'broken' }; }
    if (!newer_(ex.VERSION, CFG.VERSION)) return { status: 'current', version: CFG.VERSION };
    var cur = readStored_('CODE');
    if (!cur) return { status: 'noloader' };
    var before = { CODE_SHA: P.getProperty('CODE_SHA'), MENU_ITEMS: P.getProperty('MENU_ITEMS'), MENU_NAME: P.getProperty('MENU_NAME'), INSTALLED: P.getProperty('INSTALLED'), AUTO_LAST: P.getProperty('AUTO_LAST') };
    var when = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    storeCopy_('PREV', cur);
    storeCopy_('CODE', code);
    P.setProperties({ CODE_SHA: sha_(code), MENU_ITEMS: JSON.stringify((ex.MENU_ITEMS || []).slice(0, 12)), MENU_NAME: ex.MENU || CFG.MENU,
      INSTALLED: 'version ' + ex.VERSION + (ex.RELEASE_NOTE ? ': ' + ex.RELEASE_NOTE : '') + ' (' + when + ', automatic)',
      AUTO_LAST: 'updated automatically to ' + ex.VERSION + ' on ' + when });
    try { ex.setupQuiet(); }
    catch (e) {
      storeCopy_('CODE', cur);
      Object.keys(before).forEach(function (k) { if (before[k] === null) P.deleteProperty(k); else P.setProperty(k, before[k]); });
      log_('automatic update undone', 'version ' + ex.VERSION + ' stopped during set-up: ' + String(e && e.message || e).slice(0, 150) + '; version ' + CFG.VERSION + ' kept');
      return { status: 'failed', version: ex.VERSION };
    }
    log_('automatic update', 'version ' + CFG.VERSION + ' -> ' + ex.VERSION + (ex.RELEASE_NOTE ? ': ' + String(ex.RELEASE_NOTE).slice(0, 300) : ''));
    return { status: 'installed', version: ex.VERSION, note: ex.RELEASE_NOTE || '' };
  } finally { lock.releaseLock(); }
}
function menuAuto() {
  if (!piOnly_()) return;
  var ui = ui_(), P = props_(), on = P.getProperty('AUTO_UPDATE') !== 'off';
  if (ui.alert(on ? 'Turn automatic updates OFF?' : 'Turn automatic updates ON?', on ? 'New versions will then wait until you use "PI: install update".'
    : 'The workbook will check every hour and install a new version by itself (you can undo it from the menu).', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  P.setProperty('AUTO_UPDATE', on ? 'off' : 'on');
  autoTrigger_();
  log_('automatic updates ' + (on ? 'off' : 'on'), '');
  refresh_();
  ui.alert('Done', 'Automatic updates: ' + autoText_(), ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- printable forms for the board
// Consent (Annexure B, with the trainee's name, ticks and date) followed by the proforma (Annexure A, as answered),
// one pair per response, in PDFs of up to 40 responses each, saved in a new Drive folder. Debug answers are not included.
function dmy_(v) { if (v instanceof Date) return Utilities.formatDate(v, TZ, 'dd-MM-yyyy'); var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
function formsHtml_(list) {
  return '<html><head><meta charset="utf-8"><style>' + FORM_CSS + '</style></head><body>' + list.map(function (x) { return formHtml_(x.a, x.o); }).join('') + '</body></html>';
}
function buildForms_() {
  var resp = rows_(tab_(TABS.R, R_HEAD)), reg = {}, out = [];
  rows_(tab_(TABS.G, G_HEAD)).forEach(function (g) { reg[String(g.response_id)] = g; });
  resp.forEach(function (r) {
    var g = reg[String(r.response_id)] || {}, a = {};
    Object.keys(r).forEach(function (k) { a[k] = r[k]; });
    CONSENT.forEach(function (c) { a[c[0]] = g[c[0]]; });
    a.p_name = g.p_name || '';
    out.push({ a: a, o: { ref: String(r.response_id) + (String(r.pilot) === '1' ? ' (pilot)' : ''), date: dmy_(g.consent_at || r.submitted_at), online: true } });
  });
  return out;
}
// PI app: the list of responses, or the filled consent + proforma pages for chosen ones (all when ids is 'all').
// These pages carry names; only a phone holding the PI app key gets them. Debug answers are never included.
function piForms_(req) {
  if (!phoneOk_(req.token)) return { ok: false, code: 'auth', error: 'This link no longer works. In the Sheet use "' + CFG.MENU + ' > PI: my phone app link" and open the new link.' };
  var all = buildForms_();
  if (!req.ids) return { ok: true, list: all.map(function (x) { return [String(x.a.response_id), x.o.date, String(x.a.pilot) === '1' ? 1 : 0, String(x.a.p_name || '')]; }) };
  var pick;
  if (req.ids === 'blank') pick = [{ a: {}, o: {} }];
  else {
    var want = req.ids === 'all' ? null : [].concat(req.ids).map(String).slice(0, 500);
    pick = all.filter(function (x) { return !want || want.indexOf(String(x.a.response_id)) >= 0; });
    log_('forms printed (PI app)', pick.length + ' response(s)' + (req.pdf ? ', PDF' : ''));
  }
  if (!req.pdf) return { ok: true, n: pick.length, html: pick.map(function (x) { return formHtml_(x.a, x.o); }).join('') };
  // iPhone: Home Screen apps cannot print a page, so the Sheet makes a PDF the phone hands to its share sheet (Print is there).
  var name = (req.ids === 'blank' ? 'STS blank forms' : pick.length === 1 ? 'STS form ' + pick[0].a.response_id : 'STS forms ' + pick.length) + '.pdf';
  var pdf = Utilities.newBlob(formsHtml_(pick), 'text/html', 'forms.html').getAs('application/pdf');
  return { ok: true, n: pick.length, name: name, pdf: Utilities.base64Encode(pdf.getBytes()) };
}
// PI app Data tab: every answer and worked-out score, one row per response, without names or mobile numbers
// (those live only in the register). Debug answers are not included.
function piData_(req) {
  if (!phoneOk_(req.token)) return { ok: false, code: 'auth', error: 'This link no longer works. In the Sheet use "' + CFG.MENU + ' > PI: my phone app link" and open the new link.' };
  var keys = ['response_id', 'pilot', 'duration_sec', 'flag_fast', 'flag_dup'].concat(DATA_KEYS).concat(DERIVED.map(function (d) { return d.key; }));
  var rows = rows_(tab_(TABS.R, R_HEAD)).map(function (r) { return keys.map(function (k) { var v = r[k]; return v instanceof Date ? timeOf_(v) : v === undefined ? '' : v; }); });
  var labels = {};
  FIELDS.forEach(function (f) { if (f.codes && f.store !== 'register') labels[f.key] = f.codes; });
  return { ok: true, keys: keys, rows: rows, labels: labels, target: CFG.TARGET };
}
function menuForms() {
  if (!piOnly_()) return;
  var ui = ui_(), list = buildForms_();
  if (!list.length) { ui.alert('No responses yet', 'There are no responses to print.', ui.ButtonSet.OK); return; }
  if (ui.alert('Printable forms', list.length + ' responses: consent form and proforma for each, in PDF files in a new Drive folder.\n\nThe consent pages carry the trainees\u2019 names. Keep the folder private and share the files only with the board.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var folder = DriveApp.createFolder('STS printable forms ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm')), files = [];
  for (var i = 0; i < list.length; i += 40) {
    var part = list.slice(i, i + 40), name = 'STS forms ' + part[0].o.ref.split(' ')[0] + ' to ' + part[part.length - 1].o.ref.split(' ')[0];
    var pdf = Utilities.newBlob(formsHtml_(part), 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf');
    folder.createFile(pdf); files.push(name + '.pdf');
  }
  log_('printable forms', list.length + ' responses, ' + files.length + ' file(s)');
  ui.alert('Printable forms ready', 'In Google Drive, folder "' + folder.getName() + '":\n- ' + files.join('\n- ') + '\n\nOpen a file and print it (A4).', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- erase test responses
function menuErase() {
  if (!piOnly_()) return;
  var ui = ui_(), r = ui.prompt('Erase all responses', 'This removes every response, every register row and the screened-out count. A full copy of the workbook is made first.\n\nType ERASE to go on.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK || String(r.getResponseText()).trim() !== 'ERASE') { ui.alert('Nothing erased', 'You did not type ERASE.', ui.ButtonSet.OK); return; }
  var ss = ss_(), copyName = ss.getName() + ' backup before erase ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm');
  try { DriveApp.getFileById(ss.getId()).makeCopy(copyName); }
  catch (e) { ui.alert('Nothing erased', 'The backup copy could not be made: ' + (e.message || e), ui.ButtonSet.OK); return; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var n = 0;
  try {
    [TABS.R, TABS.G, TABS.S].forEach(function (t) {
      var sh = ss.getSheetByName(t); if (!sh) return;
      var lr = sh.getLastRow(); if (t === TABS.R) n = Math.max(0, lr - 1);
      if (lr > 1) sh.getRange(2, 1, lr - 1, sh.getMaxColumns()).clearContent();
    });
  } finally { lock.releaseLock(); }
  log_('erase', n + ' responses; backup "' + copyName + '"');
  refresh_();
  ui.alert('Erased', n + ' responses removed. Backup: "' + copyName + '" in your Drive. Delete it when you are sure.\n\nPhones that already answered will say "already sent"; on those phones use the survey page in a private tab to answer again.', ui.ButtonSet.OK);
}
