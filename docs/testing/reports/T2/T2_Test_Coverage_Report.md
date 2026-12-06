# T2 Test Coverage Report

## High-Level Summary
- **Stage:** `T2` — Unit (`L1`) and Backend Integration (`L2`) Tests
- **Executed Commands:**
  - `npm run test:unit && npm run test:integration && npm test` (`EXIT=0`) — [`t2_verified_test_output.log`](runs/2026-12-05_2042_81dd3df/t2_verified_test_output.log)
  - `node --test --experimental-test-coverage ...` (`COVERAGE_EXIT=0`) — [`t2_verified_coverage.log`](runs/2026-12-05_2042_81dd3df/t2_verified_coverage.log)
- **Layer Counts:** **`L1` Unit: `3` suites, `7/7` `PASS`** | **`L2` Integration: `3` suites, `4/4` `PASS`**
- **Full Regression Suite (`npm test`):** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped**

### Tool-Generated V8 Code Coverage

| File | Line % | Branch % | Functions % | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `src/app/Code.gs` | **90.00%** | **68.74%** | **91.28%** | Uncovered ~10% is Sheets menu/UI alerts & `doGet()` wrapper |
| `src/profile-master/ProfileMaster.gs` | **89.25%** | **50.82%** | **85.00%** | Up from `0%` in T0; uncovered lines are `onOpen()` menu wrappers |
| `tests/unit/helpers_and_rules.test.js` | **100.00%** | **100.00%** | **100.00%** | `L1` unit rules suite |
| `tests/integration/profile_master_and_backend.test.js` | **100.00%** | **100.00%** | **100.00%** | `L2` backend & `ProfileMaster.gs` suite |
| **Combined Project** | **93.47%** | **75.22%** | **90.96%** | — |

---

## Detailed L1 Unit & L2 Integration Test Cases

| Case ID | Layer | Description | Expected Behavior | Status | Test File | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **T1-SMK-01** | `L1` | Synthetic email helper smoke check | Trims/lowercases valid emails and rejects malformed strings | `PASS` | `tests/unit/smoke.test.js` | Baseline `L1` smoke verification (`100%` line coverage). |
| **T2-U-01** | `L1` | Email, age-group & position normalization | Normalizes `Under 30` -> `UNDER_30`, `30–39` -> `30_39`, `40+` -> `40_PLUS`, and position lists across both `.gs` files | `PASS` | `tests/unit/helpers_and_rules.test.js` | Verifies consistent normalization between `Code.gs` and `ProfileMaster.gs`. |
| **T2-U-02** | `L1` | `Registrations` schema privacy (`AT-43`) | `APP.REG_HEADERS` contains zero `operator`, `proxy`, `submitted_by`, or `actor` columns | `PASS` | `tests/unit/helpers_and_rules.test.js` | Enforces TDD §7 / §19 open community registration privacy rule. |
| **T2-U-03** | `L1` | 2-vs-4 team threshold boundary (`AT-22`, `AT-23`) | `calculateCapacity` returns `2` teams (`24`) at `39` players and `4` teams (`48`) at `40` players (never `3`) | `PASS` | `tests/unit/helpers_and_rules.test.js` | Tests exact boundary behavior around `Team_Count_Threshold = 40`. |
| **T2-U-04** | `L1` | Fall-back DST transition (`AT-40`) | `computeCycleWindow` preserves `07:30` `America/Toronto` wall-clock across Nov 1 fall-back DST | `PASS` | `tests/unit/helpers_and_rules.test.js` | Complements March spring-forward test so both annual DST shifts pass. |
| **T2-U-05** | `L1` | Insufficient players & Snake Draft `skillTotal` (`AT-17`, `AT-41`, `AT-28`) | Returns `INSUFFICIENT_OPEN` / `INSUFFICIENT_CLOSED` below minimum; `skillTotal` equals exact team skill sum (`5 + 5`) | `PASS` | `tests/unit/helpers_and_rules.test.js` | Verifies state machine outputs and arithmetic skill balancing. |
| **T2-U-06** | `L1` | `Manual_Teams` parser (`AT-29`, `AT-30`, `AT-31`) | Returns `EMPTY` when blank, `VALID` (with `skillTotal`) when complete, and `NEEDS_REVIEW` when incomplete | `PASS` | `tests/unit/helpers_and_rules.test.js` | Exercises all 3 branches of `validateManualTeams()`. |
| **T1-SMK-02** | `L2` | `PropertiesService` & profile lookup smoke check | Reads `ENV_NAME=qa` & `PROFILE_SHEET_ID` from mocked `ScriptProperties` and resolves `SYNTH-PID-1` | `PASS` | `tests/integration/smoke.test.js` | Baseline `L2` mock & fixture verification. |
| **T2-I-01** | `L2` | `ProfileMaster.gs` form sync, UUID reuse & child profiles (`AT-08`, `AT-09`) | Parent & child receive distinct UUID `Player_ID`s; parent form re-submit reuses `Player_ID` & preserves `Skill_Level_Audit` | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Brings `ProfileMaster.gs` from `0%` to `89.25%` V8 line coverage with zero duplicate rows. |
| **T2-I-02** | `L2` | Multi-environment `configureEnvironment()` | Updates `ENV_NAME`, `PROFILE_SHEET_ID`, and `PROFILE_FORM_URL` in `PropertiesService` | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Verifies `dev`/`qa`/`uat`/`prod` configuration switching. |
| **T2-I-03** | `L2` | `ScriptLock` timeout zero-write safety (`AT-35`) | `cancelRegistration` and `rebuildTeams` return `LOCK_TIMEOUT` and mutate zero sheet state when lock unavailable | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Confirms player stays `ACTIVE` when lock acquisition fails. *(Live multi-user lock in T4)* |
