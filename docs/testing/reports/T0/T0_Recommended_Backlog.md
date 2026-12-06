# T0 Recommended Backlog (T1–T4)

| Stage | Task | Priority | Dependencies | Proposed Exit Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | Create modular test directory structure (`tests/unit/`, `tests/integration/`, `tests/acceptance/`, `tests/mocks/`, `tests/fixtures/`) while preserving `tests/code.test.js`. | P0 | T0 accepted | `npm test` runs existing + smoke tests cleanly. |
| **T1** | Extract reusable Apps Script mocks (`SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`, `ScriptApp`) and synthetic fixtures. | P0 | T0 accepted | Mocks documented with explicit concurrency limitations. |
| **T1** | Add GitHub Actions CI workflow (`.github/workflows/test.yml`) running `npm test` on PRs to `main`. | P1 | T0 accepted | CI workflow passes on Node 22. |
| **T2** | Add L1/L2 tests for `ProfileMaster.gs` (`AT-08`, `AT-09`) and missing `Code.gs` unit/integration cases (`AT-02`, `AT-17`, `AT-28`, `AT-29`, `AT-43`, `AT-35` zero-write check). | P0 | T1 | All new L1/L2 tests pass deterministically. |
| **T3** | Add L3 acceptance tests for remaining `AT-*` gaps (`AT-04`, `AT-10`, `AT-11`, `AT-13`, `AT-20`, `AT-21`, `AT-24`, `AT-25`, `AT-30`, `AT-39`, `AT-41`, `AT-42`). | P0 | T2 | 100% of mockable `AT-01..AT-44` covered and passing. |
| **T4** | Implement Playwright E2E suite against isolated **QA** Web App (`AT-12`, `AT-33`, `AT-36`, `AT-44`, `#envBadge` verification, synthetic data cleanup). | P1 | T3 + QA env verified | Deterministic Playwright suite passes against `QA` without touching `PROD`. |
