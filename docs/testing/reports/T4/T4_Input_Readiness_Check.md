# T4 Input Readiness Check

- **Authorized Stage:** `T4` — Google `QA` End-to-End & CI Expansion
- **Authorization Reference:** User request on `2026-12-06T15:17:42-05:00` ("can we also implement t4 tests too")
- **Target Non-Prod Environment:** `QA` (`config/env/qa.json`) — **NEVER `PROD`**

---

## 1. Input Inventory

| Input | Criticality | Source / Identity | Readiness |
| :--- | :--- | :--- | :--- |
| **Owner T4 Authorization** | CRITICAL | User prompt (`2026-12-06T15:17:42-05:00`) | `SUFFICIENT` |
| **QA Isolation Proof (`qa.json` vs `prod.json`)** | CRITICAL | `config/env/qa.json` vs `config/env/prod.json` (all 7 IDs/URLs 100% distinct) | `SUFFICIENT` |
| **QA Web App URL** | CRITICAL | `https://script.google.com/macros/s/AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec` | `SUFFICIENT` |
| **Playwright Tooling** | CRITICAL for live browser run | Not yet installed in `package.json`; checking local install / Chrome channel | `SUFFICIENT_WITH_LIMITATIONS` (needs `@playwright/test` install & network for live Google run) |

## 2. Readiness Decision
- **Decision:** `PROCEED` (implement Playwright E2E suite, `playwright.config.js`, isolation guards, and `package.json` `test:e2e` script; attempt live `QA` execution if network/browser available, otherwise mark live run `BLOCKED` pending `npm install` / `deploy:qa` / network).
