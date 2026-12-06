# T0 Risk Register

| Risk ID | Description | Related AT | Likelihood / Impact | Evidence | Mitigation | Owner Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R-01** | `ProfileMaster.gs` form sync logic has zero automated tests; a regression could duplicate `Player_ID`s or overwrite `Skill_Level_Audit`. | AT-08, AT-09 | Medium / High | `tests/code.test.js` never loads `ProfileMaster.gs`. | Add L2 unit/integration tests for `ProfileMaster.gs` in T2 + verify Form trigger in QA (T4). | Approve T2 scope |
| **R-02** | `Index.html` (1,273 lines) has zero automated UI/browser tests; `CLOSED` state or autocomplete regressions would go undetected. | AT-12, AT-44 | Medium / High | No Playwright or DOM tests exist. | Add Playwright E2E suite against isolated `QA` Web App in T4. | Approve T4 Playwright scope |
| **R-03** | Local `LockService` mock does not simulate real `ScriptLock` contention or interleaved requests. | AT-14, AT-35, AT-36 | Medium / High | `tests/code.test.js` uses synchronous boolean `lockAvailable`. | Add concurrent request test against `QA` Web App in T4. | Approve T4 concurrency test |
| **R-04** | No CI workflow (`.github/workflows/`) enforces `npm test` on PRs. | All | High / Medium | `.github/workflows/` absent in repo. | Add GitHub Actions workflow running `npm test` in T1. | Approve CI workflow in T1 |
| **R-05** | `QA` and `DEV` Script Properties / Form triggers must remain isolated from `PROD`. | All | Low / Critical | `env/{dev,qa,uat,prod}.json` created; `Index.html` renders `#envBadge`. | Verify `ENV_NAME=qa` badge and `PROFILE_SHEET_ID` in T4 before running E2E. | Confirm QA Script Properties |
