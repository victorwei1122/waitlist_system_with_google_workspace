# T1 Test Coverage Report

## High-Level Summary
- **Stage:** `T1` — Test Infrastructure (`L1`–`L3` Harness, Mocks, Fixtures & CI)
- **Executed Commands:**
  - `npm test` & layer scripts (`EXIT=0`) — [`t1_verified_all_scripts.log`](runs/2026-12-05_2033_81dd3df/t1_verified_all_scripts.log)
  - `node --test --experimental-test-coverage ...` (`EXIT=0`) — [`t1_verified_coverage.log`](runs/2026-12-05_2033_81dd3df/t1_verified_coverage.log)
- **Suite & Test Counts:** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped**

### Tool-Generated V8 Code Coverage

| File | Line % | Branch % | Functions % | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `src/app/Code.gs` | **90.00%** | **68.74%** | **91.28%** | Core Web App backend |
| `src/profile-master/ProfileMaster.gs` | **89.25%** | **50.82%** | **85.00%** | Player DB form-sync script |
| `tests/mocks/gasMocks.js` | **94.53%** | **91.40%** | **88.57%** | T1 Apps Script mock layer |
| `tests/fixtures/syntheticFixtures.js` | **100.00%** | **100.00%** | **100.00%** | T1 synthetic profile & env setup |
| **Combined Project** | **93.47%** | **75.22%** | **90.96%** | — |

---

## T1 Infrastructure & Smoke Test Cases

| Case ID | Description | Expected Behavior | Status | File / Command | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T1-INF-01** | Legacy baseline preservation | Existing `tests/code.test.js` runs unmodified (`4` suites, `8` tests) | `PASS` | `npm run test:legacy` | Verified `EXIT=0` (`8/8` pass) with zero edits to legacy assertions. |
| **T1-INF-02** | Apps Script mock harness | In-memory `SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`, `Session`, `Utilities` | `PASS` | `tests/mocks/gasMocks.js` | `94.53%` V8 line coverage; supports Range Protection tracking and `clearContent()`. |
| **T1-INF-03** | Synthetic fixture & teardown helper | Generates synthetic `@example.test` profiles and resets globals in `afterEach` | `PASS` | `tests/fixtures/syntheticFixtures.js` | `100.00%` V8 line coverage; ensures test isolation with zero real PII. |
| **T1-INF-04** | `L1` Unit runner script | Executes all `tests/unit/*.test.js` suites cleanly | `PASS` | `npm run test:unit` | Verified `EXIT=0` (`3` suites, `7` tests pass). |
| **T1-INF-05** | `L2` Integration runner script | Executes all `tests/integration/*.test.js` suites cleanly | `PASS` | `npm run test:integration` | Verified `EXIT=0` (`3` suites, `4` tests pass). |
| **T1-INF-06** | `L3` Acceptance runner script | Executes all `tests/acceptance/*.test.js` suites (including `Index.html` `node:vm` harness) | `PASS` | `npm run test:acceptance` | Verified `EXIT=0` (`5` suites, `12` tests pass). |
| **T1-INF-07** | Unified `npm test` command | Executes legacy + `L1` + `L2` + `L3` in a single deterministic run | `PASS` | `npm test` | Verified `EXIT=0` (`15` suites, `31/31` tests pass). |
| **T1-INF-08** | GitHub Actions CI workflow | Runs `npm test` on Node `22` for every push and PR to `main` | `PASS` | `.github/workflows/test.yml` | Authored locally with zero secrets or prod dependencies. |
| **T1-INF-09** | Developer testing documentation | Documents setup, commands, synthetic data policy, and mock boundaries | `PASS` | `docs/TESTING_SETUP.md` | Verified complete and aligned with repo structure. |
| **T1-SMK-01** | `L1` Unit smoke test | Normalizes/validates synthetic emails and rejects invalid input | `PASS` | `tests/unit/smoke.test.js` | Verifies `L1` harness wiring (`100%` line coverage). |
| **T1-SMK-02** | `L2` Integration smoke test | Reads `ENV_NAME=qa` & `PROFILE_SHEET_ID` from mocked `ScriptProperties` | `PASS` | `tests/integration/smoke.test.js` | Verifies `L2` mock & fixture lifecycle (`100%` line coverage). |
| **T1-SMK-03** | `L3` Acceptance smoke test | Submits (`ACTIVE`) and cancels (`CANCELLED`) synthetic registration | `PASS` | `tests/acceptance/smoke.test.js` | Verifies `L3` registration flow wiring (`100%` line coverage). |
