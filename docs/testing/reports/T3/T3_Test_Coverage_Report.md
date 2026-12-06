# T3 Test Coverage Report

## High-Level Summary
- **Stage:** `T3` — TDD Acceptance Tests (`L3`, `AT-01`–`AT-44`)
- **Requirements Baseline:** `docs/TDD_V1.6.7.md`
- **Executed Commands:**
  - `npm run test:legacy && npm run test:acceptance && npm test` (`EXIT=0`) — [`t3_verified_test_output.log`](runs/2026-12-05_2045_81dd3df/t3_verified_test_output.log)
  - `node --test --experimental-test-coverage ...` (`COVERAGE_EXIT=0`) — [`t3_verified_coverage.log`](runs/2026-12-05_2045_81dd3df/t3_verified_coverage.log)
- **Acceptance Criteria Status:** **`44 / 44` (`100.0%`) Covered & Passing locally**
- **Full Regression Suite (`npm test`):** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped**

### Tool-Generated V8 Code Coverage

| File | Line % | Branch % | Functions % | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `src/app/Code.gs` | **90.00%** | **68.74%** | **91.28%** | Core Web App backend |
| `src/profile-master/ProfileMaster.gs` | **89.25%** | **50.82%** | **85.00%** | Player DB form-sync script |
| `tests/acceptance/at_gap_coverage.test.js` | **100.00%** | **100.00%** | **100.00%** | T3 acceptance gap suite |
| `tests/acceptance/ui_and_protection.test.js` | **98.80%** | **85.19%** | **75.00%** | `Index.html` `node:vm` UI & protection suite |
| `tests/code.test.js` | **98.89%** | **93.75%** | **94.74%** | Legacy baseline acceptance suite |
| **Combined Project** | **93.47%** | **75.22%** | **90.96%** | — |

---

## Detailed Acceptance Test Case Matrix (`AT-01` – `AT-44`)

