# MGSA Pickup Soccer — Carry-Forward Gaps (`CARRY_FORWARD_GAPS.md`)

> **Baseline:** T1 Sign-Off (`41a7da7f964b483b222ea7da28c93038735fcc68`, V1.6.8)
> **Rule:** Do not mark any criterion `FULL` until exact assertions/evidence exist and pass.

---

## 1. Seven Partial V1.6.8 Acceptance Criteria (T2 Closure Status)

| AT ID | Target Stage | Status | Details / Remaining Gap |
| :---: | :---: | :---: | :--- |
| **AT-45** | **T2** | **`CLOSED (LOCAL FULL)`** *(Live QA `FULL` via `J1`/`J3`)* | Closed in `tests/integration/admin_console.test.js`: direct local `app.doGet()` (`Index`) and `app.doGet({ parameter: { page: 'admin' } })` (`Admin`) routing verified. |
| **AT-46** | **T2** | **`CLOSED (LOCAL FULL)`** | Closed in `tests/integration/admin_console.test.js`: all `10 / 10` PIN-gated admin endpoints verified for invalid-PIN `UNAUTHORIZED`, plus P0 fail-closed `ADMIN_PIN_NOT_INITIALIZED` check when `ADMIN_PIN` is unset. |
| **AT-52** | **T2** | **`CLOSED (LOCAL FULL)`** | Closed in `tests/integration/admin_console.test.js`: explicit `callEvents` ordering assertion verifies `tryLock:ok < flush < releaseLock`. |
| **AT-53** | **T2** | **`CLOSED (LOCAL FULL)`** | Closed in `tests/unit/late_cancellation.test.js` & `src/app/Code.gs`: `ROSTER_FROZEN` + `ROSTER_FROZEN_REJECTED` audit log verified on `adminLateCancelReplace` and `adminUpdateSkillAudit` (while `adminRecordNoShow` remains allowed after freeze). |
| **AT-54** | **T3 / T4 (Live E2E)** | **`CLOSED (LIVE QA FULL)`** | Closed in `tests/e2e/qa_e2e.spec.js` (`J8`, `2026-12-11`) against live QA deployment `@9`: simultaneous two-browser `claimVacancy` under live `ScriptLock` produced exactly 1 `VACANCY_CLAIMED` (`Synth E2E Three`) and 1 `VACANCY_CLAIM_REJECTED` (`SLOT_ALREADY_TAKEN`, `Synth Form Parent`) in QA `Audit_Log` (`docs/testing/reports/T4/runs/2026-12-11_2028_at54/`). |
| **AT-55** | **T2** | **`CLOSED (LOCAL FULL)`** | Closed in `tests/unit/late_cancellation.test.js`: dedicated 2-team multi-slot `assignLateReplacements` unit test verifies 0 existing players moved, missing GK restored, and skill spread minimized (`16` vs `13`). |
| **AT-56** | **T2** | **`CLOSED (LOCAL FULL)`** | Closed in `tests/integration/profile_master_and_backend.test.js` & `tests/unit/late_cancellation.test.js`: `Profile_Audit_Log` `PROFILE_CREATED` / `PROFILE_UPDATED` verified + P1 non-silent audit-write failure surfacing verified on both `Audit_Log` and `Profile_Audit_Log`. |

---

## 2. Optional Coverage & Operational Follow-Ups (Post-V1.6.8 Sign-Off)
- **Code.gs coverage branches (`T2`):** Consider adding unit tests for `> 6` concurrent batch replacement greedy fallback in `assignLateReplacements` and `CacheService` invalidation paths.
- **Live `onProfileFormSubmit` trigger OAuth (`Ops`):** One-time owner OAuth consent is required in each `Player Database Master` Apps Script project (`DEV`, `QA`, `UAT`) so Google Form submissions trigger `onProfileFormSubmit` live (`AT-08` / `AT-09` live closure).
