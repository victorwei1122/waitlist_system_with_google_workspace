# T1 Test Coverage Report (Reconciled — V1.6.8)

- **Baseline Commit:** `a51d8736468d3b15690f782b98f7e4eef37c1d63` (`main`, `origin/main`)
- **Application Version:** `1.6.8` (`package.json`)
- **Runtime:** Node.js `v22.17.0` / npm `10.9.2`
- **Documentation Check (`T1-INF-09`):** `PASS` — [`docs/TESTING_SETUP.md`](../../../TESTING_SETUP.md) updated and verified against V1.6.8 repository structure, all 5 local npm test commands, `npm run test:e2e`, mock vs. live QA E2E distinction, and synthetic-data/PROD safety rules.
- **Raw Artifacts:**
  - Production-only V8 table: [`runs/2026-12-06_2130_a51d873/coverage_src_only.log`](runs/2026-12-06_2130_a51d873/coverage_src_only.log)
  - Exact LCOV numerators/denominators: [`runs/2026-12-06_2130_a51d873/coverage_all.lcov`](runs/2026-12-06_2130_a51d873/coverage_all.lcov)

---

## 1. Per-File V8 Coverage Breakdown (Strictly Scoped)

### A. Production Backend Apps Script Files (`src/**/*.gs`)
*Command:*
```bash
node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

| File | Lines Covered / Total | Line % | Branches Covered / Total | Branch % | Functions Covered / Total | Func % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `src/app/Code.gs` | `3,175 / 3,824` | **`83.03%`** | `740 / 1,115` | `66.37%` | `231 / 254` | **`90.94%`** |
| `src/profile-master/ProfileMaster.gs` | `208 / 232` | **`89.66%`** | `41 / 79` | `51.90%` | `21 / 25` | **`84.00%`** |
| **Combined Production Backend `.gs` (Weighted)** | **`3,383 / 4,056`** | **`83.41%`** | **`781 / 1,194`** | **`65.41%`** | **`252 / 279`** | **`90.32%`** |

### B. Excluded Production Source Files (Explicit Disclosure)
- **`src/app/Index.html`** (`1,408` lines) and **`src/app/Admin.html`** (`1,082` lines): HTML/CSS/inline client JS templates served by Google Apps Script `HtmlService`. Node.js V8 CommonJS coverage does **not** instrument `.html` files (even though `Index.html`'s `<script>` is executed via `node:vm` in `tests/acceptance/ui_and_protection.test.js`). Therefore, **`83.41%` is Backend Apps Script (`.gs`) Line Coverage only—NOT overall application coverage.**
- **`src/app/appsscript.json`** and **`src/profile-master/appsscript.json`**: Declarative JSON manifests (not executable JS).

### C. Non-Production Test Infrastructure Files (Reported Separately — Never Combined with Production Coverage)
*Source:* [`coverage_all.lcov`](runs/2026-12-06_2130_a51d873/coverage_all.lcov)

| File | Role | Lines Covered / Total | Line % | Branches Covered / Total | Branch % | Functions Covered / Total | Func % |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `tests/mocks/gasMocks.js` | Mock Services | `263 / 278` | `94.60%` | `90 / 97` | `92.78%` | `65 / 73` | `89.04%` |
| `tests/fixtures/syntheticFixtures.js` | Synthetic Fixtures | `74 / 74` | `100.00%` | `7 / 7` | `100.00%` | `3 / 3` | `100.00%` |

---

## 2. LCOV & Coverage Reproducibility

Both coverage artifacts under `runs/2026-12-06_2130_a51d873/` were generated on Node.js `v22.17.0` / npm `10.9.2` over the exact 10 test files (`tests/code.test.js`, `tests/unit/*.test.js`, `tests/integration/*.test.js`, `tests/acceptance/*.test.js`):

1. **Production-Only V8 Summary (`coverage_src_only.log`):**
   ```bash
   node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
     tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
   ```
   - **Inclusion:** All CommonJS-loaded production `.gs` files (`src/app/Code.gs`, `src/profile-master/ProfileMaster.gs`).
   - **Exclusion:** `tests/**` excluded via `--test-coverage-exclude="tests/**"`; `.html` templates (`Index.html`, `Admin.html`) and JSON manifests are not CommonJS modules and are excluded by Node V8.
2. **Full Unfiltered LCOV (`coverage_all.lcov`):**
   ```bash
   node --test --experimental-test-coverage --test-reporter=lcov \
     --test-reporter-destination=docs/testing/reports/T1/runs/2026-12-06_2130_a51d873/coverage_all.lcov \
     tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
   ```
   - Used strictly to extract exact `LF`/`LH`, `BRF`/`BRH`, and `FNF`/`FNH` numerators/denominators per file—keeping `src/**/*.gs` strictly separated from `tests/mocks/gasMocks.js` and `tests/fixtures/syntheticFixtures.js`. (Note: Node V8 branch totals can vary slightly between runs due to lazy JIT compilation, e.g., `65.08%` in `coverage_src_only.log` vs. `65.41%` in `coverage_all.lcov`, while line and function numerators/denominators remain identical.)

---

## 3. Historical Coverage Reconciliation (Dec 5 V1.6.7 `90.00%` vs. `90.32%` vs. Dec 6 V1.6.8 `83.03%`)

> **Correction Note (Historical Raw Logs Preserved Untouched):** An earlier V1.6.7 T1 report listed `src/app/Code.gs` at `90.00%`, whereas the later T0 Round 2 coverage artifact showed `90.32%` (`1,698 / 1,880`). Direct inspection of both preserved Dec 5 raw logs confirms these came from **two different commits and test counts**, not a calculation error:

| Historical Artifact (Untouched) | Commit | Tests | `src/app/Code.gs` | `ProfileMaster.gs` | Combined `.gs` | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| [`T1/runs/2026-12-05_2033_81dd3df/t1_verified_coverage.log`](runs/2026-12-05_2033_81dd3df/t1_verified_coverage.log) | `81dd3df` (Dec 5, pre-T0 R2) | `31` | `1,692 / 1,880` (`90.00%`) | `166 / 186` (`89.25%`) | `1,858 / 2,066` (`89.93%`) | `Code.gs` lines `1394-1399` uncovered; unfiltered table `all files` (`93.47%`) included `tests/**`. |
| [`T0/runs/2026-12-05_2126_ec907f3/coverage_src_only.log`](../T0/runs/2026-12-05_2126_ec907f3/coverage_src_only.log) | `ec907f3` (Dec 5, T0 R2) | `32` | `1,698 / 1,880` (`90.32%`) | `166 / 186` (`89.25%`) | `1,864 / 2,066` (`90.22%`) | Adding the 32nd test (`AT-22`/`AT-23` 40-player workflow) covered `Code.gs` lines `1394-1399` (`+6` lines: `1,692 -> 1,698`). |
| [`T1/runs/2026-12-06_2130_a51d873/coverage_src_only.log`](runs/2026-12-06_2130_a51d873/coverage_src_only.log) | `a51d873` (Dec 6, V1.6.8) | `44` | `3,175 / 3,824` (`83.03%`) | `208 / 232` (`89.66%`) | `3,383 / 4,056` (`83.41%`) | `+1,477` more covered lines in `Code.gs`, while total `Code.gs` lines grew `+1,944` (`1,880 -> 3,824`). |

**Why the percentage decreased in V1.6.8 despite `+1,519` more covered production lines:**
- `src/app/Code.gs` more than doubled in size (`+1,944` lines) for V1.6.8 features: Admin Console endpoints (`adminLateCancelReplace`, `adminFinalizeTeams`, `adminRecordNoShow`, `readAuditLog_`), `CacheService` live-GAS-only branches (`typeof module === 'undefined'`), `doGet` HTML template serving, `ensureRegHeaders_`, and greedy fallback paths for `> 6` concurrent batch replacements.
- Uncovered lines in `Code.gs` are primarily live-GAS-only `CacheService` guards, `doGet` `HtmlService` rendering, defensive `catch` blocks, and large-batch (`> 6`) greedy fallback branches.

---

## 4. Layer-by-Layer Test Execution Summary (`2026-12-06T21:28:45-05:00`)

| Command | Exit Code | Test Files | Suites | Unique Tests | Passed | Failed | Skipped | Raw Log |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `npm run test:legacy` | `0` | `1` | `4` | `8` | `8` | `0` | `0` | [`legacy.log`](runs/2026-12-06_2130_a51d873/legacy.log) |
| `npm run test:unit` | `0` | `3` | `4` | `11` | `11` | `0` | `0` | [`unit.log`](runs/2026-12-06_2130_a51d873/unit.log) |
| `npm run test:integration` | `0` | `3` | `4` | `12` | `12` | `0` | `0` | [`integration.log`](runs/2026-12-06_2130_a51d873/integration.log) |
| `npm run test:acceptance` | `0` | `3` | `6` | `13` | `13` | `0` | `0` | [`acceptance.log`](runs/2026-12-06_2130_a51d873/acceptance.log) |
| **Layer Sum (Verification)** | — | **`10`** | **`18`** | **`44`** | **`44`** | **`0`** | **`0`** | *Exact match with `npm test`* |
| **`npm test` (Unified)** | **`0`** | **`10`** | **`18`** | **`44`** | **`44`** | **`0`** | **`0`** | [`all.log`](runs/2026-12-06_2130_a51d873/all.log) |
