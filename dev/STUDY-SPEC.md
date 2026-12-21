# STUDY SPEC: PG Screen Time Survey (STS)

Version 2.0, 21 Dec 2026 (as built). Replaces the dual-practice survey (version 1.0, which held no data) in the same repository and workbook.

Source: revised synopsis "Academic and Non-Academic Total Screen Time of Postgraduate Trainees and Its Impact on Their Clinical Training Quality at a Tertiary Care Hospital in Punjab, Pakistan" (Synopsis_Irfan_v5_IRB_revised, Annexures A and B) and the PI's interview answers of 21 Dec 2026.

## Settings
| Setting | Value |
|---|---|
| Response IDs | STS-0001 onwards |
| Target | 157 (main + pilot links together) |
| Institution on consent | Lahore General Hospital, Lahore |
| Age | 22 to 45 |
| Name register | ON by default (PI: ethics approval done; PI sole data handler). Name + Pakistani mobile number, REGISTER tab only |
| Survey | OPEN at setup (live directly, no test copy) |
| Pilot link | `&pilot=1`; answers stored with pilot = 1 and counted towards 157 (PI decision). The 10 pilot PGs refill online |

## Flow
Screening (at least 1 month in post; No ends with a thank-you and only a count in SCREENED_OUT) > consent (4 ticks, name, mobile) > Section 1 demographics (17 departments + Other) > Section 2 cl1 to cl14 > Section 3 ts1 to ts7 > Section 4 q1 to q4 bands, q5a and q5b device hours (decimal, 1:30 accepted, q5a not above q5b) > Section 5 s5_study and four weekly-activity items > review > send. Every question compulsory. Wording exactly as Annexure A; s5_study bands kept as printed (they skip more than 2 to under 3 hours).

## Derived (workbook)
cl_sum (14 to 70), cl_mean (1 to 5), ts_sum (7 to 35), ts_mean (1 to 5), nonacad_excess (q2 > 2 h). No tertile cut-offs.

## Checks (flags, nothing removed)
flag_fast (under 240 s, pilot minimum was 6 min); flag_dup + dup_of (same name or mobile number as an earlier response); one response per phone (device hash refusal).

## Dashboard
n of 157, main vs pilot, screened out, by department, by PGY, flag list.

## Export (PI menu)
STS_data.csv, STS_syntax.sps, STS_codebook.csv, STS_data.xlsx (Responses + Codebook). No names, numbers, device or request ids.
