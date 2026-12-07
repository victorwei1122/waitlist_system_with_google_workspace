# T1 Verification Audit Report (Final Sign-Off — V1.6.8)

## 1. Exact Baseline

| Property | Verified Value |
| :--- | :--- |
| **Git Branch** | `main` (tracking `origin/main`) |
| **HEAD Commit SHA** | `a51d8736468d3b15690f782b98f7e4eef37c1d63` (`a51d873`) |
| **Application Version** | `1.6.8` (`package.json`, `src/app/Code.gs`, `docs/TDD_V1.6.8.md`) |
| **Node.js / npm Version** | `v22.17.0` / `10.9.2` |
| **Test Runner & Coverage Config** | Built-in `node --test` (`package.json` scripts); V8 coverage via `node --test --experimental-test-coverage --test-coverage-exclude="tests/**"` |
| **Commit Separation (Dec 5 vs. Dec 6)** | **Confirmed different commits:** Dec 5 V1.6.7 T1 ran on `81dd3dfe5b9f75cf2f7e7e495f7c09ecd4a0376f` (`31` tests); Dec 5 T0 Round 2 ran on `ec907f3` / finalized at `2bb824f` (`32` tests); Dec 6 V1.6.8 runs on `a51d8736468d3b15690f782b98f7e4eef37c1d63` (`44` tests). Historical Dec 5 artifacts remain preserved untouched. |
| **Working-Tree Status** | **Not clean** — `0` source/test/workflow files modified; `docs/TESTING_SETUP.md` and T1 report/evidence files remain uncommitted (see §7). |

---

## 2. Verified Facts vs. Unverified Claims

### Verified Facts
1. **All 5 local npm test commands pass (`EXIT=0`)** with exact totals: `legacy` (`8`) + `unit` (`11`) + `integration` (`12`) + `acceptance` (`13`) = **`44` unique tests** across **`18` suites** and **`10` test files**, matching `npm test` (`44` tests, `18` suites) with zero omission or duplication (`runs/2026-12-06_2130_a51d873/*.log`).
2. **Execution-order independence verified:** Running all 10 test files in reverse layer order (`acceptance` → `integration` → `unit` → `legacy`) exited `0`.
3. **Failure exit-code propagation verified:** Running an intentional failing assertion under `node --test` returned nonzero exit code `9`.
4. **Mock state reset verified:** `createTestEnv` calls `app.resetProfileCacheForTests_()`, creates fresh `MockSpreadsheet`/`MockSheet` instances, and `afterEach` calls `clearGasGlobals()`.
5. **T1-INF-09 documentation verified (`PASS`):** [`docs/TESTING_SETUP.md`](../../../TESTING_SETUP.md) has been updated and verified against V1.6.8 (all 10 test files, legacy/L1/L2/L3 layers, all 5 local npm test commands, `npm run test:e2e`, mock vs. live QA E2E distinction, and synthetic-data/PROD safety restrictions).
6. **Weighted backend `.gs` V8 line coverage verified:** `(3,175 + 208) / (3,824 + 232) = 3,383 / 4,056` = **`83.41%`** lines, **`65.41%`** branches (`781 / 1,194` per regenerated `coverage_all.lcov`), **`90.32%`** functions (`252 / 279`). Exact LCOV reproducibility commands are recorded in [`T1_Run_Manifest.json`](T1_Run_Manifest.json).
7. **Remote GitHub Actions CI verified on exact HEAD `a51d873`:** Run [`47735512180`](https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47735512180) (`Automated Tests`, `push` to `main`, `a51d873`) completed with **`conclusion=success`**.
8. **T0 baseline integrity verified:** `git diff --stat 2bb824f..HEAD -- docs/testing/reports/T0/` returned **0 modified files**; all T0 reports and historical raw logs remain untouched.

### Unverified / Explicitly Out-of-Scope for Local T1 Mocks
1. **Local mocks do NOT prove live Google Apps Script behavior:** `tests/mocks/gasMocks.js` explicitly documents that `LockService` is a single-threaded boolean stub and `Range.protect()` is a no-op stub. Real cloud concurrency, live Sheets Range Protection, real `HtmlService` browser rendering, and live Google Form submission are verified separately in Stage T4 (`docs/testing/reports/T4/T4_E2E_Test_Report.md`).
2. **`Index.html` (`1,408` lines) and `Admin.html` (`1,082` lines) are NOT instrumented by V8 CommonJS coverage** and are explicitly excluded from the `83.41%` backend `.gs` coverage metric.
3. **56 TDD V1.6.8 acceptance criteria ≠ 44 automated tests:** 44 unique automated test cases cover `AT-01`–`AT-56` unevenly (many tests bundle multiple criteria), and 7 V1.6.8 criteria (`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-54`, `AT-55`, `AT-56`) are currently `PARTIAL` locally (see §6).

