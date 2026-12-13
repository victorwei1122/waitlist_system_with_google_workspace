# T3 Acceptance Test Results

> **V1.6.8 Reconciliation Notice (`2026-12-12`):** The table below preserves the **historical Dec 5 V1.6.7 T3 run (`AT-01`–`AT-44`, `31` tests)**. For the authoritative **V1.6.8 T3 acceptance results (`AT-01`–`AT-56`, `18` suites, `47 / 47` unique local tests + live QA `T4` `J1`–`J8` -> `56 / 56` `FULL`, `86.76%` backend `.gs` line coverage, CI Run `48916424251`)**, see [`T3_AT_Traceability_Matrix.csv`](T3_AT_Traceability_Matrix.csv), [`T3_Verification_Audit_Report.md`](T3_Verification_Audit_Report.md), [`T3_Test_Coverage_Report.md`](T3_Test_Coverage_Report.md), and [`T3_Execution_Report.md`](T3_Execution_Report.md).

---

## Historical Dec 5 V1.6.7 T3 Run (Preserved)

## High-Level Summary
- **Command Executed:** `npm test` (`EXIT_CODE=0`)
- **Runtime:** Node.js `v22.17.0`, npm `10.9.2`
- **Initial T3 Run (`2012`):** `10` suites, `19` tests, `19` passed, `0` failed (`37/44` ATs covered before `T2` & `ui_and_protection.test.js`) — [`t3_test_output.log`](runs/2026-12-05_2012_81dd3df/t3_test_output.log)
- **Current Verified Full Suite (`2025`):** **`15` suites, `31` tests, `31` passed, `0` failed, `0` skipped** — [`t0_verified_test_output.log`](../T0/runs/2026-12-05_2025_81dd3df/t0_verified_test_output.log)
- **Acceptance Criteria Status:** **`44 / 44` (`100.0%`) Covered & Passing locally**

---

## Acceptance Test Case Table (`AT-01` – `AT-44`)

