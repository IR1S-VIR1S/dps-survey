# PG Screen Time Survey (STS)

Survey page and workbook script for the MHPE study "Academic and Non-Academic Total Screen Time of Postgraduate Trainees and Its Impact on Their Clinical Training Quality at a Tertiary Care Hospital in Punjab, Pakistan" (PI: Dr Muhammad Irfan Alam). Version 2.0 replaced the earlier dual-practice survey in this repository.

- The page (this folder, served by GitHub Pages) is opened by postgraduate trainees from a link or QR code: `?d=<web app deployment id>`; the pilot link adds `&pilot=1`.
- `script/DPS_Survey.gs` (name kept for the Loader) is the workbook script; `script/Loader.gs` is pasted once into the workbook and installs it from here.
- `dev/` holds the page source, the build script and the tests. Build with `node dev/build.js`.