---

## 3. Test Inventory Reconciliation (`31` → `32` → `44` Unique Tests)

Complete test-by-test inventory is recorded in [`T1_Test_Inventory.csv`](T1_Test_Inventory.csv).

- **V1.6.7 T1 Baseline (`81dd3df`, Dec 5):** `15` suites, `31` unique tests.
- **+1 Suite / +1 Test (`ec907f3` / `2bb824f`, T0 Round 2):** Added `L3 Acceptance — Team Threshold Workflow (AT-22, AT-23)` in `tests/acceptance/at_gap_coverage.test.js` (`31 → 32`).
- **+1 Suite / +8 Tests (V1.6.8):** Added `tests/integration/admin_console.test.js` (`L2/L3 Admin Console — PIN Auth, Manual Teams Editor & Schedule_Rules Management`, `AT-45`–`AT-52`) (`32 → 40`).
- **+1 Suite / +4 Tests (V1.6.8):** Added `tests/unit/late_cancellation.test.js` (`L1/L2 Audit_Log, Roster Freeze Rule & Finalized Vacancy Claiming (V1.6.8)`, `AT-53`–`AT-56` + stale cancel & No-Show regressions) (`40 → 44`).
- **Confirmation:** `44` represents **44 distinct, unique test cases** executed in a single `npm test` invocation—not an aggregate across multiple overlapping commands.

---

## 4. Coverage & Historical Reconciliation

Detailed per-file metrics and exact LCOV reproducibility commands are recorded in [`T1_Test_Coverage_Report.md`](T1_Test_Coverage_Report.md) and [`T1_Run_Manifest.json`](T1_Run_Manifest.json):
- **Production Backend `.gs` (Weighted):** `3,383 / 4,056` lines (**`83.41%`**), `781 / 1,194` branches (`65.41%`), `252 / 279` functions (`90.32%`).
- **Mocks & Fixtures (Separate — Never Combined):** `gasMocks.js` (`263 / 278`, `94.60%`), `syntheticFixtures.js` (`74 / 74`, `100.00%`).
- **Historical `90.00%` vs. `90.32%` Reconciliation (Dec 5 Raw Logs Untouched):**
  - `T1/runs/2026-12-05_2033_81dd3df/t1_verified_coverage.log` (`81dd3df`, `31` tests): `Code.gs` = `1,692 / 1,880` (`90.00%`; lines `1394-1399` uncovered).
  - `T0/runs/2026-12-05_2126_ec907f3/coverage_src_only.log` (`ec907f3`, `32` tests): Adding the `AT-22`/`AT-23` 40-player workflow test covered `Code.gs` lines `1394-1399` (`+6` lines), raising `Code.gs` to `1,698 / 1,880` (`90.32%`) and combined `.gs` to `1,864 / 2,066` (`90.22%`).
  - `T1/runs/2026-12-06_2130_a51d873/coverage_src_only.log` (`a51d873`, `44` tests): `Code.gs` = `3,175 / 3,824` (`83.03%`; `+1,477` covered lines, `+1,944` total lines), combined `.gs` = `3,383 / 4,056` (`83.41%`).

---

## 5. GitHub Actions Verification (`test.yml`)

- **Workflow File:** `.github/workflows/test.yml` (`Automated Tests`)
- **Triggers:** `push` (`branches: [main]`) and `pull_request` (`branches: [main]`) — verified.
- **Runtime:** `ubuntu-latest`, `actions/checkout@v6`, `actions/setup-node@v6` (`node-version: "22"`) — verified.
- **Dependency Installation:** Omitted intentionally because L1–L3 tests use Node.js 22's built-in `node:test` runner with zero runtime npm dependencies (`devDependencies` contains only `@playwright/test` for L4 E2E).
- **Test Command & Failure Propagation:** Runs `npm test` directly; any failing test exits nonzero and fails the GitHub Actions job.
- **Remote Execution Evidence:**
  - **Run ID:** `47735512180`
  - **URL:** https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47735512180
  - **Branch / Commit:** `main` / `a51d8736468d3b15690f782b98f7e4eef37c1d63`
  - **Result:** `completed` / **`success`**

