# T4 Execution Plan

- **Stage:** `T4` — Google `QA` End-to-End & CI Expansion
- **Authorization:** User request (`2026-12-06T15:17:42-05:00`)
- **Target Environment:** `QA` (`config/env/qa.json`) — strictly isolated from `PROD`

## 1. Tasks
1. Verify `QA` vs. `PROD` isolation (`T4_DEV_Readiness_and_Isolation_Report.md`).
2. Install `@playwright/test` (`channel: 'chrome'`) and configure `playwright.config.js`.
3. Implement `tests/e2e/qa_e2e.spec.js` with hardcoded `PROD` abort guard and Google Apps Script `iframe` (`#sandboxFrame` -> `#userHtmlFrame`) support for `J1`–`J4`.
4. Add `"test:e2e": "playwright test"` to `package.json`.
5. Verify `npm test` (`40/40`) and `npx playwright test --list` (`4` E2E journeys), and document live execution prerequisites (`deploy:qa` + `npm run test:e2e`).
