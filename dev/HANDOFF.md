# HANDOFF: DPS survey

## 4 Nov 2026: version 1.0 (script), page build 1b6cb5d8f28a
Built from the synopsis (Annexure A and B) and the PI's interview answers; see STUDY-SPEC.md.

Decisions
- PGs self-fill on their own phones; no login, no PIN. Answers wait on the phone if there is no signal and are sent later.
- English only. "Don't know / Prefer not to say" removed. Printed cut-offs applied (14 to 23 inadequate; 7 to 12 dissatisfied); totals exported too.
- Exact hours a week and income (no upper limits) plus non-overlapping bands. Age 22 to 45. "No impact" stands alone. Flag under 180 seconds; straight-lining; same name.
- No screening questions; no pilot link (pilot done); no study code on the link; only the PI sees data.
- Survey OPEN at setup (PI instruction). Name register OFF at setup: the PI asked for it on without ethics review; it was left OFF because names would sit beside admissions of private practice. Turning it on asks for the ethics reference.
- Consent screen institution: Lahore General Hospital, Lahore. Study run independently with a hospital collaboration letter; no ethics committee approval recorded yet.

Tests
- dev/test/run.js (script, Loader, PSPP check of the SPSS export): 114/114.
- dev/test/e2e.js (Chromium at 390 x 844): 67/67, three runs.

Not verified on a real phone (Android or iPhone). Not verified in IBM SPSS (PSPP only).

Known issue in other apps on the same site: the Bari Discharge service worker deletes every other cache on ir1s-vir1s.github.io when it updates (TBDM's does the same). This page recovers by loading from the network, but offline opening of this survey can fail after such an update until it is opened online once.