---

## 6. Acceptance-Criteria Traceability Matrix (`AT-01` – `AT-56`)

> **Important Quantity Distinction:** `docs/TDD_V1.6.8.md` defines **`56` acceptance criteria (`AT-01` – `AT-56`)**, whereas the local automated test suite contains **`44` unique test cases**. Several automated tests exercise multiple acceptance criteria, while 7 V1.6.8 criteria (`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-54`, `AT-55`, `AT-56`) have only **PARTIAL** local assertion coverage. Live QA status reflects Stage T4 (`J1`–`J7`, `docs/testing/reports/T4/T4_E2E_Test_Report.md`).

| AT ID | Requirement Summary | Test File & Test Case | Layer | Relevant Assertions | Local Status | Live QA Status | Remaining Gap / Limitation |
| :---: | :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **AT-01** | First Submit (`ACTIVE` or `WAITLIST` by phase) | `tests/code.test.js` (`Phase A/B`), `tests/acceptance/smoke.test.js` | Legacy / L3 | `submitRegistration` returns `ACTIVE` / `WAITLIST` per phase | `FULL` | `FULL` (`J2`/`J4`) | None |
| **AT-02** | Repeated Submit for `ACTIVE` player is idempotent | `tests/acceptance/at_gap_coverage.test.js` (`AT-02`) | L3 | Re-submit returns `ACTIVE`, row count unchanged | `FULL` | `NOT VERIFIED` | Live QA idempotent re-submit not explicitly run in T4 |
| **AT-03** | `ACTIVE` player Cancel -> `CANCELLED` | `tests/code.test.js` (`Phase A/B`), `tests/acceptance/smoke.test.js` | Legacy / L3 | `cancelRegistration` sets `Status=CANCELLED` | `FULL` | `FULL` (`J2`/`J4`) | None |
| **AT-04** | `CANCELLED` player re-registers -> existing row reused | `tests/acceptance/at_gap_coverage.test.js` (`AT-04 / AT-21`) | L3 | Same row index reused, `First_Submitted_At` preserved | `FULL` | `NOT VERIFIED` | Live QA row-reuse check not explicitly run in T4 |
| **AT-05** | Profile not found -> `PROFILE_NOT_FOUND` | `tests/code.test.js` (`Profile Lookup`) | Legacy | Unknown email returns `PROFILE_NOT_FOUND` | `FULL` | `NOT VERIFIED` | Live QA negative profile check not in T4 |
| **AT-06** | Duplicate Profile Email -> `PROFILE_DUPLICATE` | `tests/code.test.js` (`Profile Lookup`) | Legacy | Duplicate email returns `PROFILE_DUPLICATE` without arbitrary pick | `FULL` | `NOT VERIFIED` | Live QA duplicate profile check not in T4 |
| **AT-07** | Effective Skill Level (`Skill_Level_Audit` priority) | `tests/code.test.js` (`Profile Lookup`) | Legacy | `Skill_Level_Audit` overrides `Skill_Level_Self` | `FULL` | `NOT VERIFIED` | Live QA audit priority verified locally only |
| **AT-08** | Form updates existing Profile retaining `Player_ID` | `tests/integration/profile_master_and_backend.test.js` (`AT-08 / AT-09`) | L2 | `onProfileFormSubmit` reuses `Player_ID`, preserves `Skill_Level_Audit` | `FULL` | `PARTIAL` (`J7`) | `J7` submitted live QA Form; `onProfileFormSubmit` Apps Script trigger awaits one-time owner OAuth |
| **AT-09** | Parent creates child Profile with independent `Player_ID` | `tests/integration/profile_master_and_backend.test.js` (`AT-08 / AT-09`) | L2 | Distinct UUID generated for child email | `FULL` | `PARTIAL` (`J7`) | Same live `onProfileFormSubmit` trigger OAuth note as `AT-08` |
| **AT-10** | Parent registers child -> child `Player_ID` stored | `tests/acceptance/at_gap_coverage.test.js` (`AT-10..AT-43`) | L3 | Registration stores child `Player_ID` | `FULL` | `NOT VERIFIED` | Local mock verified; not separately run in T4 |
| **AT-11** | Visitor registers another friend | `tests/acceptance/at_gap_coverage.test.js` (`AT-10..AT-43`) | L3 | Target friend registered without auth restriction | `FULL` | `FULL` (`J2`) | None |
| **AT-12** | Visitor registers multiple players sequentially | `tests/acceptance/ui_and_protection.test.js` (`AT-12`) | L3 | Sequential `Index.html` UI submissions create separate rows | `FULL` | `FULL` (`J4`) | None |
| **AT-13** | Visitor cancels another player | `tests/acceptance/at_gap_coverage.test.js` (`AT-10..AT-43`) | L3 | Target player cancelled cleanly | `FULL` | `FULL` (`J2`) | None |
| **AT-14** | Conflicting Submit / Cancel resolved by `ScriptLock` | `tests/acceptance/at_gap_coverage.test.js` (`AT-14`) | L3 | Sequential submit/cancel state consistency | `FULL` | `FULL` (`J4` Part C) | Real concurrent submit/cancel race verified live in T4 `J4` |
| **AT-15** | Registration before generation trigger -> all `ACTIVE` | `tests/code.test.js` (`Phase A/B`) | Legacy | Phase A keeps all registrants `ACTIVE` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-16** | Generation trigger reached with min `ACTIVE` -> teams generated | `tests/code.test.js` (`Phase A/B`) | Legacy | Phase B generates teams when `>= Min_Team_Players` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-17** | Generation delay reached, `< Min_Team_Players` -> insufficient msg | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | Returns `INSUFFICIENT_OPEN` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-18** | Capacity reached after generation -> `WAITLIST` | `tests/code.test.js` (`Phase A/B`) | Legacy | Excess registrants placed in `WAITLIST` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-19** | `ACTIVE` cancellation with `WAITLIST` -> FIFO promotion | `tests/code.test.js` (`Phase A/B`) | Legacy | Earliest `WAITLIST` player promoted to `ACTIVE` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-20** | `WAITLIST` cancellation -> no promotion triggered | `tests/acceptance/at_gap_coverage.test.js` (`AT-20`) | L3 | Cancelling `WAITLIST` leaves `ACTIVE` roster unchanged | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-21** | Re-register `CANCELLED` player reuses existing record | `tests/acceptance/at_gap_coverage.test.js` (`AT-04 / AT-21`) | L3 | Existing row reused without duplicate | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-22** | Team count reaches threshold (`40`) -> 4 teams | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` (`AT-22 / AT-23`) | L1 / L3 | `39 -> 2` teams, `40 -> 4` teams, `41 -> 4` teams | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-23** | Team count falls below threshold -> 2 teams | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` (`AT-22 / AT-23`) | L1 / L3 | `40 -> 39 -> 2` teams (never 3) | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-24** | Team capacity increase -> FIFO promotion | `tests/acceptance/at_gap_coverage.test.js` (`AT-24`) | L3 | Raising `Players_Per_Team` promotes `WAITLIST` FIFO | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-25** | Team capacity decrease -> excess `ACTIVE` to `WAITLIST` | `tests/acceptance/at_gap_coverage.test.js` (`AT-25`) | L3 | Lowering `Players_Per_Team` demotes newest `ACTIVE` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-26** | Snake draft, 2 teams (`A,B,B,A`) | `tests/code.test.js` (`Snake Draft`) | Legacy | Exact `A,B,B,A` sequence verified | `FULL` | `NOT APPLICABLE` | Pure deterministic algorithm |
| **AT-27** | Snake draft, 4 teams (`A,B,C,D,D,C,B,A`) | `tests/code.test.js` (`Snake Draft`) | Legacy | Exact `A,B,C,D,D,C,B,A` sequence verified | `FULL` | `NOT APPLICABLE` | Pure deterministic algorithm |
| **AT-28** | Skill Total calculation = sum of effective `Skill_Level` | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | Exact `skillTotal` sum assertions | `FULL` | `NOT APPLICABLE` | Pure deterministic calculation |
| **AT-29** | `Manual_Teams` empty -> `EMPTY` state | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | `validateManualTeams` returns `EMPTY` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-30** | Valid `Manual_Teams` -> roster + Skill Totals | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | `validateManualTeams` returns `VALID` + exact `skillTotal` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-31** | Invalid `Manual_Teams` -> `NEEDS_REVIEW`, content retained | `tests/unit/helpers_and_rules.test.js` (`AT-29..AT-31`) | L1 | `NEEDS_REVIEW` returned; raw cell text untouched | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-32** | Automatic rebuild updates only `All_Players` & `Auto_Teams` | `tests/code.test.js` (`Manual_Teams Protection`) | Legacy | `Manual_Teams` column unchanged after auto rebuild | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-33** | `Manual_Teams` protection (`Range.protect()`) | `tests/acceptance/ui_and_protection.test.js` (`AT-33 / AT-36`) | L3 | `setupSystem` invokes `protect()` on `Manual_Teams` (mock no-op) | `FULL` | `FULL` (`J5`) | Real Sheets `Manual_Teams` protection verified live in T4 `J5` |
| **AT-34** | `Team_Board` write failure retains registration, returns `REBUILD_REQUIRED` | `tests/code.test.js` (`Manual_Teams Protection`) | Legacy | Registration row preserved, `REBUILD_REQUIRED` returned | `FULL` | `NOT VERIFIED` | Fault injection only practical locally |
| **AT-35** | `ScriptLock` timeout performs zero writes | `tests/code.test.js`, `tests/integration/profile_master_and_backend.test.js`, `tests/acceptance/at_gap_coverage.test.js` | Legacy / L2 / L3 | `LOCK_TIMEOUT` returned with zero sheet writes | `FULL` | `NOT VERIFIED` | Simulated lock timeout via mock |
| **AT-36** | Concurrent Submit requests -> zero lost/duplicate records | `tests/acceptance/ui_and_protection.test.js` (`AT-33 / AT-36`) | L3 | Burst submit produces zero lost/duplicate rows (sequential in mock) | `FULL` | `FULL` (`J4`) | True multi-browser concurrent Submit verified live in T4 `J4` |
| **AT-37** | Submit after closing -> `REGISTRATION_CLOSED` | `tests/code.test.js` (`Manual_Teams Protection`, modified V1.6.8) | Legacy | Pre-freeze closed time (`Fri 19:00`) returns `REGISTRATION_CLOSED` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-38** | Cancel after closing -> `REGISTRATION_CLOSED` | `tests/code.test.js` (`Manual_Teams Protection`, modified V1.6.8) | Legacy | Pre-freeze closed time returns `REGISTRATION_CLOSED` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-39** | Cycle change -> new `Cycle_Key`, historical rows retained | `tests/acceptance/at_gap_coverage.test.js` (`AT-39`) | L3 | Next week generates new `Cycle_Key`; prior rows intact | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-40** | Toronto DST transitions preserve wall-clock schedule | `tests/code.test.js` (Spring DST), `tests/unit/helpers_and_rules.test.js` (Fall DST) | Legacy / L1 | Both March spring-forward & November fall-back verified | `FULL` | `PARTIAL` (`J5`) | `J5` verified `America/Toronto` live; exact DST rollover dates verified locally |
| **AT-41** | Insufficient players at closing -> `INSUFFICIENT_CLOSED` | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | Returns `INSUFFICIENT_CLOSED` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-42** | Multiple visitors use same email -> no ownership check | `tests/acceptance/at_gap_coverage.test.js` (`AT-10..AT-43`) | L3 | Normal registration rules apply across visitors | `FULL` | `FULL` (`J2`/`J4`) | None |
| **AT-43** | No operator or proxy tracking columns in `Registrations` | `tests/unit/helpers_and_rules.test.js`, `tests/acceptance/at_gap_coverage.test.js` | L1 / L3 | `APP.REG_HEADERS` exact schema check | `FULL` | `NOT APPLICABLE` | Static schema invariant |
| **AT-44** | `CLOSED` page disables all registration controls | `tests/acceptance/ui_and_protection.test.js` (`AT-44`) | L3 | Email input, Clear, Sign Up, Cancel Spot all `disabled=true` | `FULL` | `FULL` (`J6`) | Verified live on `E2E_CLOSED` in T4 `J6` |
| **AT-45** | Split Web App (`GET /exec` -> `Index.html`; `?page=admin` -> `Admin.html`) | `tests/integration/admin_console.test.js:15-23` | L2 | Static string checks on `Index.html` (`!#tabAdmin`, `!#sAdminTeams`) & `Admin.html` (`adminPinInput`) | **`PARTIAL`** | **`FULL`** (`J1`/`J3`) | **Gap (T2):** Local test does **not** invoke `doGet()` / `doGet({ parameter: { page: 'admin' } })` routing directly. Live `GET /exec` & `?page=admin` verified in T4 `J1`/`J3`. |
| **AT-46** | Admin PIN gate on all admin endpoints + rotation | `tests/integration/admin_console.test.js:25-39` | L2 | Verifies invalid-PIN `UNAUTHORIZED` on `4 / 10` PIN-gated admin endpoints (`getAdminData`, `adminSaveManualTeams`, `adminRebuildTeams`, `adminSaveScheduleRule`) plus valid-PIN rotation on `adminChangePin` | **`PARTIAL`** | **`PARTIAL`** (`J3`) | **Gap (T2):** `src/app/Code.gs` exposes `10` PIN-gated admin endpoints (`getAdminData` + `9` `admin*` functions, including `adminChangePin`). Missing invalid-PIN `UNAUTHORIZED` assertions on `6 / 10`: `adminChangePin` (valid rotation tested only), `adminFinalizeTeams`, `adminDropPlayer`, `adminLateCancelReplace`, `adminUpdateSkillAudit`, and `adminRecordNoShow`. `J3` verified valid PIN unlock only. |
| **AT-47** | Interactive `Manual_Teams` save & clear + protection | `tests/integration/admin_console.test.js:52-90` | L2 | `adminSaveManualTeams` saves, persists across player registration, and clears | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-48** | Admin `Schedule_Rules` update, ad-hoc create & validation | `tests/integration/admin_console.test.js:92-154` | L2 | Updates rule, adds ad-hoc rule, rejects bad syntax with `SCHEDULE_CONFIG_ERROR` | `FULL` | **`FULL`** (`J6`) | Live `adminSaveScheduleRule` create + disable verified in T4 `J6` |
| **AT-49** | Admin 1-Click `Drop` & FIFO promotion (`OPEN`) | `tests/integration/admin_console.test.js:156-178` | L2 | `adminDropPlayer` cancels target `ACTIVE` and promotes `W1` FIFO | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-50** | Admin inline `Skill_Level_Audit` update | `tests/integration/admin_console.test.js:156-178` | L2 | `adminUpdateSkillAudit` validates `1-5`/blank, updates `Profiles` & `Registrations` | `FULL` | `NOT VERIFIED` | Local verified |
| **AT-51** | GK-first & position/age balanced draft | `tests/integration/admin_console.test.js:180-199` | L2 | 1 GK per team first + position/age balance; pure Snake Draft preserved when absent | `FULL` | `NOT APPLICABLE` | Pure in-memory draft algorithm |
| **AT-52** | `39 -> 40 -> 39` waitlist anchor & `flush()` before `releaseLock()` | `tests/integration/admin_console.test.js:201-221` | L2 | Verifies `39 -> 40 -> 39` waitlist order, minimal OAuth scopes, and `getFlushCount() > flushesBefore` | **`PARTIAL`** | `NOT VERIFIED` | **Gap (T2):** Asserts `flush()` was called, but does **not** assert strict ordering that `SpreadsheetApp.flush()` executes *before* `ScriptLock.releaseLock()`. |
| **AT-53** | Roster Freeze Rule (`Roster_Freeze_Hours = 1`) rejects all mutating endpoints | `tests/unit/late_cancellation.test.js:14-28, 154-161` | L1 / L2 | Classifies `FROZEN` and asserts `ROSTER_FROZEN` on `submitRegistration`, `cancelRegistration`, `claimVacancy`, `adminDropPlayer`, `adminSaveManualTeams`, `adminRebuildTeams`, `adminFinalizeTeams` (`7/8` endpoints) | **`PARTIAL`** | `NOT VERIFIED` | **Gap (T2):** Missing explicit `ROSTER_FROZEN` rejection assertion on `adminLateCancelReplace`. |
| **AT-54** | Finalized Vacancy Claiming (FCFS + `ScriptLock`) | `tests/unit/late_cancellation.test.js:126-152` | L1 / L2 | Sequential finalize -> self-cancel `[VACANT]` -> `claimVacancy` FCFS -> second claimant `SLOT_ALREADY_TAKEN` -> re-cancel re-opens `[VACANT]` | **`PARTIAL`** | `NOT VERIFIED` | **Gap (T3/T4):** Local `LockService` mock is single-threaded and only proves sequential FCFS, **not** simultaneous concurrent vacancy-claim race safety. T4 `J4` tested Submit/Cancel race, **not** concurrent `claimVacancy`. |
| **AT-55** | Optimal in-place slot fill (2 or 4 teams, GK + skill spread) | `tests/unit/late_cancellation.test.js:30-75, 130-150` | L1 / L2 | 4-team test verifies 0 existing players moved, missing GK restored, and skill spread minimized; 2-team flow verifies single-slot count `[12, 12]` | **`PARTIAL`** | `NOT VERIFIED` | **Gap (T2):** Missing dedicated 2-team multi-slot `assignLateReplacements` test with explicit skill-spread minimization assertion. |
| **AT-56** | Independent `Audit_Log` & `Profile_Audit_Log` | `tests/unit/late_cancellation.test.js:169-178, 218-224` | L1 / L2 | Verifies `Audit_Log` rows (`FINALIZE_TEAMS`, `VACANCY_OPENED`, `VACANCY_CLAIMED`, `VACANCY_CLAIM_REJECTED`, `ROSTER_FROZEN_REJECTED`, `NO_SHOW_RECORDED`) | **`PARTIAL`** | `NOT VERIFIED` | **Gap (T2):** `tests/integration/profile_master_and_backend.test.js` does **not** yet assert `Profile_Audit_Log` `PROFILE_CREATED` and `PROFILE_UPDATED` entries. |

