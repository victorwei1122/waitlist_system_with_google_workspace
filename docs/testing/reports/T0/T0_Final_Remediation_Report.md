# T0 Final Remediation Report (`M-01` – `M-05`)

- **Date:** `2026-12-05`
- **Parent Git Commit (`origin/main`):** `ec907f36b5b76f5f6f511e8bd8034d30e5f5b4fb` (`ec907f3`)
- **Evidence Run ID:** `2026-12-05_2126_ec907f3`

---

## 1. Resolution of Minor Findings (`M-01` – `M-05`)

### `M-01` — Secondary T0 Documents Updated
- Updated [`T0_Risk_Register.md`](T0_Risk_Register.md) (`R-01`–`R-05` preserved and traceable) and [`T0_Recommended_Backlog.md`](T0_Recommended_Backlog.md) (`BL-T1-01`–`BL-T4-04` traceable):
  - Reflects the `16`-suite / `32`-test local status (`EXIT_CODE=0`).
  - Updates `ProfileMaster.gs` to `89.25%` local `.gs` line coverage while preserving the legitimate `Stage T4` live Form `onFormSubmit` trigger risk (`R-01`).
  - Updates `.github/workflows/test.yml` status (`R-04`) while preserving GitHub branch protection verification.
  - Replaces `env/` references with `config/env/{dev,qa,uat,prod}.json` (`R-05`).
  - Reclassifies already-implemented `T1`–`T3` local repo items as `IMPLEMENTED IN REPO (Pending formal stage sign-off)` and keeps all `Stage T4` live-Google items `OPEN`.

### `M-02` — `AT-22` / `AT-23` Dedicated Test Suite Organization
- Extracted the un-overridden `Team_Count_Threshold=40` (`Players_Per_Team=12`) workflow test in [`tests/acceptance/at_gap_coverage.test.js`](../../../../tests/acceptance/at_gap_coverage.test.js) (lines `213–272`) into its own dedicated suite:
  - **`L3 Acceptance — Team Threshold Workflow (AT-22, AT-23)`**
- Verified all four scenarios (`39 -> 2 teams`, `40 -> 4 teams`, `41 -> 4 teams`, `41 -> 40 -> 39 -> 2 teams`) pass standalone ([`threshold_40_workflow_output.log`](runs/2026-12-05_2126_ec907f3/threshold_40_workflow_output.log) — `1` suite, `1/1` `PASS`) and in the full suite ([`full_suite_output.log`](runs/2026-12-05_2126_ec907f3/full_suite_output.log) — `16` suites, `32/32` `PASS`).

### `M-03` — V8 Coverage Metric Terminology & Scope
- Renamed `90.22%` across all T0 reports and manifest to **`Backend Apps Script (.gs) Line Coverage`** (`1,864 / 2,066` covered lines across `src/app/Code.gs` [`1,698 / 1,880` = `90.32%`] and `src/profile-master/ProfileMaster.gs` [`166 / 186` = `89.25%`], excluding `tests/**` via `--test-coverage-exclude="tests/**"` and excluding `src/app/Index.html` [`1,273` lines] from V8 CommonJS instrumentation; log: [`coverage_src_only.log`](runs/2026-12-05_2126_ec907f3/coverage_src_only.log)). Never presented as whole-application coverage.

### `M-04` — Repository State & File Disposition Inventory
No files were deleted or discarded, and CI/CD deployment changes were left uncommitted per instructions:

| Path | Purpose | Stage Ownership | Current State | Recommended Disposition Before T0 Freeze |
| :--- | :--- | :--- | :--- | :--- |
| `docs/ENVIRONMENTS.md` *(modified)* | Documents 4-env Drive/Sheet IDs and adds §5 GitHub Actions deployment setup | Ops / CI-CD (post-`T1`) | Complete (uncommitted diff for §5 CI/CD) | Isolate §5 CI/CD diff on a separate `chore/ci-deploy` branch (or commit separately only with owner approval) so T0 commit stays cleanly scoped |
| `scripts/clasp-env.sh` *(modified)* | Extracts Web App `deploymentId` from `config/env/*.json` for in-place `clasp deploy -i` | Ops / Release tooling | Complete (uncommitted diff) | Isolate on `chore/ci-deploy` branch (or commit separately after owner approval; do not deploy) |
| `.github/workflows/deploy.yml` *(untracked)* | Automated `dev` deploy on `main` + manual `workflow_dispatch` promotion (`qa`/`uat`/`prod`) | Ops / CI-CD (`Stage T4`+) | Complete locally; requires `CLASPRC_JSON` secret | Move/stage onto `chore/ci-deploy` branch rather than bundling into T0 baseline freeze commit without explicit owner CI/CD approval |
| `docs/testing/reports/T1/` | `T1` test infrastructure reports & logs (`gasMocks.js`, `syntheticFixtures.js`, `test.yml`) | **Stage T1** | Committed on `main` (`ec907f3`) prior to formal T0 freeze | **Retain in repo** as pre-staged draft `T1` artifacts; re-ratify formally when owner opens `T1` |
| `docs/testing/reports/T2/` | `T2` `L1`/`L2` unit & `ProfileMaster.gs` integration reports & logs | **Stage T2** | Committed on `main` (`ec907f3`) prior to formal T0 freeze | **Retain in repo** as pre-staged draft `T2` artifacts; re-ratify formally in `T2` |
| `docs/testing/reports/T3/` | `T3` `L3` acceptance & `node:vm` UI reports & logs | **Stage T3** | Committed on `main` (`ec907f3`) prior to formal T0 freeze | **Retain in repo** as pre-staged draft `T3` artifacts; re-ratify formally in `T3` |

### `M-05` — `Real Environment Result` Review (`AT-26`, `AT-27`, `AT-28`, `AT-40`, `AT-43`)
- **Changed to `N/A (Pure Logic/Schema)` (`4` ATs):**
  - `AT-26` (2-team Snake Draft), `AT-27` (4-team Snake Draft), `AT-28` (`Skill Total` sum): Pure in-memory sorting/arithmetic in `generateSnakeDraftTeams` (`Code.gs:850-887`) with zero Google service dependencies.
  - `AT-43` (No operator/proxy fields): Static 12-column schema (`APP.REG_HEADERS`, `Code.gs:45-58`) and `appendRow_` (`Code.gs:1421-1439`) with zero `Session` or caller lookups.
- **Retained as `NOT VERIFIED` (`1` AT — `AT-40`):**
  - Inspection of `src/app/Code.gs:1789-1793` (`formatZonedEpoch`) confirmed it branches to Google's **`Utilities.formatDate(new Date(epochMs), tz, pattern)`** inside Apps Script (falling back to `Intl.DateTimeFormat` only in Node.js) and interacts with `appsscript.json` `"timeZone": "America/Toronto"`. Therefore `AT-40` genuinely depends on Google runtime behavior and remains `NOT VERIFIED` (`40 NOT VERIFIED` + `4 N/A (Pure Logic/Schema)` = `44`).

---

## 2. Final Status

- **`SUCCESS`** — All five minor findings (`M-01`–`M-05`) are resolved, regression tests pass (`16` suites, `32/32` tests), and zero changes were made to `docs/TDD_V1.6.7.md` or production business logic. Final T0 baseline approval is left to the project owner.
