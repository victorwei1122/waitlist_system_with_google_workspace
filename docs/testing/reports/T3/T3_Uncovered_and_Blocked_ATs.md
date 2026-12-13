# T3 Uncovered and Blocked ATs (Reconciled — V1.6.8)

- **Combined V1.6.8 Acceptance Status (`AT-01` – `AT-56`):** **`0` Uncovered / `0` Blocked / `56 / 56` `FULL`** across local `L1`–`L3` (`47/47` tests) + live Google `QA` `T4` E2E (`J1`–`J8` on QA `@9`).
- **Local-Only vs. Live QA Boundary (Explicit Disclosure):**
  - **Local `L1`–`L3` Suite:** `55 / 56` `FULL`, `1 / 56` `PARTIAL` (`AT-54` sequential FCFS verified locally; real simultaneous multi-browser `ScriptLock` contention verified live in `T4` `J8` at `3bbaf8b`).
  - **Live Cloud Evidence (`T4` `J1`–`J8`):** Verified live `ScriptLock` concurrency (`AT-14`, `AT-36`, `AT-54`), live Google Sheets `Range.protect()` (`AT-33`), live `HtmlService` browser rendering & `CLOSED` disabled controls (`AT-12`, `AT-44`, `AT-45`), live `ADMIN_PIN` fail-closed initialization & unlock (`AT-46`), live `Schedule_Rules` mutation (`AT-48`), and live `Audit_Log` persistence (`AT-56`).
- **Non-Blocking Pre-UAT / Pre-PROD Operational Notes:**
  1. **Explicit `ADMIN_PIN` Initialization (`CONFIRMED`):** Owner confirmed `ADMIN_PIN` is initialized in `ScriptProperties` across all 4 environments (`DEV`, `QA`, `UAT`, `PROD`).
  2. Complete one-time `Profile Admin -> Setup Profiles Tab & Form Sync Trigger` OAuth consent in each environment's `Player Database Master` sheet (`AT-08`/`AT-09` live trigger activation).
