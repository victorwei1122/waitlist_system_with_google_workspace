# MGSA Pickup Soccer — Project State (`PROJECT_STATE.md`)

> **Last Updated:** `2026-12-06`
> **Application Version:** `1.6.8` (`package.json`, `src/app/Code.gs`, `docs/TDD_V1.6.8.md`)
> **Primary Branch:** `main` (`origin/main`)

---

## Stage Status Overview

| Stage | Scope | Status | Verified Commit / Evidence |
| :--- | :--- | :---: | :--- |
| **T0** | Baseline Acceptance Verification (V1.6.7) | **COMPLETE (Immutable)** | `2bb824f` — [`docs/testing/reports/T0/`](../testing/reports/T0/) |
| **T1** | Test Infrastructure, Layer Runners, Coverage & CI (V1.6.8) | **SIGNED OFF (Immutable)** | `41a7da7f964b483b222ea7da28c93038735fcc68` — CI Run [`47737725711`](https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47737725711) (`success`). Infrastructure & CI: `PASS`; Local ATs: `49 FULL / 7 PARTIAL`. |
| **T2** | Targeted Unit & Integration Gap Closure (V1.6.8) | **AUTHORIZED / READY TO START** | Carrying forward the 6 local partial ATs (`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-55`, `AT-56`); `AT-54` live concurrency assigned to live integration/E2E. |
| **T4** | Live QA Playwright E2E (`J1`–`J7`) | **EXECUTED (`7/7` PASS)** | [`docs/testing/reports/T4/T4_E2E_Test_Report.md`](../testing/reports/T4/T4_E2E_Test_Report.md) |

---

## Current Verified Local Baseline (as of T1 Sign-Off `41a7da7`)
- **Runtime:** Node.js `v22.17.0` / npm `10.9.2`
- **Local Automated Tests (`npm test`):** `10` test files, `18` suites, **`44` unique tests** (`44` pass, `0` fail, `0` skip)
- **Backend `.gs` V8 Coverage (`src/**/*.gs` only):**
  - `src/app/Code.gs`: `3,175 / 3,824` lines (`83.03%`), `231 / 254` funcs (`90.94%`)
  - `src/profile-master/ProfileMaster.gs`: `208 / 232` lines (`89.66%`), `21 / 25` funcs (`84.00%`)
  - **Combined Backend `.gs`:** `3,383 / 4,056` lines (**`83.41%`**), `781 / 1,194` branches (`65.41%`), `252 / 279` funcs (`90.32%`)
  - Excluded from V8 CommonJS coverage: `src/app/Index.html` (`1,408` lines), `src/app/Admin.html` (`1,082` lines).
- **Acceptance Criteria (`AT-01`–`AT-56`):** `49` `FULL` locally, `7` `PARTIAL` locally (tracked in [`CARRY_FORWARD_GAPS.md`](CARRY_FORWARD_GAPS.md)).
