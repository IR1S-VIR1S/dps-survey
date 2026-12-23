# HANDOFF: PG survey repository

## App build (23 Dec 2026, script unchanged 3.3)
Section 4 (continued): first step is to search Settings (iPhone "Screen Time", Android "Digital Wellbeing"); the demo types the search. Boxes on screen are Number 1 total (orange) above Number 2 study apps (teal), matching the phone and the demo tags; the printed proforma keeps a) academic, b) total. Tests: script 217/217, phone 179/179.

## 3.3 (23 Dec 2026)
Proforma on 3 compact pages (S1+S2 | S3+S4 Q1-4 | S4 Q5+S5). Each trainee = 4 pages = 2 duplex sheets, no blanks (user chose this over consent on its own sheet).

## 3.2 (23 Dec 2026)
Duplex printing: each trainee = 6 pages, 3 sheets. Page 1 consent, page 2 blank (back of consent), pages 3 to 6 proforma (S1 | S2 | S3 + S4 Q1-4 | S4 Q5 + S5 + footer). Applies to phone print, iPhone PDF and the board PDF menu. Consent-only or proforma-only prints have no blank. Tests: script 217/217, phone 177/177 (new duplex check).

## 23 Dec 2026: version 3.1 (script), page build 3afd6acd2abc: consent on one A4 page
- Consent page only (.pfc): body 10.5 pt (from 11.5), line height 1.3, tighter heading and paragraph spacing, page margins 15 mm (from 18). No words cut: Annexure B must stay word for word. The proforma is unchanged.
- Checked as one A4 page: blank and filled (long name), phone print and the Sheet's PDF page (Chromium render; Google's own converter not checked).
- run.js 217/217, e2e 176/176.

