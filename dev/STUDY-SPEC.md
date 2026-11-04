# STUDY SPEC: Dual Practice PG Survey (DPS)

Version 3, 4 Nov 2026 (as built). Source: synopsis "Dual Practice and Its Effects on Clinical Training Quality" (UHS, MHPE, file dated 6-4-2025), Annexure A proforma and Annexure B consent, plus your interview answers. Nothing here is built until you reply "go".

## 1. What gets built

| Part | What it is |
|---|---|
| Survey page | One web page PGs open from a link or QR on their own phone. No login, no PIN. About 10 minutes. If the signal drops, the answers wait on the phone and send when it returns. |
| Google Sheet | Owned by your Google account. Tabs: Responses, Register (names), Codebook, Dashboard, Log. Menu "DPS" for exports. |
| Exports | SPSS-ready CSV (numeric codes) + SPSS syntax file (.sps) with variable and value labels + codebook. |

Why not the TBDM-style field app: there is no data-entry staff, no visits and no follow-up. Roles, invitations and PINs would add steps for 244 respondents and give nothing back. The Sheet side keeps the TBDM pattern (one script, schema, menu, update codes, tests).

## 2. Study settings

| Setting | Value |
|---|---|
| Study code / ID | DPS, response IDs DPS-0001 onwards |
| Design | Analytical cross-sectional, one response per PG |
| Target | 244 complete responses (Dashboard shows progress) |
| Inclusion | Medical PGs, PGY-1 to PGY-5, public tertiary hospital |
| Exclusion | Incomplete responses: cannot occur, every item is compulsory. PGs on leave: no screening question (your choice); the app does not enforce this exclusion, so the Methods should say how it was applied |
| Ethics | Independent study (not UHS). Hospital collaboration letter in hand. That letter is site permission, not ethics committee review. Live link and NAMES_ENABLED stay OFF until an ethics committee approval or written exemption exists. [VERIFY: committee name, reference number, date] |
| Consent screen institution | Lahore General Hospital, Lahore |
| Pilot | Already done, content vetted. No pilot link. |
| Language | English only |
| Access to data | You only. No other accounts. |

## 3. Roles

| Role | Sees | Enters |
|---|---|---|
| Respondent (PG) | Consent screen and the four sections, then a thank-you screen. Cannot see or change anything after sending. | Own answers |
| PI (you) | Everything in the Sheet, including the Register | Nothing; exports and checks only |

## 4. Screens, in order

1. Information and consent (Annexure B text, shortened to fit a phone, full text one tap away). Four tick boxes, all required, plus participant name. No ticks, no survey.
2. Section 1 Demographics
3. Section 2 Clinical Supervision Quality (14 items)
4. Section 3 Job Satisfaction (7 items)
5. Section 4 Dual Practice (questions 2 to 5 appear only if Q1 = Yes)
6. Review and Send, then thank-you screen with no score shown

## 5. Fields

### Consent (stored in Register tab, not with answers)
| Key | Label | Type | Rule |
|---|---|---|---|
| con_read | I have read and understood the information | tick | required |
| con_agree | I voluntarily agree to participate | tick | required |
| con_withdraw | I understand I can withdraw at any time | tick | required |
| con_publish | I give permission for my anonymised data to be used in publications | tick | required |
| p_name | Participant's name | text | required, 2 to 60 letters |
| con_time | Consent date and time | auto | set on send |

### Section 1 Demographics
| Key | Label | Type | Codes / range | Required |
|---|---|---|---|---|
| age | Age (years) | whole number | 22 to 45 | yes |
| gender | Gender | single | 1 Male, 2 Female | yes |
| marital | Marital status | single | 1 Single, 2 Married | yes |
| program | Current residency programme | single | 1 MD/MS, 2 FCPS, 3 Clinical Diploma | yes |
| specialty | Postgraduation specialty | single | 1 Internal Medicine, 2 Surgery, 3 Paediatrics, 4 Obstetrics/Gynaecology, 9 Other | yes |
| specialty_other | Other specialty (specify) | text | shown if 9 | if 9 |
| pgy | Year of residency | single | 1 to 5 (PGY-1 to PGY-5) | yes |
| hospital | Hospital name | text | free text | no (optional, as printed) |

### Section 2 Clinical Supervision Quality (cl1 to cl14)
Question stem: "During your PG-ship year, how often do you experience these feelings or thoughts?"
Scale for every item: 5 Very often, 4 Often, 3 Sometimes, 2 Rarely, 1 Never. All required. "Don't know / Prefer not to say" removed (your choice).
Item wording exactly as Annexure A items 1 to 14.