---

## 7. Working-Tree & Evidence Integrity

Checked via `git status --short` against committed `HEAD` `a51d8736468d3b15690f782b98f7e4eef37c1d63`:

| Category | Status | Files |
| :--- | :---: | :--- |
| **Application, Test & Workflow Source (`src/`, `tests/`, `config/`, `.github/`, `package.json`)** | Clean (`0` changes) | None — exact match with committed `HEAD` `a51d873` |
| **Documentation Changes (Uncommitted)** | `1` modified | `docs/TESTING_SETUP.md` (updated for `T1-INF-09` V1.6.8 compliance) |
| **T1 Report & Evidence Changes (Uncommitted)** | `5` report files + `2` raw run dirs | `docs/testing/reports/T1/T1_Execution_Report.md`, `T1_Run_Manifest.json`, `T1_Test_Coverage_Report.md`, `T1_Test_Inventory.csv`, `T1_Verification_Audit_Report.md`, `runs/2026-12-06_2125_v168/`, `runs/2026-12-06_2130_a51d873/` |
| **Historical T0 & V1.6.7 T1 Evidence** | Preserved untouched (`0` changes) | `docs/testing/reports/T0/**`, `docs/testing/reports/T1/runs/2026-12-05_2033_81dd3df/**` |

> **Disclosure:** The working tree is **not** clean because `docs/TESTING_SETUP.md` and the T1 sign-off reports/logs have not been committed or pushed (per authorization constraints).

