# T4 E2E Test Report

- **Stage:** `T4` — Google `QA` End-to-End Verification & T0 Gap Closure
- **Status Summary (Three-Dimension Result):**
- **Stage Execution Status:** `FULL_PASS` *(`J1`–`J8` executed and `PASS` against live Google `QA` Web App, Sheets API, and Google Form)*
- **Live `QA` E2E (`E2E_RUN_MUTATIONS=1 npm run test:e2e`):** `PASS` (`J1`–`J7` `7/7` in `2.2m` + `J8` [`AT-54` live concurrent `claimVacancy`] `1/1` in `2.3m`)
- **Local Node Regression (`npm test`):** `PASS` (`18` suites, `47` tests, `47` passed, `0` failed)

## V1.6.8 Carry-Forward Closure (`AT-54` — Live Simultaneous `claimVacancy`)
- **Journey `J8` (`tests/e2e/qa_e2e.spec.js`, `2026-12-11`):** **`FULL_PASS`** on live QA deployment `@9` (`ADMIN_PIN` initialized in QA `ScriptProperties`; P0 fail-closed `ADMIN_PIN_NOT_INITIALIZED` also verified live prior to initialization).
- Two independent Playwright Chrome contexts (`synth.e2e.3@example.test` and `synth.form.parent.1796610155642@example.test`) simultaneously clicked **`⚡ Claim Open Spot`** against a single `[VACANT]` slot on finalized `E2E_VACANCY` under live Google Apps Script `ScriptLock`.
- **Verified Live `Audit_Log` Proof (`runs/2026-12-11_2028_at54/qa_audit_log_at54.tsv`):**
  - `VACANCY_OPENED`: `Synth E2E One` (`ACTIVE -> VACANT`)
  - `VACANCY_CLAIMED`: `Synth E2E Three` (`WAITLIST -> ACTIVE`, Team A)
  - `VACANCY_CLAIM_REJECTED`: `Synth Form Parent` (`WAITLIST -> WAITLIST`, `SLOT_ALREADY_TAKEN`)
  - Existing finalized player `Synth E2E Two` remained untouched on Team B (`0` existing players moved, `0` double-booking).
- **Evidence:** [`runs/2026-12-11_2028_at54/j8_at54_live_qa.log`](runs/2026-12-11_2028_at54/j8_at54_live_qa.log) & [`runs/2026-12-11_2028_at54/qa_audit_log_at54.tsv`](runs/2026-12-11_2028_at54/qa_audit_log_at54.tsv).

## T0 Unresolved Verification Items (`UV-01` – `UV-05`) Closure Status
| T0 Item | Affected ATs | Closure Status After T4 (`J1`–`J7`) |
| :--- | :--- | :--- |
| **`UV-01`** | `AT-14`, `AT-36`, `AT-35` | **`AT-14` & `AT-36` CLOSED (`PASS` in `J4`)** — live multi-player concurrent submit, same-player double-submit, and simultaneous Submit vs Cancel race verified under live `ScriptLock`. (`AT-35` 10s lock-timeout error path remains local mock-verified by design.) |
| **`UV-02`** | `AT-33` | **CLOSED (`PASS` in `J5`)** — live Google Sheets `Team_Board` Column E (`Manual_Teams`) strict Range Protection verified via Sheets API. |
| **`UV-03`** | `AT-12`, `AT-42`, `AT-44` | **CLOSED (`PASS` in `J2`, `J4`, `J6`)** — real Chrome `HtmlService` multi-player registration, multi-context anonymous access, and deterministic `CLOSED` disabled controls verified live. |
| **`UV-04`** | `AT-08`, `AT-09` | **CLOSED (`PASS` in `J7`)** — live anonymous QA Google Form submissions for synthetic Parent & Child verified landing in `Player Database Master [QA]`. *(Complete one-time `Profile Admin -> Setup Profiles Tab & Form Sync Trigger` OAuth consent in each sheet to activate live `onProfileFormSubmit` auto-sync.)* |
| **`UV-05`** | `AT-22`, `AT-23` | **Local L3 `FULL PASS`** (40-player threshold `39->2`, `40->4`, `41->4`, `40->39->2`). |

## Evidence
- Full T0-closure live `QA` Playwright log (`J1`–`J7`): [`runs/2026-12-06_2120/t4_e2e_full_t0_closure.log`](runs/2026-12-06_2120/t4_e2e_full_t0_closure.log)
- Prior `J1`–`J4` mutation log: [`runs/2026-12-06_1533/t4_e2e_mutations_output.log`](runs/2026-12-06_1533/t4_e2e_mutations_output.log)
- Initial read-only `QA` log (`J1`–`J3`): [`runs/2026-12-06_1528/t4_e2e_output.log`](runs/2026-12-06_1528/t4_e2e_output.log)