| Case ID | Description | Expected Behavior | Status | Test File | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AT-01** | First Submit | Creates one `ACTIVE` or `WAITLIST` row per phase | `PASS` | `tests/code.test.js` | Verified in Phase A (`ACTIVE`) and Phase B overflow (`WAITLIST`). |
| **AT-02** | Repeated Submit for `ACTIVE` player | Idempotent; returns `ACTIVE` without duplicating row | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Asserts `Registrations` row count stays identical on repeat submit. |
| **AT-03** | `ACTIVE` player Cancel | Registration status becomes `CANCELLED` | `PASS` | `tests/code.test.js` | Verified `CANCELLED` transition. |
| **AT-04** | `CANCELLED` player re-registers | Reuses existing `Registrations` row | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Row count unchanged and `First_Submitted_At` preserved. |
| **AT-05** | Profile not found | Returns `PROFILE_NOT_FOUND` | `PASS` | `tests/code.test.js` | Verified missing email lookup. |
| **AT-06** | Duplicate Profile Email | Returns `PROFILE_DUPLICATE` without guessing | `PASS` | `tests/code.test.js` | Verified duplicate email rejection & autocomplete exclusion. |
| **AT-07** | Effective Skill Level | `Skill_Level_Audit` overrides `Skill_Level_Self` | `PASS` | `tests/code.test.js` | Verified `Audit=5` overrides `Self=1` and retains `Player_ID`. |
| **AT-08** | Form updates existing Profile | Retains existing `Player_ID` & `Skill_Level_Audit` | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Verified `onProfileFormSubmit()` updates fields without duplicating row. |
| **AT-09** | Parent creates child Profile | Generates independent UUID `Player_ID` | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Parent & child form rows generate two distinct UUIDs. |
| **AT-10** | Parent registers child | Stores child `Player_ID` in `Registrations` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified target `SYNTH-PID-2` stored. |
| **AT-11** | Visitor registers another friend | Target friend registered without login | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified unauthenticated friend registration. |
| **AT-12** | Visitor registers multiple players | Sequential multi-player UI registration works | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified in `Index.html` `node:vm` harness (`Confirmed Players (2)`). *(Live browser in T4)* |
| **AT-13** | Visitor cancels another player | Target registration cancelled without ownership check | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified unauthenticated cancellation. |
| **AT-14** | Conflicting Submit / Cancel | Deterministic final state under `ScriptLock` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Sequential Submit -> Cancel -> `CANCELLED`. *(Live cloud lock in T4)* |
| **AT-15** | Registration before generation trigger | All Phase A sign-ups remain `ACTIVE` | `PASS` | `tests/code.test.js` | Verified `BEFORE_GENERATION_TIME`. |
| **AT-16** | Generation trigger reached | Teams generated at `>= Min_Team_Players` | `PASS` | `tests/code.test.js` | Verified `GROUPED` state in Phase B. |
| **AT-17** | Delay reached, minimum not met | Reports `INSUFFICIENT_OPEN` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `INSUFFICIENT_OPEN` below `Min_Team_Players`. |
| **AT-18** | Capacity reached after generation | Overflow registration enters `WAITLIST` | `PASS` | `tests/code.test.js` | Player 13 enters `WAITLIST` at capacity 12. |
| **AT-19** | `ACTIVE` cancellation with `WAITLIST` | Earliest `WAITLIST` promoted in strict FIFO order | `PASS` | `tests/code.test.js` | Verified FIFO promotion & Phase-A excess priority. |
| **AT-20** | `WAITLIST` cancellation | Cancelling `WAITLIST` player triggers no promotion | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Player 12 stays `WAITLIST` when player 11 cancels. |
| **AT-21** | Re-register `CANCELLED` player | Reuses existing row & preserves `First_Submitted_At` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified row reuse & timestamp preservation. |
| **AT-22** | Team count reaches threshold | Switches from 2 teams to 4 teams | `PASS` | `tests/code.test.js` | Verified threshold switch expands capacity (`12` -> `24`). |
| **AT-23** | Team count falls below threshold | Switches from 4 teams back to 2 teams | `PASS` | `tests/code.test.js` | Verified drop below threshold restores 2 teams. |
| **AT-24** | Team capacity increase | `rebuildTeams` promotes `WAITLIST` FIFO | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | `Players_Per_Team` `5` -> `6` promotes player 12 to `ACTIVE`. |
| **AT-25** | Team capacity decrease | `rebuildTeams` moves excess `ACTIVE` to `WAITLIST` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | `Players_Per_Team` `6` -> `5` moves player 12 to `WAITLIST`. |
| **AT-26** | Snake draft, two teams | Assigns `A, B, B, A` sequence | `PASS` | `tests/code.test.js` | Verified `[P1, P4]` and `[P2, P3]`. |
| **AT-27** | Snake draft, four teams | Assigns `A, B, C, D, D, C, B, A` sequence | `PASS` | `tests/code.test.js` | Verified `[P1,P8]`, `[P2,P7]`, `[P3,P6]`, `[P4,P5]`. |
| **AT-28** | Skill Total calculation | `skillTotal` equals sum of `ACTIVE` effective skills | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified exact team sums (`15 + 15 = 30`). |
| **AT-29** | `Manual_Teams` empty | Reports `EMPTY` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `manualTeams.status === 'EMPTY'`. |
| **AT-30** | Valid `Manual_Teams` | Displays `VALID` rosters & exact `skillTotal` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `VALID` & `skillTotal === 15` per team. |
| **AT-31** | Invalid `Manual_Teams` | Displays `NEEDS_REVIEW` & retains original text | `PASS` | `tests/code.test.js` | Verified `NEEDS_REVIEW` & byte-for-byte retention. |
| **AT-32** | Automatic rebuild | Updates `All_Players` & `Auto_Teams` only | `PASS` | `tests/code.test.js` | Verified `Manual_Teams` untouched on rebuild. |
| **AT-33** | `Manual_Teams` protection | Configures Range Protection & never overwrites | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified col 5 protection (`MANUAL_PROTECTION_DESC`). *(Live ACL in T4)* |
| **AT-34** | `Team_Board` write failure | Keeps registration `SUCCESS` + `REBUILD_REQUIRED` | `PASS` | `tests/code.test.js` | Verified graceful `Team_Board` error recovery. |
| **AT-35** | `ScriptLock` timeout | Returns `LOCK_TIMEOUT` with zero writes | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified zero rows mutated on lock failure. |
| **AT-36** | Concurrent Submit requests | Zero lost registrations & zero duplicates | `PASS` | `tests/acceptance/ui_and_protection.test.js` | `Promise.all` burst of 8 requests yields exact 6 unique rows. *(Live cloud lock in T4)* |
| **AT-37** | Submit after closing | Rejects with `REGISTRATION_CLOSED` | `PASS` | `tests/code.test.js` | Verified post-close submit rejection. |
| **AT-38** | Cancel after closing | Rejects with `REGISTRATION_CLOSED` | `PASS` | `tests/code.test.js` | Verified post-close cancel rejection. |
| **AT-39** | Cycle change | Computes new `Cycle_Key` & retains history | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Week-1 row preserved when week-2 row is added. |
| **AT-40** | Toronto DST transition | Preserves `America/Toronto` wall-clock times | `PASS` | `tests/code.test.js`; `helpers_and_rules.test.js` | Verified across both Spring & Fall DST transitions. |
| **AT-41** | Insufficient players at closing | Reports `INSUFFICIENT_CLOSED` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified closed state with `< Min_Team_Players`. |
| **AT-42** | Multiple visitors use same Email | No ownership lockouts; normal rules apply | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified open access by player email. |
| **AT-43** | Registration operator fields | Zero operator/proxy columns stored | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `Registrations` header schema. |
| **AT-44** | `CLOSED` page UI | Disables `email`, `Clear`, `Sign Up`, & `Cancel Spot` | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified in `Index.html` `node:vm` harness (`disabled` on all 4 controls). *(Live browser in T4)* |