---

## 8. Findings & Severity

| ID | Severity | Finding | Impact / Follow-Up Stage |
| :--- | :---: | :--- | :--- |
| **F-01** | `Low` | `tests/integration/admin_console.test.js:43` uses the QA spreadsheet ID in `MockSpreadsheet` (in-memory only) to test `detectBoundEnv_`. | No network call or PROD ID; noted for strict synthetic-data transparency. |
| **F-02** | `Low` | `tests/code.test.js:406-414` was updated in V1.6.8 to assert `ROSTER_FROZEN` at `07:00` and added pre-freeze `Fri 19:00` for `REGISTRATION_CLOSED`. | Both `AT-37`/`AT-38` and `AT-53` remain verified; no legacy coverage lost. |
| **F-03** | `Resolved` | `T1-INF-09` (`docs/TESTING_SETUP.md`) previously referenced V1.6.7 (`AT-01`–`AT-44`) and omitted `npm run test:e2e`. | **Resolved in Sign-Off:** Updated `docs/TESTING_SETUP.md` for V1.6.8 and verified `PASS`. |
| **F-04** | `Medium` | 7 V1.6.8 acceptance criteria (`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-54`, `AT-55`, `AT-56`) are `PARTIAL` locally (details in §6). | **Follow-up in T2 / T3 / T4:** Add local assertions in T2 for `doGet()`, remaining `6 / 10` admin PIN gates (including `adminChangePin` invalid-PIN rejection), `flush()`-before-`releaseLock()` ordering, `adminLateCancelReplace` freeze check, 2-team multi-slot skill-balance check, and `Profile_Audit_Log`; test live concurrent `claimVacancy` in T4 if required. |
| **F-05** | `Info` | Backend `.gs` line coverage is `83.41%` (`3,383 / 4,056`) vs. `90.22%` in V1.6.7 due to `+1,990` new `.gs` lines. | Add targeted unit tests in T2 for `> 6` batch greedy fallback and `CacheService` invalidation paths. |

