---
name: mgsa-gas-developer
description: >-
  Google Apps Script and Node.js test developer for MGSA Pickup Soccer (V1.6.8).
  Use when implementing or modifying Code.gs, ProfileMaster.gs, Index.html,
  Admin.html, or writing L1/L2/L3 tests under tests/.
---

# MGSA Google Apps Script Developer Skill

## Core Architecture Invariants (V1.6.8)
1. **Split Web App (`AT-45`):** `GET /exec` serves `Index.html` (player-only; must never expose Admin tabs or team-split controls). `GET /exec?page=admin` serves `Admin.html` (PIN-gated).
2. **Admin PIN Gate (`AT-46`):** All `10` PIN-gated admin endpoints (`getAdminData`, `adminSaveManualTeams`, `adminFinalizeTeams`, `adminRebuildTeams`, `adminSaveScheduleRule`, `adminChangePin`, `adminDropPlayer`, `adminLateCancelReplace`, `adminUpdateSkillAudit`, `adminRecordNoShow`) must reject invalid PINs with `UNAUTHORIZED`.
3. **Locking & Persistence (`AT-35`, `AT-52`):** All sheet mutations acquire `ScriptLock`, call `SpreadsheetApp.flush()` **before** `releaseLock()`, and return `LOCK_TIMEOUT` with zero writes if the lock cannot be acquired.
4. **Roster Freeze (`AT-53`):** At `now >= T_event - Roster_Freeze_Hours`, all mutating player and admin endpoints reject with `ROSTER_FROZEN` and append `ROSTER_FROZEN_REJECTED` to `Audit_Log`.
5. **Finalized Vacancy Claiming (`AT-54`, `AT-55`):** After `adminFinalizeTeams`, cancellations open `[VACANT]` slots without moving existing players. Waitlist players claim FCFS (`claimVacancy`); late-replacement placement prioritizes missing GK and minimizes skill spread across 2 or 4 teams.
6. **Manual Teams Protection (`AT-32`, `AT-33`, `AT-47`):** Automatic rebuilds must never overwrite `Manual_Teams`.
7. **Audit Trails (`AT-56`):** Registration, cancellation, FIFO promotion, finalize, vacancy, freeze-reject, and profile create/update events append to `Audit_Log` / `Profile_Audit_Log`.
8. **Cache & Cycle Hygiene:** Bypass `CacheService` on `PROFILE_NOT_FOUND` so new Google Form profiles work immediately; never carry over a stale `CANCELLED` status from before the current session `Open_Rule`; clear `Final_Status` cleanly on cycle rollover.

## UI & UX Invariants (`docs/memory/UX_AND_PRODUCT_PREFERENCES.md`)
- **Mobile-first Safari & Chrome (~90% of traffic):** Keep inputs `>= 16px` (prevents iOS Safari zoom), tap targets `>= 44px`, zero horizontal overflow.
- **Pro Sports Matchday Theme:** Preserve the FIFA / Champions League / Premier League / MLS inspired high-contrast visual style across `Index.html` and `Admin.html`.
- **Player Page Simplicity:** Never display `Other Games: ... · PENDING` lists or Admin controls on `Index.html`.
- **Tabbed Admin Console:** Keep `Admin.html` organized in categorized, low-scroll tabs for mobile pitch-side administration.

## Local Testing Conventions
- Runtime: Node.js 22 built-in `node --test` (zero runtime npm dependencies for L1–L3).
- Always isolate state per test using `createTestEnv` + `afterEach(() => env && env.teardown())` (`clearGasGlobals()`).
- Use synthetic data only (`tests/fixtures/syntheticFixtures.js`, `*@example.test`).
- Run `npm test` after every change and confirm `0` failures and `0` regressions in legacy/L1/L2/L3 suites.
