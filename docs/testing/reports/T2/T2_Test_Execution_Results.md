# T2 Test Execution & Coverage Results

> **V1.6.8 Reconciliation Notice (`2026-12-11`):** The section below preserves the **historical Dec 5 V1.6.7 T2 run (`14` suites, `28` tests, `90.00%` `Code.gs`)**. For the authoritative **V1.6.8 T2 execution results (`18` suites, `47 / 47` unique tests, `86.76%` backend `.gs` line coverage, `55 FULL / 1 PARTIAL`, CI Run `48909860959`)**, see [`T2_Execution_Report.md`](T2_Execution_Report.md), [`T2_Test_Coverage_Report.md`](T2_Test_Coverage_Report.md), and [`T2_Verification_Audit_Report.md`](T2_Verification_Audit_Report.md).

---

## Historical Dec 5 V1.6.7 T2 Run (Preserved)

## High-Level Summary
- **Commands Executed:**
  1. `npm test` (`EXIT_CODE=0`) — [`t2_test_output.log`](runs/2026-12-05_2020_81dd3df/t2_test_output.log)
  2. `node --test --experimental-test-coverage ...` (`COVERAGE_EXIT_CODE=0`) — [`t2_coverage_output.log`](runs/2026-12-05_2020_81dd3df/t2_coverage_output.log)
- **Runtime:** Node.js `v22.17.0`, npm `10.9.2`
- **Suite & Test Counts:** **`14` suites, `28` tests, `28` passed, `0` failed, `0` skipped** (`389.37 ms`)

### Tool-Generated V8 Code Coverage

| File | Line % | Branch % | Functions % | Uncovered Exclusions Explanation |
| :--- | :--- | :--- | :--- | :--- |
| `src/app/Code.gs` | **90.00%** | **68.35%** | **91.28%** | Google Sheets UI menu (`onOpen`), modal alerts (`getUi()`), `doGet()` wrapper |
| `src/profile-master/ProfileMaster.gs` | **89.25%** | **50.82%** | **85.00%** | `onOpen()` spreadsheet menu & manual sync menu wrapper |
| **All Files Combined** | **93.22%** | **74.67%** | **92.96%** | — |

---

## T2 Unit & Backend Integration Test Cases (`L1` & `L2`)

| Case ID | Layer | Description | Expected Behavior | Status | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T2-U-01** | `L1` | Email, age-group & position normalization | Trims/lowercases emails, rejects invalid emails, maps `Under 30`/`30-39`/`40+` & positions to canonical enums | `PASS` | Verified both `Code.gs` and `ProfileMaster.gs` normalizers against valid & invalid inputs (`tests/unit/helpers_and_rules.test.js`). |
| **T2-U-02** | `L1` | `Registrations` schema privacy (`AT-43`) | `APP.REG_HEADERS` contains no `operator`, `proxy`, `submitted_by`, or `actor` columns | `PASS` | Asserts open community registration stores zero operator-tracking metadata. |
| **T2-U-03** | `L1` | 2-vs-4 team threshold (`AT-22`, `AT-23`) | `calculateCapacity` returns `2` teams (`24`) at `39` players and `4` teams (`48`) at `40` players (never `3`) | `PASS` | Verifies exact boundary transition at `Team_Count_Threshold = 40`. |
| **T2-U-04** | `L1` | Fall-back DST handling (`AT-40`) | `computeCycleWindow` preserves `07:30` `America/Toronto` wall-clock across Nov 1 fall-back DST | `PASS` | Complements Spring-forward DST test in `code.test.js` so both DST transitions are verified. |
| **T2-U-05** | `L1` | Insufficient players & Snake Draft `skillTotal` (`AT-17`, `AT-41`, `AT-28`) | Returns `INSUFFICIENT_OPEN` / `INSUFFICIENT_CLOSED` below minimum; `skillTotal` sums team skills (`5 + 5`) | `PASS` | Verifies exact state labels and arithmetic totals in `evaluateAutoTeams` & `generateSnakeDraftTeams`. |
| **T2-U-06** | `L1` | `Manual_Teams` parser (`AT-29`–`AT-31`) | Returns `EMPTY`, `VALID` (with exact `skillTotal`), and `NEEDS_REVIEW` for missing players | `PASS` | Exercises all 3 return branches of `validateManualTeams()`. |
| **T2-I-01** | `L2` | `ProfileMaster.gs` form sync, UUID reuse & child profiles (`AT-08`, `AT-09`) | Parent & child get distinct `Player_ID`s; parent form re-submit retains `Player_ID` & `Skill_Level_Audit` with no duplicate row | `PASS` | End-to-end mocked `setupProfileMaster()` + `onProfileFormSubmit()` brings `ProfileMaster.gs` from `0%` to `89.25%` coverage (`tests/integration/profile_master_and_backend.test.js`). |
| **T2-I-02** | `L2` | Multi-env `PropertiesService` config | `configureEnvironment()` updates `ENV_NAME`, `PROFILE_SHEET_ID`, and `PROFILE_FORM_URL` | `PASS` | Proves `dev`/`qa`/`uat`/`prod` isolation switches cleanly via `ScriptProperties`. |
| **T2-I-03** | `L2` | `ScriptLock` timeout safety (`AT-35`) | `cancelRegistration` & `rebuildTeams` return `LOCK_TIMEOUT` and mutate zero rows when lock unavailable | `PASS` | Verifies player remains `ACTIVE` after failed lock acquisition. |