---

## 9. Correction Summary (What Changed & Why)

| Item | Prior Status | Corrected Status | Reason |
| :--- | :---: | :---: | :--- |
| **Final T1 Decision** | `SUCCESS` | **`CONDITIONAL_SUCCESS`** | Infrastructure and remote CI pass, but `docs/TESTING_SETUP.md` + T1 reports remain uncommitted in working tree and 7 V1.6.8 acceptance criteria (`AT-45`, `AT-46`, `AT-52`–`AT-56`) have documented `PARTIAL` local assertion gaps. |
| **T1-INF-09 (`docs/TESTING_SETUP.md`)** | `Info` finding (`F-03` outdated) | **`PASS` (Resolved)** | Updated `docs/TESTING_SETUP.md` for V1.6.8 (all layers, 5 local commands, `npm run test:e2e`, mock vs. live QA E2E, synthetic-data/PROD safety) and verified against repository. |
| **V1.6.7 `Code.gs` Coverage (`90.00%` vs `90.32%`)** | Unexplained discrepancy | **Reconciled** | Verified both preserved Dec 5 raw logs: `81dd3df` (`31` tests) = `1,692/1,880` (`90.00%`, lines `1394-1399` uncovered) vs. `ec907f3` (`32` tests) = `1,698/1,880` (`90.32%`, `+6` lines covered by `AT-22`/`AT-23`). |
| **LCOV Reproducibility** | Not in manifest | **Documented** | Added exact commands, Node/npm versions, 10 input files, and include/exclude rules for `coverage_src_only.log` and `coverage_all.lcov` to `T1_Run_Manifest.json` and `T1_Test_Coverage_Report.md`. |
| **`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-54`, `AT-55`, `AT-56`** | Implicitly treated as covered by passing tests | **`PARTIAL` (Explicit Gaps Logged)** | Direct code inspection confirmed missing local assertions (`doGet()`, `6 / 10` admin PIN gates including `adminChangePin` invalid-PIN rejection, `flush()`-before-`releaseLock()` ordering, `adminLateCancelReplace` freeze, concurrent `claimVacancy`, 2-team multi-slot skill spread, `Profile_Audit_Log`). |
| **Working-Tree Status** | Described as clean except T1 reports | **Explicitly `Not Clean` with File Breakdown** | Separated `0` source/test/workflow changes from uncommitted `docs/TESTING_SETUP.md` and T1 report/evidence files. |

