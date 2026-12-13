# T3 Test Coverage Report (Reconciled — V1.6.8)

- **Baseline Commit:** `18967d8cacb2687c04f99e46000391ec9c067fe7` (`main`, `origin/main`)
- **Application Version:** `1.6.8` (`package.json`)
- **Runtime:** Node.js `v22.17.0` / npm `10.9.2`
- **Raw Artifacts:**
  - Production-only V8 table: [`runs/2026-12-12_2235_18967d8/coverage_src_only.log`](runs/2026-12-12_2235_18967d8/coverage_src_only.log)
  - Exact LCOV numerators/denominators: [`runs/2026-12-12_2235_18967d8/coverage_all.lcov`](runs/2026-12-12_2235_18967d8/coverage_all.lcov)

---

## 1. Per-File V8 Coverage Breakdown (Strictly Scoped)

### A. Production Backend Apps Script Files (`src/**/*.gs`)
```bash
node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

| File | Lines Covered / Total | Line % | Branches Covered / Total (`LCOV`) | Branch % (`LCOV` / `src-only log`) | Functions Covered / Total | Func % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `src/app/Code.gs` | `3,377 / 3,899` | **`86.61%`** | `827 / 1,214` | `68.12%` / `68.46%` | `240 / 271` | **`88.56%`** |
| `src/profile-master/ProfileMaster.gs` | `213 / 239` | **`89.12%`** | `42 / 81` | `51.85%` / `51.85%` | `21 / 25` | **`84.00%`** |
| **Combined Production Backend `.gs` (Weighted)** | **`3,590 / 4,138`** | **`86.76%`** | **`869 / 1,295`** | **`67.10%` / `67.42%`** | **`261 / 296`** | **`88.18%`** |

> **Branch-Count Reconciliation Note (`67.10%` vs. `67.42%`):** Line (`3,590 / 4,138` = `86.76%`) and function (`261 / 296` = `88.18%`) counts match identically across both runs. Combined branch coverage differs by `6` instrumented branches (`0.32pp`): `coverage_all.lcov` records `869 / 1,295` (`67.10%`, `Code.gs` `827 / 1,214` = `68.12%`), while `coverage_src_only.log` reports `67.42%` (`Code.gs` `68.46%`). This minor branch-count variance across separate Node 22 V8 executions is consistent with V8 lazy-JIT compilation tiering (`docs/memory/LESSONS_AND_GOTCHAS.md`).

### B. Excluded Production Source Files (Explicit Disclosure)
- **`src/app/Index.html`** (`1,408` lines) and **`src/app/Admin.html`** (`1,082` lines): HTML/CSS/inline client JS templates served by Google Apps Script `HtmlService`; not instrumented by Node.js V8 CommonJS coverage. **`86.76%` is Backend Apps Script (`.gs`) Line Coverage only—NOT overall application coverage.**
- **`src/app/appsscript.json`** and **`src/profile-master/appsscript.json`**: Non-executable JSON manifests.

### C. Non-Production Test Infrastructure Files (Reported Separately — Never Combined with Production Coverage)
*Source:* [`coverage_all.lcov`](runs/2026-12-12_2235_18967d8/coverage_all.lcov) generated via:
```bash
node --test --experimental-test-coverage --test-reporter=lcov \
  --test-reporter-destination=docs/testing/reports/T3/runs/2026-12-12_2235_18967d8/coverage_all.lcov \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

| File | Role | Lines Covered / Total | Line % | Branches Covered / Total | Branch % | Functions Covered / Total | Func % |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `tests/mocks/gasMocks.js` | Mock Services | `304 / 319` | `95.30%` | `101 / 107` | `94.39%` | `72 / 80` | `90.00%` |
| `tests/fixtures/syntheticFixtures.js` | Synthetic Fixtures | `79 / 79` | `100.00%` | `8 / 8` | `100.00%` | `3 / 3` | `100.00%` |

---

## 2. Historical Dec 5 V1.6.7 T3 Coverage Reconciliation Note
> The superseded Dec 5 V1.6.7 T3 report (`81dd3df`, `31` tests, preserved untouched under `runs/2026-12-05_2045_81dd3df/`) cited `93.47%` as `all files` line coverage because that earlier run did not pass `--test-coverage-exclude="tests/**"` and therefore included `tests/**` files. Strictly scoped production `.gs` coverage at that commit was `89.93%` (`1,858 / 2,066` lines). At V1.6.8 (`18967d8`, `47` tests), strictly scoped production `.gs` coverage is **`86.76%`** (`3,590 / 4,138` lines — `+1,732` more covered production lines).

---

## 3. Layer-by-Layer Test Execution Summary (`2026-12-12`)

| Command | Exit Code | Test Files | Suites | Unique Tests | Passed | Failed | Skipped | Raw Log |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `npm run test:legacy` | `0` | `1` | `4` | `8` | `8` | `0` | `0` | [`legacy.log`](runs/2026-12-12_2235_18967d8/legacy.log) |
| `npm run test:unit` | `0` | `3` | `4` | `13` | `13` | `0` | `0` | [`unit.log`](runs/2026-12-12_2235_18967d8/unit.log) |
| `npm run test:integration` | `0` | `3` | `4` | `13` | `13` | `0` | `0` | [`integration.log`](runs/2026-12-12_2235_18967d8/integration.log) |
| `npm run test:acceptance` | `0` | `3` | `6` | `13` | `13` | `0` | `0` | [`acceptance.log`](runs/2026-12-12_2235_18967d8/acceptance.log) |
| **Layer Sum (Verification)** | — | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | *Exact match with `npm test`* |
| **`npm test` (Unified)** | **`0`** | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | [`all.log`](runs/2026-12-12_2235_18967d8/all.log) |
| **Reverse-Order Execution** | **`0`** | **`10`** | **`18`** | **`47`** | **`47`** | **`0`** | **`0`** | [`reverse_order.log`](runs/2026-12-12_2235_18967d8/reverse_order.log) |
