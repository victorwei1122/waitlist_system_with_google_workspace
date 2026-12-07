# MGSA Pickup Soccer — Carry-Forward Gaps (`CARRY_FORWARD_GAPS.md`)

> **Baseline:** T1 Sign-Off (`41a7da7f964b483b222ea7da28c93038735fcc68`, V1.6.8)
> **Rule:** Do not mark any criterion `FULL` until exact assertions/evidence exist and pass.

---

## 1. Seven Partial V1.6.8 Acceptance Criteria (Carry-Forward from T1)

| AT ID | Target Stage | Current Local Status | Specific Gap to Close |
| :---: | :---: | :---: | :--- |
| **AT-45** | **T2** | `PARTIAL` *(Live QA `FULL` via `J1`/`J3`)* | Add direct local tests invoking `doGet()` (expects `Index.html` without Admin controls) and `doGet({ parameter: { page: 'admin' } })` (expects `Admin.html`). |
| **AT-46** | **T2** | `PARTIAL` | `src/app/Code.gs` exposes `10` PIN-gated admin endpoints; currently `4 / 10` have invalid-PIN `UNAUTHORIZED` assertions. Add invalid-PIN `UNAUTHORIZED` assertions for the remaining `6 / 10`: `adminChangePin`, `adminFinalizeTeams`, `adminDropPlayer`, `adminLateCancelReplace`, `adminUpdateSkillAudit`, `adminRecordNoShow`. |
| **AT-52** | **T2** | `PARTIAL` | Add an explicit call-order assertion verifying `SpreadsheetApp.flush()` executes **before** `ScriptLock.releaseLock()` (not merely that `flush()` count increased). |
| **AT-53** | **T2** | `PARTIAL` | Add explicit `ROSTER_FROZEN` rejection + `ROSTER_FROZEN_REJECTED` audit-log assertion for `adminLateCancelReplace` (currently `7 / 8` mutating endpoints checked). |
| **AT-54** | **T3 / T4 (Live E2E)** | `PARTIAL` | Local single-threaded `LockService` mock only verifies sequential FCFS + `SLOT_ALREADY_TAKEN`. Real simultaneous concurrent `claimVacancy` race verification belongs in live QA integration/E2E (not T4 `J4`, which tested Submit/Cancel race). |
| **AT-55** | **T2** | `PARTIAL` | Add a dedicated 2-team multi-slot `assignLateReplacements` unit test with explicit skill-spread minimization and zero-existing-player-movement assertions (4-team case is already verified). |
| **AT-56** | **T2** | `PARTIAL` | Add `Profile_Audit_Log` assertions verifying `PROFILE_CREATED` and `PROFILE_UPDATED` entries in `tests/integration/profile_master_and_backend.test.js`. |

---

## 2. Optional Coverage & Operational Follow-Ups (Non-Blocking for T1)
- **Code.gs coverage branches (`T2`):** Consider adding unit tests for `> 6` concurrent batch replacement greedy fallback in `assignLateReplacements` and `CacheService` invalidation paths.
- **Live `onProfileFormSubmit` trigger OAuth (`Ops`):** One-time owner OAuth consent is required in each `Player Database Master` Apps Script project (`DEV`, `QA`, `UAT`) so Google Form submissions trigger `onProfileFormSubmit` live (`AT-08` / `AT-09` live closure).
