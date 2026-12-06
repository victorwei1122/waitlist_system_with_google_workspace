# T0 Test Coverage & Verification Report

## High-Level Summary
- **Requirements Baseline:** `docs/TDD_V1.6.7.md` (`AT-01`–`AT-44`)
- **Automated Test Suite (`npm test`):** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped** (`EXIT_CODE=0`)
- **Acceptance Criteria Coverage:** **`44 / 44` (`100.0%`) Covered & Passing locally**
- **Tool-Generated V8 Line Coverage:** `src/app/Code.gs` **`90.00%`** | `src/profile-master/ProfileMaster.gs` **`89.25%`** | Combined **`93.47%`**
- **Evidence Logs:** [`t0_verified_test_output.log`](runs/2026-12-05_2025_81dd3df/t0_verified_test_output.log) | [`t0_verified_coverage.log`](runs/2026-12-05_2025_81dd3df/t0_verified_coverage.log)

> **Mock vs. Live Google Cloud Note:** All 44 cases pass deterministically in the local Node.js harness (with `node:vm` evaluating `Index.html`). Live multi-user Google `ScriptLock` contention (`AT-14`, `AT-36`), Sheets server-side ACLs (`AT-33`), and live browser rendering (`AT-12`, `AT-44`) are also scheduled for **Stage T4** against the isolated `QA` environment.

---

## Detailed Test Case Matrix (`AT-01` – `AT-44`)

