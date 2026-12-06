# T3 Uncovered and Blocked ATs

- **Local `L1`–`L3` + `Index.html` VM Suite:** **`0` Uncovered / `0` Blocked** (`44 / 44` `AT-01`–`AT-44` `PASS` locally).
- **Live Google Cloud `QA` E2E Verification (`Stage T4`):**
  While locally covered via deterministic mocks and `node:vm`, the following 5 items also warrant live cloud verification in **Stage T4** against `config/env/qa.json`:
  - `AT-12` & `AT-44`: Live Chromium Playwright verification of multi-player UI & `CLOSED` disabled controls.
  - `AT-14` & `AT-36`: Live multi-process Google Apps Script `ScriptLock` contention.
  - `AT-33`: Live Google Sheets server-side Range Protection ACL enforcement.