### Section 3 Job Satisfaction (js1 to js7)
Same stem and scale. All required. Item wording exactly as Annexure A items 1 to 7.
Item js5 ("My PG-ship work makes me feel satisfied on my strengths and weaknesses to ensure my professional development") repeats most of supervision item 5. Pilot vetted; kept word for word (your decision).

### Section 4 Dual Practice
| Key | Label | Type | Codes / range | Required |
|---|---|---|---|---|
| dp | Do you engage in moonlighting (private practice / locum work)? | single | 1 Yes, 0 No | yes |
| dp_hours | Average hours spent moonlighting per week | whole number | 1 or more, no upper limit | if dp = 1 |
| dp_reason | Primary reason for moonlighting / dual practice | single | 1 Financial need, 2 Skill development, 3 Career networking, 4 Clinic owner, 9 Other | if dp = 1 |
| dp_reason_other | Other reason (specify) | text | shown if 9 | if 9 |
| dp_income | Estimated monthly income from dual practice (PKR) | whole number | 0 or more, no upper limit | if dp = 1 |
| dp_eff_* | How does moonlighting affect your residency duties? (choose all that apply) | multi, each 0/1 | dp_eff_focus Improves focus; dp_eff_none No impact; dp_eff_fatigue Causes fatigue/stress; dp_eff_hinder Hinders learning; dp_eff_other Other | at least one, if dp = 1 |
| dp_eff_other_txt | Other effect (specify) | text | shown if Other | if Other |

Rule: "No impact" stands alone; ticking it clears the other effects, and ticking another clears it.

## 6. Derived values (calculated in the Sheet, never typed)

| Key | Formula | Source |
|---|---|---|
| cl_total | cl1 + ... + cl14, range 14 to 70 | Synopsis, operational definitions |
| cl_cat | 0 Inadequate if cl_total 14 to 23; 1 Adequate if 24 to 70 | Printed cut-off (your choice) |
| js_total | js1 + ... + js7, range 7 to 35 | Synopsis, operational definitions |
| js_cat | 0 Dissatisfied if js_total 7 to 12; 1 Satisfied if 13 to 35 | Printed cut-off (your choice) |
| dp_hours_band | 1 under 10, 2 10 to 19, 3 20 to 29, 4 30 or more | Printed bands made non-overlapping |
| dp_income_band | 1 under 20,000; 2 20,000 to 49,999; 3 50,000 to 99,999; 4 100,000 or more | Printed bands made non-overlapping |

Note on cut-offs, one line only: the synopsis text calls these tertiles, but tertiles come from the collected data. Fixed cut-offs and data tertiles will usually differ, so the thesis must say which was used. The export also carries the totals, so SPSS tertiles remain possible. [VERIFY wording in your Methods]

## 7. Checks

On the phone, before Send: every required item answered; numbers inside range; "Other" text filled when Other chosen; Section 4 detail required only when dp = Yes.

In the Sheet (Dashboard flags, never auto-deleted):
| Flag | Rule |
|---|---|
| Same phone twice | A second response from the same browser is refused, with a message |
| Same name twice | Two Register rows with the same name: flagged for you to decide |
| Very fast | Completed in under 3 minutes |
| Straight-lining | All 21 Likert answers identical |
| Income without hours | Impossible by design; checked anyway |

## 8. Names and confidentiality

The name and consent ticks go to the Register tab with the response ID only. The Responses tab and every export have no name. The Register is hidden and protected, and only your account opens the Sheet.
Risk in one line: storing names makes the data confidential, not anonymous, and PGs may under-report private practice when named; the consent text must say "confidential" and not "anonymous".
Switch: name register OFF at setup. Turning it ON (menu: PI: name register on or off) asks for the ethics approval or exemption reference, which is kept and shown on the Dashboard. Survey link: OPEN at setup (PI's decision). If switched OFF, the name box disappears and consent is by ticks alone.

## 9. Exports (DPS menu, PI only)

1. SPSS CSV: one row per response, numeric codes, derived values included, no names, no free-text identifiers.
2. SPSS syntax (.sps): VARIABLE LABELS and VALUE LABELS for every coded field, plus a missing-value line for the dp-dependent fields when dp = 0.
3. Codebook tab and a codebook CSV matching section 5 and 6.

## 10. Running it

| Item | Plan |
|---|---|
| Google account owning the Sheet | dr.irfan@gmail.com |
| Survey page host | GitHub Pages on the account used for TBDM Field |
| Rollout | Test copy first (own Sheet and /test/ link), then live |
| Distribution | Link plus a printable QR poster for the wards |
| Link gate | None: anyone with the link can answer (your decision). Same-phone and same-name flags still apply. |

## 11. Open questions ([VERIFY])

1. Ethics committee approval or exemption: committee name, reference number, date. Live link and names stay OFF until then.
