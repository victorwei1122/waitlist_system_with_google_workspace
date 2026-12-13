# T4 E2E Execution Results (Reconciled — V1.6.8 Unified `J1`–`J8`)

- **Run ID:** `2026-12-12_2257_3b436e6`
- **Commit SHA:** `3b436e65003b0a203d09a07c4414d5b7950908e7` (`QA` Web App `@10`)
- **Command:** `E2E_RUN_MUTATIONS=1 E2E_ADMIN_PIN=<qa-pin> npx playwright test tests/e2e/qa_e2e.spec.js --reporter=line`
- **Outcome:** **`8 passed (4.0m)`**, `0` failed, `0` skipped (`EXIT=0`)
- **Raw Log:** [`runs/2026-12-12_2257_3b436e6/t4_full_j1_j8_qa10.log`](runs/2026-12-12_2257_3b436e6/t4_full_j1_j8_qa10.log)

| # | Journey | Result | Verification Highlights |
| :-: | :--- | :---: | :--- |
| 1 | `J1` — QA Player Web App Load | **`PASS`** | `#envBadge` shows `qa`; `#tabAdmin` count = `0` |
| 2 | `J2` — Multi-Context Anonymous Access | **`PASS`** | 2 independent Chrome contexts load QA without Google login |
| 3 | `J3` — QA Admin Console Unlock | **`PASS`** | Explicit `E2E_ADMIN_PIN` unlocks Teams, Waitlist, and Settings tabs |
| 4 | `J4` — Concurrent Multi-Player & Submit/Cancel Race | **`PASS`** | 3-browser submit, double-submit idempotency, and Submit vs. Cancel race under live `ScriptLock` |
| 5 | `J5` — Live Sheets Protection & Timezone | **`PASS`** | `Manual_Teams` (Column E) protected + `America/Toronto` verified via Sheets API |
| 6 | `J6` — Deterministic `CLOSED` Controls (`AT-44`) | **`PASS`** | `E2E_CLOSED` disables all registration controls; rule disabled in `finally` |
| 7 | `J7` — Live Anonymous Google Form (`AT-08`/`AT-09`) | **`PASS`** | Synthetic Parent & Child responses confirmed in `Player Database Master [QA]` |
| 8 | `J8` — Simultaneous Concurrent `claimVacancy` (`AT-54`) | **`PASS`** | Live `ScriptLock` race: 1 `VACANCY_CLAIMED`, 1 `SLOT_ALREADY_TAKEN`, 0 existing moved; `E2E_VACANCY` disabled in `finally` |