| Case ID | Description | Expected Behavior | Status | Test File | Justification / Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AT-01** | First Submit | One `ACTIVE` or `WAITLIST` row created per phase | `PASS` | `tests/code.test.js` | Verified in Phase A and Phase B. |
| **AT-02** | Repeated Submit for `ACTIVE` player | Idempotent; no duplicate row | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Row count unchanged on repeat submit. |
| **AT-03** | `ACTIVE` player Cancel | Status becomes `CANCELLED` | `PASS` | `tests/code.test.js` | Verified `CANCELLED` status update. |
| **AT-04** | `CANCELLED` player re-registers | Existing row reused | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Row count & `First_Submitted_At` preserved. |
| **AT-05** | Profile not found | `PROFILE_NOT_FOUND` | `PASS` | `tests/code.test.js` | Verified missing email lookup. |
| **AT-06** | Duplicate Profile Email | `PROFILE_DUPLICATE` | `PASS` | `tests/code.test.js` | Verified duplicate email rejection. |
| **AT-07** | Effective Skill Level | Audit skill takes priority over Self | `PASS` | `tests/code.test.js` | Verified `Audit=5` overrides `Self=1`. |
| **AT-08** | Form updates existing Profile | Existing `Player_ID` retained | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Added in T2; `Player_ID` & `Audit` preserved. |
| **AT-09** | Parent creates child Profile | Independent `Player_ID` generated | `PASS` | `tests/integration/profile_master_and_backend.test.js` | Added in T2; distinct UUID generated. |
| **AT-10** | Parent registers child | Child `Player_ID` stored | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified target `SYNTH-PID-2` stored. |
| **AT-11** | Visitor registers friend | Target player registered | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified unauthenticated friend registration. |
| **AT-12** | Visitor registers multiple players | Separate correct registrations via UI | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified via `Index.html` VM harness. *(Live browser in T4)* |
| **AT-13** | Visitor cancels another player | Target registration cancelled | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified unauthenticated cancellation. |
| **AT-14** | Conflicting Submit / Cancel | Deterministic final state under lock | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Sequential Submit -> Cancel -> `CANCELLED`. *(Live lock in T4)* |
| **AT-15** | Registration before generation trigger | Remains `ACTIVE` in Phase A | `PASS` | `tests/code.test.js` | Verified `BEFORE_GENERATION_TIME`. |
| **AT-16** | Generation trigger reached | Teams generated at `>= Min_Team_Players` | `PASS` | `tests/code.test.js` | Verified `GROUPED` state. |
| **AT-17** | Delay reached, minimum not met | `INSUFFICIENT_OPEN` message | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `INSUFFICIENT_OPEN`. |
| **AT-18** | Capacity reached after generation | New registration enters `WAITLIST` | `PASS` | `tests/code.test.js` | Verified player 13 enters `WAITLIST`. |
| **AT-19** | `ACTIVE` cancel with `WAITLIST` | Earliest `WAITLIST` promoted FIFO | `PASS` | `tests/code.test.js` | Verified strict FIFO promotion. |
| **AT-20** | `WAITLIST` cancellation | Triggers no promotion | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Player 12 stays `WAITLIST` when player 11 cancels. |
| **AT-21** | Re-register `CANCELLED` player | Existing record reused | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified row reuse & timestamp preservation. |
| **AT-22** | Team count reaches threshold | Switches to 4 teams | `PASS` | `tests/code.test.js` | Verified 2 -> 4 team transition. |
| **AT-23** | Team count falls below threshold | Switches to 2 teams | `PASS` | `tests/code.test.js` | Verified 4 -> 2 team transition. |
| **AT-24** | Team capacity increase | FIFO promotion on `rebuildTeams` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Capacity 10 -> 12 promotes player 12. |
| **AT-25** | Team capacity decrease | Excess `ACTIVE` moved to `WAITLIST` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Capacity 12 -> 10 moves player 12 to `WAITLIST`. |
| **AT-26** | Snake draft, two teams | `A, B, B, A` sequence | `PASS` | `tests/code.test.js` | Verified exact team assignments. |
| **AT-27** | Snake draft, four teams | `A, B, C, D, D, C, B, A` sequence | `PASS` | `tests/code.test.js` | Verified exact 4-team assignments. |
| **AT-28** | Skill Total calculation | Sum of `ACTIVE` effective skills | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `15 + 15 = 30`. |
| **AT-29** | `Manual_Teams` empty | Reports `EMPTY` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `manualTeams.status === 'EMPTY'`. |
| **AT-30** | Valid `Manual_Teams` | Displays rosters & `skillTotal` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `VALID` & `skillTotal === 15`. |
| **AT-31** | Invalid `Manual_Teams` | Warning displayed; text retained | `PASS` | `tests/code.test.js` | Verified `NEEDS_REVIEW` & text preservation. |
| **AT-32** | Automatic rebuild | Only `All_Players` & `Auto_Teams` updated | `PASS` | `tests/code.test.js` | Verified `Manual_Teams` untouched. |
| **AT-33** | `Manual_Teams` protection | Range Protection + never overwritten | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified col 5 Range Protection. *(Live ACL in T4)* |
| **AT-34** | `Team_Board` write failure | Registration kept; `REBUILD_REQUIRED` | `PASS` | `tests/code.test.js` | Verified graceful recovery. |
| **AT-35** | `ScriptLock` timeout | `LOCK_TIMEOUT`; zero writes | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified zero `Registrations` rows written. |
| **AT-36** | Concurrent Submit requests | Zero lost or duplicate records | `PASS` | `tests/acceptance/ui_and_protection.test.js` | `Promise.all` burst creates exact 6 unique rows. *(Live lock in T4)* |
| **AT-37** | Submit after closing | `REGISTRATION_CLOSED` | `PASS` | `tests/code.test.js` | Verified post-close rejection. |
| **AT-38** | Cancel after closing | `REGISTRATION_CLOSED` | `PASS` | `tests/code.test.js` | Verified post-close rejection. |
| **AT-39** | Cycle change | New `Cycle_Key`; history retained | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified week-1 row retained on week-2 submit. |
| **AT-40** | Toronto DST transition | Schedule times remain correct | `PASS` | `tests/code.test.js`; `helpers_and_rules.test.js` | Verified both Spring & Fall DST transitions. |
| **AT-41** | Insufficient players at closing | `INSUFFICIENT_CLOSED` | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified closed + `< Min_Team_Players`. |
| **AT-42** | Multiple visitors use same Email | Normal registration rules apply | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified no ownership lockouts. |
| **AT-43** | Registration operator fields | No operator/proxy fields stored | `PASS` | `tests/acceptance/at_gap_coverage.test.js` | Verified `Registrations` header schema. |
| **AT-44** | `CLOSED` page UI | All registration controls disabled | `PASS` | `tests/acceptance/ui_and_protection.test.js` | Verified in `Index.html` VM harness (`email`, `Clear`, `Sign Up`, `Cancel Spot` all `disabled`). |
