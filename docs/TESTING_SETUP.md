# Testing Setup & Developer Guide

## 1. Prerequisites
- **Node.js:** `v22.x` LTS (verified on `v22.17.0`)
- **Dependencies:** Zero external npm dependencies required for L1–L3 local tests (`node --test` built-in runner).

## 2. Test Directory Structure
- `tests/code.test.js` — Baseline TDD V1.6.7 acceptance suite (preserved).
- `tests/unit/` — L1 unit tests (pure functions, helpers, rules).
- `tests/integration/` — L2 backend integration tests (service mock contracts).
- `tests/acceptance/` — L3 TDD acceptance tests (`AT-01`–`AT-44`).
- `tests/mocks/gasMocks.js` — Reusable in-memory mocks for `SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`, `Session`, and `Utilities`.
- `tests/fixtures/syntheticFixtures.js` — Deterministic synthetic player profiles and `createTestEnv` / `teardown` helpers.

## 3. Commands
```bash
npm test               # Run all local L1–L3 suites (legacy + unit + integration + acceptance)
npm run test:legacy    # Run baseline tests/code.test.js only
npm run test:unit      # Run L1 unit tests
npm run test:integration # Run L2 backend integration tests
npm run test:acceptance  # Run L3 acceptance tests
```

## 4. Data Policy & Mock Limitations
- **Synthetic Data Only:** All local tests use synthetic `@example.test` emails and fake IDs. Never use real player data or production IDs.
- **Mock Limitations:**
  - `LockService` in `gasMocks.js` is a single-threaded boolean stub and **does not** prove real Google `ScriptLock` concurrency.
  - `Range.protect()` is a stub and **does not** prove real Google Sheets Range Protection.
  - Real Google Apps Script, Form triggers, and browser E2E checks belong to **L4** against the isolated **QA** environment (`config/env/qa.json`).

## 5. CI (GitHub Actions)
- `.github/workflows/test.yml` runs `npm test` on every push and pull request to `main` using Node.js `22`.
