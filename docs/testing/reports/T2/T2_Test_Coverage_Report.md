# T2 Test Coverage Report (V1.6.8)

- **Baseline Commit:** `d8c9239cb1f219255e44f3ad201ff5ae3d791036` (`main`, `origin/main`)
- **Application Version:** `1.6.8` (`package.json`)
- **Runtime:** Node.js `v22.17.0` / npm `10.9.2`
- **Raw Artifacts:**
  - Production-only V8 table: [`runs/2026-12-11_2005_d8c9239/coverage_src_only.log`](runs/2026-12-11_2005_d8c9239/coverage_src_only.log)
  - Exact LCOV numerators/denominators: [`runs/2026-12-11_2005_d8c9239/coverage_all.lcov`](runs/2026-12-11_2005_d8c9239/coverage_all.lcov)

---

## 1. Per-File V8 Coverage Breakdown (Strictly Scoped)

### A. Production Backend Apps Script Files (`src/**/*.gs`)
```bash
node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

| File | Lines Covered / Total | Line % | Branches Covered / Total | Branch % | Functions Covered / Total | Func % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `src/app/Code.gs` | `3,377 / 3,899` | **`86.61%`** | `827 / 1,208` | `68.46%` | `240 / 271` | **`88.56%`** |
| `src/profile-master/ProfileMaster.gs` | `213 / 239` | **`89.12%`** | `42 / 81` | `51.85%` | `21 / 25` | **`84.00%`** |
| **Combined Production Backend `.gs` (Weighted)** | **`3,590 / 4,138`** | **`86.76%`** | **`869 / 1,289`** | **`67.42%`** | **`261 / 296`** | **`88.18%`** |

> **Branch-Count Reconciliation Note (`67.10%` vs. `67.42%`):** Line (`3,590 / 4,138` = `86.76%`) and function (`261 / 296` = `88.18%`) counts match identically between `coverage_src_only.log` and `coverage_all.lcov`. Combined branch coverage differs by ~4 branches (`0.32pp`): `coverage_src_only.log` reports **`67.10%`** (`Code.gs` `68.12%`, `ProfileMaster.gs` `51.85%`), while `coverage_all.lcov` (the source for the weighted numerator/denominator table above) calculates **`67.42%`** (`869 / 1,289`; `Code.gs` `827 / 1,208` = `68.46%`, `ProfileMaster.gs` `42 / 81` = `51.85%`). This minor branch-count variance across separate Node 22 V8 executions is consistent with V8 lazy-JIT compilation tiering (`docs/memory/LESSONS_AND_GOTCHAS.md`).

### B. Excluded Production Source Files (Explicit Disclosure)
- **`src/app/Index.html`** (`1,408` lines) and **`src/app/Admin.html`** (`1,082` lines): HTML/CSS/inline client JS templates served by Google Apps Script `HtmlService`; not instrumented by Node.js V8 CommonJS coverage. **`86.76%` is Backend Apps Script (`.gs`) Line Coverage only—NOT overall application coverage.**
- **`src/app/appsscript.json`** and **`src/profile-master/appsscript.json`**: Non-executable JSON manifests.

### C. Non-Production Test Infrastructure Files (Reported Separately — Never Combined with Production Coverage)
*Source:* [`coverage_all.lcov`](runs/2026-12-11_2005_d8c9239/coverage_all.lcov) generated via:
```bash
node --test --experimental-test-coverage --test-reporter=lcov \
  --test-reporter-destination=docs/testing/reports/T2/runs/2026-12-11_2005_d8c9239/coverage_all.lcov \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

| File | Role | Lines Covered / Total | Line % | Branches Covered / Total | Branch % | Functions Covered / Total | Func % |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `tests/mocks/gasMocks.js` | Mock Services | `304 / 319` | `95.30%` | `101 / 107` | `94.39%` | `72 / 80` | `90.00%` |
| `tests/fixtures/syntheticFixtures.js` | Synthetic Fixtures | `79 / 79` | `100.00%` | `8 / 8` | `100.00%` | `3 / 3` | `100.00%` |

---

## 2. Coverage Progression: T1 (`41a7da7`) → T2 (`d8c9239`)

| Metric | T1 (`41a7da7`, `44` tests) | T2 (`d8c9239`, `47` tests) | Delta |
| :--- | :---: | :---: | :---: |
| `src/app/Code.gs` Lines | `3,175 / 3,824` (`83.03%`) | `3,377 / 3,899` (`86.61%`) | `+202` covered / `+75` total (**`+3.58pp`**) |
| `src/profile-master/ProfileMaster.gs` Lines | `208 / 232` (`89.66%`) | `213 / 239` (`89.12%`) | `+5` covered / `+7` total (`-0.54pp`) |
| **Combined Backend `.gs` Lines** | **`3,383 / 4,056` (`83.41%`)** | **`3,590 / 4,138` (`86.76%`)** | **`+207` covered / `+82` total (`+3.35pp`)** |
| **Combined Backend `.gs` Branches** | `781 / 1,194` (`65.41%`) | `869 / 1,289` (`67.42%`) | `+88` covered / `+95` total (**`+2.01pp`**) |

---

## 3. Layer-by-Layer Test Execution Summary (`2026-12-11`)

| Command | Exit Code | Test Files | Suites | Unique Tests | Passed | Failed | Skipped | Raw Log |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `npm run test:legacy` | `0` | `1` | `4` | `8` | `8` | `0` | `0` | [`legacy.log`](runs/2026-12-11_2005_d8c9239/legacy.log) |
| `npm run test:unit` | `0` | `3` | `4` | `13` | `13` | `0` | `0` | [`unit.log`](runs/2026-12-11_2005_d8c9239/unit.log) |
| `npm run test:integration` | `0` | `3` | `4` | `13` | `13` | `0` | `0` | [`integration.log`](runs/2026-12-11_2005_d8c9239/integration.log) |
| `npm run test:acceptance` | `0` | `3` | `6` | `13` | `13` | `0` | `0` | [`acceptance.log`](runs/2026-12-11_2005_d8c9239/acceptance.log) |
| **Layer Sum (Verification)** | — | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | *Exact match with `npm test`* |
| **`npm test` (Unified)** | **`0`** | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | [`all.log`](runs/2026-12-11_2005_d8c9239/all.log) |
| **Reverse-Order Execution** | **`0`** | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | [`reverse_order.log`](runs/2026-12-11_2005_d8c9239/reverse_order.log) |
