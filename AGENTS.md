# MGSA Pickup Soccer — Agent Instructions (`AGENTS.md`)

This repository implements the **MGSA Pickup Soccer** Google Workspace registration, waitlist, team-balancing, and admin system (**V1.6.8**).

All AI coding agents (Antigravity / Gemini, OpenAI Codex, Cursor, GitHub Copilot, Gemini CLI, etc.) working in this repository **must** follow these rules.

---

## 1. Authoritative Baseline & Memory

Before making changes, check these files for current state and requirements:
- **Specification (Immutable Baseline):** [`docs/TDD_V1.6.8.md`](docs/TDD_V1.6.8.md) (inherits `AT-01`–`AT-44` from [`docs/TDD_V1.6.7.md`](docs/TDD_V1.6.7.md) and adds `AT-45`–`AT-56`).
- **Project State & Stage History:** [`docs/memory/PROJECT_STATE.md`](docs/memory/PROJECT_STATE.md)
- **Architecture Decisions (ADRs):** [`docs/memory/ARCHITECTURE_DECISIONS.md`](docs/memory/ARCHITECTURE_DECISIONS.md)
- **UX & Product Preferences:** [`docs/memory/UX_AND_PRODUCT_PREFERENCES.md`](docs/memory/UX_AND_PRODUCT_PREFERENCES.md)
- **Lessons Learned & Gotchas:** [`docs/memory/LESSONS_AND_GOTCHAS.md`](docs/memory/LESSONS_AND_GOTCHAS.md)
- **Open Carry-Forward Gaps:** [`docs/memory/CARRY_FORWARD_GAPS.md`](docs/memory/CARRY_FORWARD_GAPS.md)
- **Testing Setup & Commands:** [`docs/TESTING_SETUP.md`](docs/TESTING_SETUP.md)
- **Environment Links & System Guide:** [`docs/LINKS_AND_SYSTEM_GUIDE.md`](docs/LINKS_AND_SYSTEM_GUIDE.md)

---

## 2. Repository Map

| Path | Purpose |
| :--- | :--- |
| `src/app/Code.gs` | Primary Google Apps Script backend (registration, FIFO waitlist, Snake Draft, Admin Console endpoints, Roster Freeze, Vacancy Claiming, `Audit_Log`). |
| `src/app/Index.html` | Player-facing mobile-first Web App (`GET /exec`). Must **never** expose Admin tabs or Admin team-editing controls (`AT-45`). |
| `src/app/Admin.html` | PIN-gated Admin Console (`GET /exec?page=admin`, `AT-45`/`AT-46`). |
| `src/profile-master/ProfileMaster.gs` | Google Form -> `Profiles` sync, permanent `Player_ID` UUID management, `Profile_Audit_Log`. |
| `tests/` | Zero-dependency Node 22 `node --test` suite (`code.test.js`, `unit/`, `integration/`, `acceptance/`) + Playwright live QA E2E (`tests/e2e/live_qa.spec.js`). |
| `tests/mocks/gasMocks.js` | In-memory Google Apps Script mocks (`SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`). |
| `tests/fixtures/syntheticFixtures.js` | Synthetic test data generators (`*@example.test`). |
| `config/env/*.json` | Environment metadata (`dev`, `qa`, `uat`, `prod`). |
| `docs/testing/reports/T*/` | Immutable stage audit reports, manifests, and raw execution logs. |

---

## 3. Non-Negotiable Guardrails

1. **PROD Isolation:** **NEVER** run automated tests, Playwright E2E scripts, or manual test mutations against `PROD`. Live E2E runs (`npm run test:e2e`) are restricted exclusively to `QA` (`config/env/qa.json`).
2. **Synthetic Data Only:** All local and QA test inputs must use synthetic data (`*@example.test`, `QA Synthetic ...`). Never commit real player emails, PII, or secrets.
3. **Immutable History:** Never alter signed-off T-stage reports or raw execution logs (`docs/testing/reports/T0/`, `docs/testing/reports/T1/`). Corrections must be appended or documented in new stage artifacts.
4. **Honest Evidence Reporting:**
   - Local mocked tests (`tests/mocks/gasMocks.js`) do **not** prove real Google Apps Script concurrency (`LockService` is a single-threaded mock) or real Sheets `Range.protect()`.
   - Backend V8 coverage (`src/**/*.gs`) excludes `Index.html` and `Admin.html` and must never be combined with mock/fixture coverage.
   - Do not mark an acceptance criterion `FULL` unless the exact assertions are verified in code/logs.
5. **Authorization Gate:** Do **not** push, merge, deploy to Google Apps Script, or modify production configuration without explicit user authorization.

---

## 4. Standard Verification Commands

```bash
npm run test:legacy       # Legacy TDD regression suite
npm run test:unit         # L1 unit tests
npm run test:integration  # L2 integration tests
npm run test:acceptance   # L3 acceptance tests
npm test                  # All local layers (must exit 0)
```

Production-only V8 coverage (`src/**/*.gs`):
```bash
node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

---

## 5. Specialized Portable Skills (`.agents/skills/`)

Load the relevant skill before performing specialized work:
- **[`mgsa-gas-developer`](.agents/skills/mgsa-gas-developer/SKILL.md):** Implementing or fixing Apps Script backend/frontend code and local `node --test` tests while preserving V1.6.8 invariants.
- **[`mgsa-qa-auditor`](.agents/skills/mgsa-qa-auditor/SKILL.md):** Running evidence-based T-stage verification audits, coverage reconciliation, AT traceability matrices, and sign-off reports.
- **[`mgsa-release-guard`](.agents/skills/mgsa-release-guard/SKILL.md):** Validating environment configs (`DEV`/`QA`/`UAT`/`PROD`), GitHub Actions CI, and safe `clasp` deployment procedures.