## 23 Dec 2026: version 3.0 (script), page build ef8c431ea498: Data tab
- New bottom tab Data (Home, Data, Links, Flags, Settings). op data sends every response's answers and scores with code labels, without names, numbers, consent ticks or phone ids.
- Shown, for All / Main / Pilot and with flagged responses kept or left out: objective 1 (self-report categories for total, non-academic, academic, bedtime; phone hours total, academic, non-academic as median (IQR) and mean +/- SD); objectives 2 and 3 (mean scores, Cronbach's alpha, Spearman or Pearson correlations of phone hours with both scores with 95% CI and p, scatter, scores by self-reported total category with Kruskal-Wallis); subgroups by gender, PGY, programme, department; CSV share of the selection.
- dev/src/stats.js (no libraries) checked against SciPy 1.18 by dev/test/stats_check.py: 10/10 (Spearman, Pearson with CI, Kruskal-Wallis, alpha, median, SD).
- The PI app now says when the Sheet is too old for a feature (forms need 2.9, Data needs 3.0). PI saw the pilot count on Home but no forms: most likely the Sheet had not yet installed 2.8.
- run.js 217/217, e2e 175/175.

## 23 Dec 2026: version 2.9 (script), page build bb3376db1def
- PI could not find the pilot responses in the forms list. List now reloads every time Links opens (it was kept from the first visit), shows the trainee name and a pilot label, has All / Pilot / Main tabs with counts and a search box; Print all becomes "Print these" for the current filter. op forms list adds the name.
- run.js 214/214, e2e 169/169.

## 23 Dec 2026: version 2.8 (script), page build f873522696d2: filled forms in the PI app
- Links tab: "Filled forms" lists every response (number, date, pilot) with Print, plus Print all; "Blank forms for hard copies" prints empty consent + proforma. Each print is the trainee's consent (name, ticks, date) followed by the filled proforma, from formHtml_ via op forms (PI key required; pages are fetched only when printing and cleared after).
- PI reported that the earlier print buttons did nothing: iPhone Home Screen apps cannot print a page. On iPhone/iPad the Sheet now returns a PDF (Utilities HTML-to-PDF, base64) and a second tap opens the share sheet (Print, Save to Files, WhatsApp). Other phones and computers print the page.
- This brings names to the PI app (filled consent pages only). Anyone with the PI app link can print them; "PI: disconnect all phones" if the link ever leaks.
- Not checked: Google's HTML-to-PDF output on a real iPhone. run.js 214/214, e2e 165/165.

## 23 Dec 2026: page build e91aaffdd187 (app only): start-up guard
- PI reported the app stuck on its loading screen for 6 minutes after sharing a link (a survey entry still arrived). Cause not reproduced here; likely a broken or hung download of a script, or an old saved copy during an update.
- boot.js on both pages: if a script fails while starting, or "Loading..." is still showing after 10 s, it shows "The app did not start" with Reload the app (unregisters the service worker, clears sts- caches, reloads; local storage kept).
- PI app: the reachability check has a 12 s limit, a request older than a minute no longer blocks Update, and an empty dashboard has a Try again button.
- Debug Fill now always gives study-app hours no more than the total (the earlier random retry could fail).
- e2e 161/161 (one run).

## 23 Dec 2026: page build 51634761dad3 (app only; script still 2.7)
- Section 4 question 5 (q5a, q5b) moved to its own screen 's4b' (app-side; shared sections unchanged): iPhone/Android tabs (chosen from the phone), step lists from Apple and Google support pages (Settings > Screen Time > See All App & Website Activity > Week; Settings > Digital Wellbeing & parental controls > tap chart/Dashboard), and a "Week total / 7" helper under each box.
- Looping 12-second demo on that screen: a drawn phone (no screenshots or logos) stepping through the four screens with a tap mark and synced captions; still frame when the phone asks for reduced motion.
- Page build ad980cbf7c6e: Section 4 questions 1 to 4 and all Section 5 questions are drop-downs too (every single choice in Sections 1, 4 and 5).
- Every Section 1 choice (gender, marital status, programme, department, year) is a drop-down button opening a pick list (page build e68cb5412ac7 for gender, marital, programme); a tap outside, Escape or the phone Back button closes it without changing anything.
- Test account in run.js and e2e.js is now pi@example.org.
- run.js 208/208, e2e 155/155 (one run).

## 23 Dec 2026: version 2.7 (script), page build 039acd57a888: printable proforma
- FORM_A (Annexure A of Synopsis_Irfan_ASRB.docx, word for word) and formHtml_ (consent + proforma as HTML) live in the shared slice, so the phone and the Sheet print the same pages. Paper specialty list has 5 boxes; other departments print as "Other (Specify): <department>".
- Phone: blank proforma at ?proforma=1 (PI app Links button), blank consent at ?form=1, thank-you screen prints the trainee's own consent and filled proforma.
- Sheet: "PI: printable forms for the board (PDF)" converts the forms page to PDF with Utilities blob getAs (no new scope), 40 responses per file, in a new Drive folder; names from the register; debug answers excluded. "PI: refresh the dashboard" removed from the menu (12-slot Loader limit; the dashboard refreshes on every response). Google's HTML-to-PDF conversion not tested here (Chromium render of the same HTML only).
- Exactness tests: every line of Annexure A (108) and B checked against the docx text, in the script and on the phone. run.js 208/208, e2e 141/141.

## 23 Dec 2026: version 2.6 (script), page build 134f1bbc7503: consent screen is Annexure B of Synopsis_Irfan_ASRB.docx word for word (FORM_B in the shared slice; tick labels "You have read..."; Institution "University Of Health Sciences" as printed there). Print or save: filled copy on the consent and thank-you screens, blank copy at ?form=1 (also a button in the PI app Links tab). A4, statement and signatures kept on one page. e2e checks every line against the docx text.

## 23 Dec 2026: page build c2c6365e78e7 (app only): iPhone Home Screen copy opened empty (separate storage; the key had been stripped from the address and the manifest start_url pointed at bare pi.html). Now the key stays in the address, pi.webmanifest has no start_url (iOS uses the added address), and the start screen has a paste-your-link box plus Paste from clipboard. e2e 134/134. Not checked on a real iPhone.

## 23 Dec 2026: page build 36cbb36f28ad (app only): debug link moved from the Links tab to a Settings button "Open debug survey" (indigo, PI only). e2e 131/131.

## 23 Dec 2026: version 2.5 (script), page build ea7dc17e963c: the PI's links returned Google "Page not found" (404, checked in a browser): ScriptApp.getService().getUrl() named a deployment that does not exist. New menu "PI: set the web app address" stores WEBAPP_ID from the pasted /exec URL; deploymentId_() uses it first. run.js 195/195, e2e 131/131.

## 23 Dec 2026: version 2.4 (script), page build 4ebde5338b26: no code. "PI: my phone app link" gives pi.html?d=...&k=<48-hex key>; opening it connects (key stored, removed from the address bar). Key kept in PI_KEY, phones checked against PHONE_<hash>. "PI: disconnect all phones" deletes both; the menu then makes a new link. op pair removed. run.js 193/193, e2e 131/131 (one run).

## 23 Dec 2026: page build a7eb104697ec: PI app says why a connect failed (no internet, slow, web app not open to Anyone, Sheet below 2.3); script unchanged.

## 23 Dec 2026: version 2.3 (script), PI phone app; page build d2d9cbfae40f
- New PI app at pi.html on the same site (own manifest, installable; same service worker). Look and colours follow TBDM Field: teal bar with update icon, status strip, number box, colour-meaning tiles, banded headings, bottom bar (Home, Links, Flags, Settings), night mode.
- Connect once: Sheet menu "PI: connect my phone" shows the app link and an 8-character code (15 minutes, one use, 5 wrong tries cancel it; only its hash is kept). The phone gets a random key; the Sheet keeps only its hash (PHONE_* properties). "PI: disconnect all phones" cuts every phone off.
- op pi returns counts, 14-day counts, department and PGY counts, flags (response numbers and reasons) and the three links. Never names or mobile numbers. The last copy is kept on the phone for no-signal viewing.
- Links tab: Share (phone share sheet), WhatsApp with an invitation text, Copy, QR on screen, Poster. Debug card: Share, Copy, QR only.
- Read-only: opening or closing the survey, export and erase stay in the Sheet.
- Tests: run.js 197/197; e2e 127/127, one run (PI's rule from 23 Dec: run the phone suite once unless there is a reason to repeat).

## 23 Dec 2026: version 2.2 (script), debug link; page build 2b27b4525785
- Debug link: the main link plus &debug=1, shown in "PI: survey, pilot and debug links, QR posters". Works when the survey is closed and on a phone that already answered; own storage on the phone (sts-*-dbg-*), so it never marks the phone as answered.
- Answers get the same checks, then go to a new DEBUG tab (DBG-0001...), with answers and worked-out values only: no name, mobile number or phone id. Never in RESPONSES, REGISTER, SCREENED_OUT, the target count or the export. Dashboard shows the debug count apart.
- Page in debug: amber bar with script version and page build; a Fill button fills each screen with valid test answers; after sending it shows the worked-out values returned by the workbook; Start a new test.
- New menu item "PI: clear debug answers" (PI only, OK/Cancel).
- Anyone holding the debug link can write to the DEBUG tab; it is never study data. Do not share it.
- Installs itself within an hour through the automatic updater (VERSION 2.2).
- Tests: run.js 177/177; e2e 88/88, three runs.

## 21 Dec 2026: Loader 3 (menu "Screen Time Survey") for a brand-new workbook
- The PI could not find the old workbook, so a new Sheet is set up from scratch: paste Loader.gs and appsscript.json, PI: install update once, then Deploy > New deployment. The old deployment link (if still alive) runs DPS 1.0 and must not be used.
- run.js 159/159 (adds the brand-new workbook path).

## 21 Dec 2026: version 2.1 (script), automatic updates
- PI's standing rule: updates install themselves; no visit to the Sheet. An hourly clock trigger calls the Loader's doGet with a clock event (triggerUid); the installed script fetches script/DPS_Survey.gs from raw.githubusercontent, installs it only if its VERSION is higher, it starts and exports setupQuiet; writes the Loader's own storage (CODE_*, PREV_* for undo, MENU_ITEMS, MENU_NAME, INSTALLED); runs setupQuiet (setup with no pop-ups) and puts the old version back if that throws. LOG and Dashboard record each install with its RELEASE_NOTE.
- Menu: "PI: automatic updates on or off" (default ON). No Loader change.
- Needs two manifest lines once: drive (export, erase) and script.scriptapp (the clock). Without the second, Dashboard and set-up say NOT RUNNING.
- Not signed: whoever can push to this repository controls the workbook script. Every later change must bump VERSION and RELEASE_NOTE or it will not install.
- Tests: run.js 153/153 (24 for automatic updates: same, higher, lower, broken, 404, GitHub down, failed set-up rolled back, no pop-up, data untouched, OFF/ON, non-PI refused, missing permission). e2e 78/78. Page build 30e0816bb085.

## 21 Dec 2026: version 2.0 (script), Screen Time Survey (STS)
Replaces the dual-practice survey (1.0, no data) for the MHPE screen time study; see STUDY-SPEC.md.

What changed
- script/DPS_Survey.gs keeps its file name so the Loader already in the workbook installs it ("PI: install update"). Menu renamed "Screen Time Survey".
- Setup recognises the old dual-practice tabs: empty ones are deleted, any holding rows are kept as DPS_OLD_*. Name register switched ON. Survey stays OPEN.
- New tab SCREENED_OUT (time, request id, link only). Dashboard by department and PGY with flags.
- Export adds an Excel copy (.xlsx built with Utilities.zip). Export and erase need the Drive scope: script/appsscript.json now lists https://www.googleapis.com/auth/drive; the PI adds that line to the workbook's manifest once.
- Page: storage and cache keys now start sts- (old dps- marks on test phones are ignored); screening step, Section 5, decimal hours and mobile number inputs; pilot link and pilot poster.

Tests
- dev/test/run.js (script, migration from 1.0, Loader, Excel read by openpyxl, SPSS export run in PSPP): 127/127.
- dev/test/e2e.js (Chromium at 390 x 844): 78/78, three runs.

Not verified on a real phone (Android or iPhone), in IBM SPSS (PSPP only) or in Excel itself (openpyxl only). The Drive scope step is untested in Google's runtime.

Known issue in other apps on the same site: the Bari Discharge and TBDM service workers delete every other cache on ir1s-vir1s.github.io when they update; this page then loads from the network until opened online once.

## 4 Nov 2026: version 1.0, dual-practice survey (DPS)
Superseded; see git history (commit 4b1e3ed).
