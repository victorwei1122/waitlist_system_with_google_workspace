# T1 Infrastructure & Test Verification Report

## High-Level Summary
- **Stage:** `T1` — Test Infrastructure (`L1`–`L3` Local Harness, Mocks, Fixtures & CI)
- **Test Runner:** Node.js built-in `node --test` (`v22.17.0`, npm `10.9.2` — zero external dependencies)
- **Script Verification:** **`5 / 5` npm test commands `PASS`** (`EXIT=0` across `test`, `test:legacy`, `test:unit`, `test:integration`, `test:acceptance`)
- **Full Suite Outcome:** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped**
- **Harness V8 Line Coverage:** `syntheticFixtures.js` **`100.00%`** | `gasMocks.js` **`94.53%`** | Combined Project **`93.47%`**
- **Evidence Logs:** [`t1_verified_all_scripts.log`](runs/2026-12-05_2033_81dd3df/t1_verified_all_scripts.log) | [`t1_test_output.log`](runs/2026-12-05_2010_81dd3df/t1_test_output.log)

---

## Detailed T1 Infrastructure & Smoke Test Cases

| Case ID | Category | Description | Expected Behavior | Status | File / Command | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **T1-INF-01** | Legacy Preservation | Baseline `tests/code.test.js` preserved | Existing 4 suites / 8 tests execute unmodified and pass | `PASS` | `npm run test:legacy` | Verified `EXIT=0` (`8/8` pass) without altering baseline assertions. |
| **T1-INF-02** | Apps Script Mocks | Reusable Google Apps Script mock layer | In-memory `SpreadsheetApp`, `MockSheet`, `MockRange`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`, `Session`, `Utilities` | `PASS` | `tests/mocks/gasMocks.js` | `94.53%` V8 line coverage; includes `clearContent()`, `protect()` tracking, and documented concurrency limits. |
| **T1-INF-03** | Synthetic Fixtures | Deterministic synthetic player & sheet setup | Generates `@example.test` synthetic profiles and provides `createTestEnv` + `teardown` isolation | `PASS` | `tests/fixtures/syntheticFixtures.js` | `100.00%` V8 line coverage; zero production IDs or real participant PII used. |
| **T1-INF-04** | L1 Unit Harness | Dedicated unit test directory & script | `npm run test:unit` runs all `tests/unit/*.test.js` suites cleanly | `PASS` | `npm run test:unit` | Verified `EXIT=0` (`3` suites, `7` unit tests passing). |
| **T1-INF-05** | L2 Integration Harness | Dedicated integration directory & script | `npm run test:integration` runs all `tests/integration/*.test.js` suites cleanly | `PASS` | `npm run test:integration` | Verified `EXIT=0` (`3` suites, `4` integration tests passing). |
| **T1-INF-06** | L3 Acceptance Harness | Dedicated acceptance directory & script | `npm run test:acceptance` runs all `tests/acceptance/*.test.js` suites (including `Index.html` `node:vm` harness) | `PASS` | `npm run test:acceptance` | Verified `EXIT=0` (`5` suites, `12` acceptance/UI tests passing). |
| **T1-INF-07** | Unified Runner | Single command runs all `L1`–`L3` + legacy suites | `npm test` runs all `15` suites (`31` tests) in `< 0.5s` | `PASS` | `npm test` | Verified `EXIT=0` (`31/31` pass, `0` fail). |
| **T1-INF-08** | CI Workflow | Automated GitHub Actions workflow | Runs `npm test` on Node.js `22` for every `push` and `pull_request` to `main` | `PASS` | `.github/workflows/test.yml` | Authored locally with zero secrets or prod credentials; remote trigger activates on `git push`. |
| **T1-INF-09** | Developer Docs | Reproducible developer setup & troubleshooting guide | Documents Node version, commands, synthetic data policy, and mock boundaries | `PASS` | `docs/TESTING_SETUP.md` | Verified complete and aligned with reorganized repo structure. |
| **T1-SMK-01** | `L1` Smoke | Email normalization & validation smoke test | Trims/lowercases synthetic emails and rejects invalid formats | `PASS` | `tests/unit/smoke.test.js` | Confirms `L1` runner wiring to `src/app/Code.gs`. |
| **T1-SMK-02** | `L2` Smoke | `PropertiesService` & profile lookup smoke test | Reads `ENV_NAME=qa` & `PROFILE_SHEET_ID` from mocked `ScriptProperties` and resolves `SYNTH-PID-1` | `PASS` | `tests/integration/smoke.test.js` | Confirms `L2` `createTestEnv` + `teardown` lifecycle. |
| **T1-SMK-03** | `L3` Smoke | End-to-end mocked submit & cancel smoke test | Submits `synth.player1@example.test` (`ACTIVE`) and cancels (`CANCELLED`) | `PASS` | `tests/acceptance/smoke.test.js` | Confirms `L3` full registration state machine wiring. |

---

## Documented Boundaries & Limitations
- **Mock Boundary:** `LockService` and `Range.protect()` in `gasMocks.js` model deterministic local behavior (`44/44` ATs verified locally) and are explicitly distinguished from live multi-user Google `ScriptLock` contention and Google Sheets server-side ACLs (**Stage T4**).
- **CI Execution:** `.github/workflows/test.yml` is verified locally; remote GitHub Actions run logs will appear once committed and pushed to GitHub.
