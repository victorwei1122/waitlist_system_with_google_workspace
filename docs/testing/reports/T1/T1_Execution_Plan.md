# T1 Execution Plan

- **Stage:** `T1` — Test Infrastructure
- **Authorization:** User request (`2026-12-05T20:08:04-05:00`)
- **Runner:** `node --test` (Node.js `v22.17.0`, preserved without migration)

## 1. Tasks
1. Create `tests/mocks/gasMocks.js` (Apps Script mocks: `SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`, `Session`) with documented concurrency limitations.
2. Create `tests/fixtures/syntheticFixtures.js` (deterministic synthetic players, schedule rules, `createTestEnv`, `teardownTestEnv`).
3. Create smoke tests in `tests/unit/smoke.test.js`, `tests/integration/smoke.test.js`, and `tests/acceptance/smoke.test.js` while preserving `tests/code.test.js` intact.
4. Update `package.json` with `test`, `test:legacy`, `test:unit`, `test:integration`, `test:acceptance` scripts.
5. Create `.github/workflows/test.yml` for deterministic local suite execution on Node 22.
6. Write `docs/TESTING_SETUP.md`.
7. Run `npm test`, capture raw output to `docs/testing/reports/T1/runs/2026-12-05_2010_81dd3df/t1_test_output.log`, and generate T1 deliverables.
