# Testing Setup & Developer Guide (V1.6.8)

## 1. Prerequisites & Runtime
- **Application Version:** `1.6.8` (`package.json`, `docs/TDD_V1.6.8.md`)
- **Node.js:** `v22.x` LTS (verified on `v22.17.0` / npm `10.9.2`)
- **Local L1–L3 Dependencies:** Zero external runtime npm dependencies required (`node --test` built-in runner).
- **Live L4 E2E Dependency:** `@playwright/test` (`devDependencies` in `package.json`, configured in `playwright.config.js` with `channel: 'chrome'`).

## 2. Test Directory Structure
- `tests/code.test.js` — Legacy baseline acceptance suite (`4` suites, `8` tests; preserved from V1.6.7 and updated for V1.6.8 `Roster_Freeze_Hours` while preserving `AT-37`/`AT-38`).
- `tests/unit/` — **L1 Unit** (`3` files: `helpers_and_rules.test.js`, `late_cancellation.test.js`, `smoke.test.js`; `4` suites, `14` tests).
- `tests/integration/` — **L2 Integration** (`3` files: `admin_console.test.js`, `profile_master_and_backend.test.js`, `smoke.test.js`; `4` suites, `13` tests).
- `tests/acceptance/` — **L3 Acceptance** (`3` files: `at_gap_coverage.test.js`, `ui_and_protection.test.js`, `smoke.test.js`; `6` suites, `13` tests).
- `tests/e2e/qa_e2e.spec.js` — **L4 Live Google QA E2E** (`8` Playwright journeys `J1`–`J8` against the isolated **QA** Web App, Sheets API, and published QA Google Form).
- `tests/mocks/gasMocks.js` — Reusable in-memory mocks for `SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`, `Session`, and `Utilities`.
- `tests/fixtures/syntheticFixtures.js` — Deterministic synthetic player profiles (`@example.test`) and `createTestEnv` / `teardown` helpers.

## 3. Commands
```bash
# Static syntax lint + Local L1–L3 deterministic mocked suites (48 unique tests across 18 suites, 10 files)
npm run lint               # Static JS/GAS syntax check on src/app/Code.gs and src/profile-master/ProfileMaster.gs
npm test                   # Unified runner: legacy + unit + integration + acceptance
npm run test:legacy        # Legacy baseline (tests/code.test.js — 8 tests)
npm run test:unit          # L1 unit tests (tests/unit/*.test.js — 14 tests)
npm run test:integration   # L2 integration tests (tests/integration/*.test.js — 13 tests)
npm run test:acceptance    # L3 acceptance tests (tests/acceptance/*.test.js — 13 tests)
npm run test:coverage      # Production-only V8 coverage (src/**/*.gs; Index.html & Admin.html excluded)

# Live Google QA E2E (L4 — Playwright against isolated QA environment only; requires E2E_ADMIN_PIN)
E2E_ADMIN_PIN=<qa-pin> npm run test:e2e                     # Read-only QA journeys (J1–J3, J5)
E2E_ADMIN_PIN=<qa-pin> E2E_RUN_MUTATIONS=1 npm run test:e2e # Full QA journeys including J8 vacancy race (J1–J8)
```

## 4. Local Mocked Tests vs. Live Google QA E2E Tests
- **Local Mocked Tests (`npm test`):** Fast (`< 500 ms`), deterministic, offline verification of business logic, state transitions, and contracts using `tests/mocks/gasMocks.js`.
  - **Known Mock Limitations:** `LockService` in `gasMocks.js` is a single-threaded boolean stub (not proof of real cloud concurrency); `Range.protect()` is a stub (not proof of live Google Sheets ACLs); `Index.html` / `Admin.html` are not instrumented by V8 CommonJS coverage.
- **Live Google QA E2E (`npm run test:e2e`):** Executes real headless Chrome (`Playwright`) against the deployed **QA** Google Apps Script `HtmlService` Web App, live `ScriptLock`, live Google Sheets Range Protection (`gsheets readonly info`), and live anonymous QA Google Form submissions.

## 5. Synthetic Data & Environment Safety Restrictions
- **Synthetic Data Only:** All local and E2E tests must use synthetic `@example.test` emails and synthetic `SYNTH-*` IDs. Never use real participant emails or personal data.
- **Hard PROD Safety Guard:** `tests/e2e/qa_e2e.spec.js` aborts immediately if `TARGET_URL` matches `config/env/prod.json` (`webAppUrl` or `scriptId`). **Never** execute automated tests against `PROD`.
- **Note on Config Auto-Detection Test:** `tests/integration/admin_console.test.js` passes the isolated **QA** spreadsheet ID to an in-memory `MockSpreadsheet` (zero network I/O, zero PROD IDs) solely to verify `detectBoundEnv_()` against `config/env/qa.json`.

## 6. Continuous Integration (GitHub Actions)
- `.github/workflows/test.yml` (`Automated Tests`) runs `npm test` on every `push` and `pull_request` to `main` on `ubuntu-latest` with Node.js `22`.
- `.github/workflows/deploy.yml` (`Deploy Apps Script`) enforces a branch guard blocking any non-`main` branch from deploying to `prod`.
