# MGSA Pickup Soccer — Architecture Decisions (`ARCHITECTURE_DECISIONS.md`)

Concise record of key V1.6.8 architecture decisions so any agent understands *why* the system is built this way.

1. **ADR-01: Split Web App (`Index.html` vs. `Admin.html`)**
   - `GET /exec` renders `Index.html` (mobile-first player UI, zero Admin controls).
   - `GET /exec?page=admin` renders `Admin.html` (tabbed, mobile-friendly Admin Console behind `ADMIN_PIN`).
   - Prevents players from seeing or interacting with organizer controls (`AT-45`).

2. **ADR-02: PIN-Gated Admin Endpoints (`ADMIN_PIN`)**
   - All `10` server-side admin endpoints (`getAdminData` + `9` `admin*` functions) validate `ADMIN_PIN` from `ScriptProperties` (explicitly initialized — no hardcoded default PIN; returns `ADMIN_PIN_NOT_INITIALIZED` if unset and `UNAUTHORIZED` on invalid PIN; rotatable via `adminChangePin`, `AT-46`).

3. **ADR-03: Automatic Environment Detection via Bound Sheet ID**
   - `Code.gs` auto-detects `DEV` / `QA` / `UAT` / `PROD` Profile DB and Google Form URL from the bound `MGSA Pickup Master` Spreadsheet ID, eliminating manual `ScriptProperties` wiring errors.

4. **ADR-04: `ScriptLock` + `SpreadsheetApp.flush()` Before Unlock**
   - Every mutating endpoint acquires `ScriptLock`, persists changes, calls `SpreadsheetApp.flush()` *before* `releaseLock()`, and returns `LOCK_TIMEOUT` with zero writes if the lock cannot be acquired (`AT-35`, `AT-52`).

5. **ADR-05: Roster Freeze Rule (`Roster_Freeze_Hours = 1`)**
   - At `now >= T_event - Roster_Freeze_Hours`, all mutating player and admin endpoints reject with `ROSTER_FROZEN` and append `ROSTER_FROZEN_REJECTED` to `Audit_Log`; read-only views remain accessible (`AT-53`).

6. **ADR-06: Finalized Vacancy Claiming & Optimal In-Place Slot Fill**
   - After `adminFinalizeTeams`, cancellations open `[VACANT]` slots without shuffling existing players. Waitlist players claim FCFS (`claimVacancy`, `AT-54`), and `assignLateReplacements` / `claimVacancy` prioritize missing GK slots and minimize skill spread across 2 or 4 teams (`AT-55`).

7. **ADR-07: Zero-Dependency Local Test Runner + Separate Live QA E2E**
   - Local L1–L3 tests run on Node.js 22's built-in `node --test` with in-memory GAS mocks (`tests/mocks/gasMocks.js`) for fast CI (`< 1s`, zero runtime npm dependencies).
   - Live browser, `HtmlService`, Sheets protection, and real concurrency checks run via Playwright (`npm run test:e2e`) strictly against `QA` (`config/env/qa.json`).
