# T4 E2E Test Report (Reconciled — V1.6.8 Unified Live QA `J1`–`J8`)

- **Stage:** `T4` — Live Google `QA` End-to-End Verification (`J1` – `J8`)
- **Application Version:** `1.6.8` (`main`, Commit `3b436e65003b0a203d09a07c4414d5b7950908e7`, CI Run [`49063602922`](https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/49063602922) `success`)
- **Target Environment:** **Google `QA` ONLY** (`config/env/qa.json`, Web App `@10` — hard safety guard aborts if `PROD` URL/scriptId is ever targeted)
- **Status Summary (Three-Dimension Result):**
  - **Stage Execution Status:** **`FULL PASS`** *(all `8 / 8` live `QA` Playwright journeys `J1`–`J8` executed and passed in one unified run against `QA` `@10`)*
  - **Live `QA` E2E (`E2E_RUN_MUTATIONS=1 E2E_ADMIN_PIN=<qa-pin> npx playwright test tests/e2e/qa_e2e.spec.js`):** **`PASS`** (`8` passed, `0` failed, `0` skipped in `4.0m`, `EXIT=0`)
  - **Local Node Regression (`npm test`):** **`PASS`** (`10` files, `18` suites, `47` unique tests, `47` passed, `0` failed, `0` skipped, `EXIT=0`)

---

## Live QA Journey Results (`J1` – `J8` on `QA` `@10`, `2026-12-12`)

| Journey | Linked ATs | Scope Verified Live on Google `QA` `@10` | Result |
| :---: | :---: | :--- | :---: |
| **`J1`** | `AT-45` | Player Web App (`/exec`) renders with `qa` `#envBadge` and zero `#tabAdmin` controls | **`PASS`** |
| **`J2`** | `AT-01`, `AT-03`, `AT-11`, `AT-13`, `AT-42`, `AT-44` | Multi-context anonymous access + `OPEN`/`CLOSED` control state rendering | **`PASS`** |
| **`J3`** | `AT-45`, `AT-46` | Admin Console (`?page=admin`) unlocks with explicit `E2E_ADMIN_PIN` (env var only; no hardcoded default PIN) & renders Teams, Waitlist, and Match Settings tabs | **`PASS`** |
| **`J4`** | `AT-02`, `AT-12`, `AT-14`, `AT-36` | Multi-player concurrent submit (3 browsers), same-player concurrent double-submit idempotency, and simultaneous Submit vs. Cancel race under live `ScriptLock` | **`PASS`** |
| **`J5`** | `AT-33`, `AT-40` | Live Google Sheets API verification of `Team_Board` Column E (`Manual_Teams`) Range Protection & `America/Toronto` spreadsheet timezone | **`PASS`** |
| **`J6`** | `AT-44`, `AT-48` | Admin creates deterministic `E2E_CLOSED` session via `adminSaveScheduleRule`, anonymous player verifies all registration controls disabled, rule disabled in `finally` | **`PASS`** |
| **`J7`** | `AT-08`, `AT-09` | Live anonymous QA Google Form submissions for synthetic Parent & Child land in `Player Database Master [QA]` | **`PASS`** |
| **`J8`** | `AT-18`, `AT-19`, `AT-54`, `AT-56` | Simultaneous two-browser `claimVacancy` race on finalized `E2E_VACANCY` under live `ScriptLock` → exactly 1 `VACANCY_CLAIMED` (`Synth E2E Three`, Team A), 1 `VACANCY_CLAIM_REJECTED` (`SLOT_ALREADY_TAKEN`, `Synth Form Parent`), 0 existing players moved (`Synth E2E Two` untouched), rule disabled in `finally` | **`PASS`** |

---

## Cleanup & Evidence Artifacts
- **Post-Run QA Cleanup Note:** Interactive Sheets API check (`Schedule_Rules!A1:D1010`) confirmed `E2E_CLOSED` = `FALSE` and `E2E_VACANCY` = `FALSE` (raw output of the cleanup check is not included as a separate file in the listed run artifacts).
- **Unified `J1`–`J8` Raw Log (`QA` `@10`, `2026-12-12`):** [`runs/2026-12-12_2257_3b436e6/t4_full_j1_j8_qa10.log`](runs/2026-12-12_2257_3b436e6/t4_full_j1_j8_qa10.log)
- **Live QA `Audit_Log` `J8` Proof (`20261212-E2E_VACANCY`):** [`runs/2026-12-12_2257_3b436e6/qa_audit_log_j8.tsv`](runs/2026-12-12_2257_3b436e6/qa_audit_log_j8.tsv)
- **Local Regression Log (`47/47`):** [`runs/2026-12-12_2257_3b436e6/local_regression.log`](runs/2026-12-12_2257_3b436e6/local_regression.log)
- **Detailed Audit & Manifest:** [`T4_Verification_Audit_Report.md`](T4_Verification_Audit_Report.md), [`T4_Run_Manifest.json`](T4_Run_Manifest.json)
- Historical Dec 6 (`J1`–`J7`) and Dec 11 (`J8` on `@9`) raw logs remain preserved untouched under `runs/`.