| Case ID | Description | Expected Behavior | Status | Layer & Test File | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AT-01** | First Submit | Creates one `ACTIVE` (Phase A / open capacity) or `WAITLIST` (full Phase B) row | `PASS` | `L3` · `tests/code.test.js` | Verified in Phase A (`ACTIVE`) and Phase B overflow (`WAITLIST`). |
| **AT-02** | Repeated Submit for `ACTIVE` player | Idempotent; returns `ACTIVE` without creating a duplicate row | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Asserts `Registrations` row count stays identical on second submit. |
| **AT-03** | `ACTIVE` player Cancel | Registration status becomes `CANCELLED` | `PASS` | `L3` · `tests/code.test.js` | Verified `c2.ok === true` and status transition to `CANCELLED`. |
| **AT-04** | `CANCELLED` player re-registers | Reuses existing `Registrations` row instead of appending a new row | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Asserts `getLastRow()` unchanged and original `First_Submitted_At` preserved. |
| **AT-05** | Profile not found | Returns `PROFILE_NOT_FOUND` error code | `PASS` | `L2/L3` · `tests/code.test.js` | Verified `checkProfile('unknown@example.com')` returns `PROFILE_NOT_FOUND`. |
| **AT-06** | Duplicate Profile Email | Returns `PROFILE_DUPLICATE` without picking arbitrarily | `PASS` | `L2/L3` · `tests/code.test.js` | Verified duplicate email in `Profiles` is rejected with `PROFILE_DUPLICATE`. |
| **AT-07** | Effective Skill Level | `Skill_Level_Audit` overrides `Skill_Level_Self` and retains `Player_ID` | `PASS` | `L1/L3` · `tests/code.test.js` | Player 1 (`Self=1`, `Audit=5`) resolves to effective skill `5`. |
| **AT-08** | Form updates existing Profile | Retains existing `Player_ID` and admin `Skill_Level_Audit` on re-submit | `PASS` | `L2` · `tests/integration/profile_master_and_backend.test.js` | Verified `ProfileMaster.onProfileFormSubmit()` updates fields while keeping `Player_ID` & `Audit`. |
| **AT-09** | Parent creates child Profile | Generates an independent UUID `Player_ID` for child email | `PASS` | `L2` · `tests/integration/profile_master_and_backend.test.js` | Parent & child form rows produce two distinct `Player_ID`s in `Profiles`. |
| **AT-10** | Parent registers child | Stores child's `Player_ID` in `Registrations` | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Asserts `Registrations` row stores target `SYNTH-PID-2` directly. |
| **AT-11** | Visitor registers another friend | Target friend is registered by email without login | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Verified unauthenticated `submitRegistration` registers target friend. |
| **AT-12** | Visitor registers multiple players | Multiple players can be registered sequentially via UI | `PASS` | `L3` · `tests/acceptance/ui_and_protection.test.js` | Verified in `Index.html` VM harness (`check()` -> `act('submit')` -> `clearInput()` -> repeat). |
| **AT-13** | Visitor cancels another player | Target player's registration is cancelled without ownership checks | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Verified another visitor cancels `synth.player2` cleanly. |
| **AT-14** | Conflicting Submit / Cancel | `ScriptLock` and normal rules determine final state | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Sequential Submit -> Cancel resolves deterministically to `CANCELLED`. *(Live lock in T4)* |
| **AT-15** | Registration before generation trigger | All Phase A sign-ups remain `ACTIVE` (`BEFORE_GENERATION_TIME`) | `PASS` | `L3` · `tests/code.test.js` | Verified 11 Phase-A sign-ups all stay `ACTIVE` with no waitlist. |
| **AT-16** | Generation trigger reached | Auto-team generation starts when delay elapsed and `>= Min_Team_Players` | `PASS` | `L3` · `tests/code.test.js` | Verified Phase B transitions `autoTeams.status` to `GROUPED`. |
| **AT-17** | Generation delay reached, minimum not met | Shows insufficient-player state (`INSUFFICIENT_OPEN`) | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified `INSUFFICIENT_OPEN` when `< Min_Team_Players` after delay. |
| **AT-18** | Capacity reached after generation | New Phase B registration enters `WAITLIST` | `PASS` | `L3` · `tests/code.test.js` | Player 13 after capacity 12 enters `WAITLIST`. |
| **AT-19** | `ACTIVE` cancellation with `WAITLIST` | Earliest `WAITLIST` player promoted in strict FIFO order | `PASS` | `L3` · `tests/code.test.js` | Verified FIFO promotion and Phase-A excess priority over Phase-B arrivals. |
| **AT-20** | `WAITLIST` cancellation | Cancelling a `WAITLIST` player triggers no promotion | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Cancelling player 11 leaves player 12 on `WAITLIST`. |
| **AT-21** | Re-register `CANCELLED` player | Reuses existing record and preserves `First_Submitted_At` | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Asserts row count unchanged and original timestamp retained. |
| **AT-22** | Team count reaches threshold | Switches from 2 teams to 4 teams when `eligible >= Threshold` | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `code.test.js` | Verified threshold 40 (unit) and 14 (acceptance) switch to 4 teams. |
| **AT-23** | Team count falls below threshold | Switches from 4 teams back to 2 teams when `eligible < Threshold` | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `code.test.js` | Verified drop below threshold restores 2 teams. |
| **AT-24** | Team capacity increase | `rebuildTeams` promotes `WAITLIST` players in FIFO order | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Increasing `Players_Per_Team` 5 -> 6 promotes player 12 to `ACTIVE`. |
| **AT-25** | Team capacity decrease | `rebuildTeams` moves excess `ACTIVE` players to `WAITLIST` | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Decreasing `Players_Per_Team` 6 -> 5 moves player 12 back to `WAITLIST`. |
| **AT-26** | Snake draft, two teams | Assigns sorted players in `A, B, B, A` sequence | `PASS` | `L1/L3` · `tests/code.test.js` | Asserts Team A `[P1, P4]` and Team B `[P2, P3]`. |
| **AT-27** | Snake draft, four teams | Assigns sorted players in `A, B, C, D, D, C, B, A` sequence | `PASS` | `L1/L3` · `tests/code.test.js` | Asserts exact `[P1,P8]`, `[P2,P7]`, `[P3,P6]`, `[P4,P5]` splits. |
| **AT-28** | Skill Total calculation | `skillTotal` equals sum of assigned players' effective `Skill_Level` | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified exact numeric sums (`15 + 15 = 30`). |
| **AT-29** | `Manual_Teams` empty | Reports `EMPTY` (not manually adjusted) | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified `validateManualTeams('')` and `getPageData().manualTeams.status === 'EMPTY'`. |
| **AT-30** | Valid `Manual_Teams` | Displays `VALID` status, rosters, and exact `skillTotal` | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified `VALID` status, 2 teams, and `skillTotal === 15` per team. |
| **AT-31** | Invalid `Manual_Teams` | Displays `NEEDS_REVIEW` warning and retains original text | `PASS` | `L1/L3` · `tests/code.test.js`; `helpers_and_rules.test.js` | Verified `NEEDS_REVIEW` and byte-for-byte preservation of `Manual_Teams`. |
| **AT-32** | Automatic rebuild | Updates `All_Players` & `Auto_Teams` only; leaves `Manual_Teams` alone | `PASS` | `L2/L3` · `tests/code.test.js` | Verified rebuild leaves `Team_Board` col 5 untouched. |
| **AT-33** | `Manual_Teams` protection | Range Protection configured on `Manual_Teams` and never overwritten | `PASS` | `L3` · `tests/acceptance/ui_and_protection.test.js`; `code.test.js` | Verified `protectManualTeams_()` locks col 5 with `MANUAL_PROTECTION_DESC`. *(Live ACL in T4)* |
| **AT-34** | `Team_Board` write failure | Keeps registration `SUCCESS` and returns `REBUILD_REQUIRED` | `PASS` | `L2/L3` · `tests/code.test.js` | Simulated `Team_Board` throw preserves registration and returns `REBUILD_REQUIRED`. |
| **AT-35** | `ScriptLock` timeout | Returns `LOCK_TIMEOUT` and performs zero writes to `Registrations` | `PASS` | `L2/L3` · `tests/integration/profile_master_and_backend.test.js`; `at_gap_coverage.test.js` | Verified `submitRegistration`, `cancelRegistration`, and `rebuildTeams` mutate zero rows. |
| **AT-36** | Concurrent Submit requests | Zero lost registrations and zero duplicate logical rows | `PASS` | `L3` · `tests/acceptance/ui_and_protection.test.js` | `Promise.all` burst of 8 requests (with duplicates) creates exactly 6 unique rows. *(Live lock in T4)* |
| **AT-37** | Submit after closing | Rejects with `REGISTRATION_CLOSED` | `PASS` | `L3` · `tests/code.test.js` | Verified submit after `Close_Rule` returns `REGISTRATION_CLOSED`. |
| **AT-38** | Cancel after closing | Rejects with `REGISTRATION_CLOSED` | `PASS` | `L3` · `tests/code.test.js` | Verified cancel after `Close_Rule` returns `REGISTRATION_CLOSED`. |
| **AT-39** | Cycle change | Computes new `Cycle_Key` and retains historical `Registrations` | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Verified week-2 registration creates new `Cycle_Key` while keeping week-1 row. |
| **AT-40** | Toronto DST transition | Preserves `America/Toronto` wall-clock times across Spring & Fall DST | `PASS` | `L1/L3` · `tests/code.test.js`; `helpers_and_rules.test.js` | Verified both March spring-forward and November fall-back keep `07:30`. |
| **AT-41** | Insufficient players at closing | Reports `INSUFFICIENT_CLOSED` when `< Min_Team_Players` at close | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified `evaluateAutoTeams` and `getPageData` return `INSUFFICIENT_CLOSED`. |
| **AT-42** | Multiple visitors use same Email | No ownership checks; normal registration/cancel rules apply | `PASS` | `L3` · `tests/acceptance/at_gap_coverage.test.js` | Verified any visitor can submit or cancel for a given player email. |
| **AT-43** | Registration operator fields | No operator or proxy tracking fields stored in `Registrations` | `PASS` | `L1/L3` · `tests/unit/helpers_and_rules.test.js`; `at_gap_coverage.test.js` | Verified `APP.REG_HEADERS` and sheet headers exclude operator/proxy columns. |
| **AT-44** | `CLOSED` page UI | Disables email input, Clear, Sign Up, and Cancel Spot buttons | `PASS` | `L3` · `tests/acceptance/ui_and_protection.test.js` | Verified in `Index.html` VM harness that all 4 controls render `disabled`. |