---

## 10. Final T1 Decision

- **Decision:** **`CONDITIONAL_SUCCESS`**
- **T1 Infrastructure & CI Status:** **COMPLETE (`PASS`)** — All 5 local npm test scripts pass (`44/44` unique tests, `18` suites, `10` files, `EXIT=0`, order-independent, nonzero exit on failure), `T1-INF-09` (`docs/TESTING_SETUP.md`) is updated and verified `PASS`, V8/LCOV coverage is reproducible and strictly scoped (`83.41%` backend `.gs`, `.html` excluded, mocks/fixtures separated), historical T0/T1 evidence is untouched, and GitHub Actions has a verified passing remote run on exact HEAD `a51d873` (`Run 47735512180`).
- **Why `CONDITIONAL_SUCCESS` (and NOT full V1.6.8 Acceptance Closure):**
  1. `docs/TESTING_SETUP.md` and the updated T1 sign-off reports/logs are uncommitted in the local working tree pending user authorization to commit/push.
  2. T1 infrastructure completion does **not** equal full verification of all `56` TDD V1.6.8 acceptance criteria: `7` V1.6.8 criteria (`AT-45`, `AT-46`, `AT-52`, `AT-53`, `AT-54`, `AT-55`, `AT-56`) are rated `PARTIAL` locally and tracked as follow-up work for Stages T2/T3/T4.
- **Next Gate:** Awaiting user review and authorization before committing T1 documentation/reports or advancing to Stage T2.
