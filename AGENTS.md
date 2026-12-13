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
| `tests/` | Zero-dependency Node 22 `node --test` suite (`code.test.js`, `unit/`, `integration/`, `acceptance/`) + Playwright live QA E2E (`tests/e2e/qa_e2e.spec.js`). |
| `tests/mocks/gasMocks.js` | In-memory Google Apps Script mocks (`SpreadsheetApp`, `LockService`, `PropertiesService`, `CacheService`). |
| `tests/fixtures/syntheticFixtures.js` | Synthetic test data generators (`*@example.test`). |
| `config/env/*.json` | Environment metadata (`dev`, `qa`, `uat`, `prod`). |
| `docs/testing/reports/T*/` | Immutable stage audit reports, manifests, and raw execution logs. |

---

## 3. Non-Negotiable Guardrails

1. **PROD Isolation & Fail-Closed Config:** **NEVER** run automated tests, Playwright E2E scripts, or manual test mutations against `PROD`. Live E2E runs (`npm run test:e2e`) are restricted exclusively to `QA` (`config/env/qa.json`). Unconfigured environments must fail closed (`ENV_NOT_CONFIGURED`, zero implicit `PROD` fallback), and `PROD` deployments must originate strictly from `main`.
2. **Explicit Admin Auth & Core V1.6.8 Invariants:**
   - All `10` PIN-gated admin endpoints require explicit `ADMIN_PIN` initialization in `ScriptProperties` (no hardcoded default PIN; returns `ADMIN_PIN_NOT_INITIALIZED` when unset, `UNAUTHORIZED` on wrong PIN, `AT-46`).
   - All sheet mutations acquire `ScriptLock`, call `SpreadsheetApp.flush()` **before** `releaseLock()` (`AT-52`), enforce Roster Freeze (`ROSTER_FROZEN`, `AT-53`), never overwrite `Manual_Teams` (`AT-33`/`AT-47`), and surface `Audit_Log` / `Profile_Audit_Log` write failures without silent catches (`AT-56`).
3. **Synthetic Data Only:** All local and QA test inputs must use synthetic data (`*@example.test`, `QA Synthetic ...`). Never commit real player emails, PII, or secrets.
4. **Immutable History:** Never alter signed-off T-stage reports or raw execution logs (`docs/testing/reports/T0/`, `T1/`, `T2/`, `T3/`, `T4/`). Corrections must be appended or documented in new stage artifacts.
5. **Honest Evidence Reporting:**
   - Local mocked tests (`tests/mocks/gasMocks.js`) do **not** prove real Google Apps Script concurrency (`LockService` is a single-threaded mock) or real Sheets `Range.protect()`.
   - Backend V8 coverage (`src/**/*.gs`) excludes `Index.html` and `Admin.html` and must never be combined with mock/fixture coverage.
   - Do not mark an acceptance criterion `FULL` unless the exact assertions are verified in code/logs.
6. **Authorization Gate:** Do **not** push, merge, deploy to Google Apps Script, or modify production configuration without explicit user authorization.

---

## 4. Standard Verification Commands

```bash
npm run lint              # Static syntax check (src/**/*.gs)
npm run test:legacy       # Legacy TDD regression suite
npm run test:unit         # L1 unit tests
npm run test:integration  # L2 integration tests
npm run test:acceptance   # L3 acceptance tests
npm test                  # All local layers (must exit 0)
npm run test:coverage     # Production-only V8 coverage (src/**/*.gs)
```

Production-only V8 coverage (`src/**/*.gs`):
```bash
node --test --experimental-test-coverage --test-coverage-exclude="tests/**" \
  tests/code.test.js tests/unit/*.test.js tests/integration/*.test.js tests/acceptance/*.test.js
```

---

## 5. Universal Portable Agent Skills (`.agents/skills/`)

All 5 skills under `.agents/skills/` are **100% domain-, tech-stack-, and provider-agnostic**. They automatically adapt to this repository by reading `AGENTS.md`, `docs/TDD_V1.6.8.md`, and `docs/memory/`, and can be copied directly into any new project:

- **[`ai-business-consultant`](.agents/skills/ai-business-consultant/SKILL.md):** Pre-TDD Business Consultant, FinOps/TCO Analyst, and Principal Solution Architect (`Gates G-2 & G-1`: elicits business goals, FRs, NFRs, and budget/ROI constraints from a raw use case, objectively compares competing tech stacks & service providers across 3 cost tiers, and co-authors an authoritative `TDD`).
- **[`ai-project-bootstrap`](.agents/skills/ai-project-bootstrap/SKILL.md):** End-to-end Bootstrap Orchestrator (`Gates G0–G6`: turns an approved `TDD` into a stack-appropriate repository, fail-closed dev environment, `AGENTS.md`, `docs/memory/`, 5-layer test strategy, and verified Fresh AI Handover; see [`docs/ai-bootstrap-process/`](docs/ai-bootstrap-process/README.md)).
- **[`ai-software-developer`](.agents/skills/ai-software-developer/SKILL.md):** Adaptive Polyglot Full-Stack Engineer (`Gate G5 Dev`: auto-detects the project's stack & memory invariants, implements bounded Task Contracts with fail-closed security, concurrency safety, FinOps efficiency, non-silent auditability, and layered synthetic tests).
- **[`ai-qa-auditor`](.agents/skills/ai-qa-auditor/SKILL.md):** Adaptive Independent QA, Coverage, Security & FinOps Auditor (`Gate G5 QA`: verifies test layers, strictly scoped production coverage, code-level `AT-01..AT-N` traceability, P0/P1 guardrails, remote CI, and stage sign-off reports).
- **[`ai-release-guard`](.agents/skills/ai-release-guard/SKILL.md):** Adaptive Multi-Environment Release, CI/CD & Cloud FinOps Guard (`Gate G6`: enforces `DEV`/`QA`/`UAT`/`PROD` isolation, pre-commit/deploy hygiene, migration & billing-cap safety, and human authorization gates).
