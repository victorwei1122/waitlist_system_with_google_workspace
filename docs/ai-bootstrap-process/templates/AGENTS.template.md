# <PROJECT_NAME> — Agent Instructions (`AGENTS.md`)

> Single source of truth for all AI coding agents (Antigravity / Gemini, OpenAI Codex, Cursor, GitHub Copilot, Gemini CLI, etc.).

## 1. Authoritative Documents & Memory
Read these before making changes:
- **Specification (Immutable Baseline):** `<path/to/TDD.md>`
- **Project State:** `docs/memory/PROJECT_STATE.md`
- **Architecture Decisions:** `docs/memory/ARCHITECTURE_DECISIONS.md`
- **Carry-Forward Gaps:** `docs/memory/CARRY_FORWARD_GAPS.md`
- **Lessons & Gotchas:** `docs/memory/LESSONS_AND_GOTCHAS.md`
- **UX & Product Preferences:** `docs/memory/UX_AND_PRODUCT_PREFERENCES.md` *(if applicable)*
- **Testing Setup:** `docs/TESTING_SETUP.md`

---

## 2. Repository Map

| Path | Responsibility |
| :--- | :--- |
| `src/` | Production application source code |
| `tests/` | Automated tests (`unit/`, `integration/`, `acceptance/`, `e2e/`) |
| `config/` | Environment configuration templates / metadata (`dev`, `qa`, `uat`, `prod`) |
| `docs/` | Authoritative specs, memory (`docs/memory/`), and immutable test reports |
| `.agents/skills/` | Portable on-demand Agent Skills (`SKILL.md`) |

---

## 3. Non-Negotiable Guardrails
1. **Fail-Closed Environments:** Never default unconfigured or local runs to `PROD`. Never run automated tests against `PROD`.
2. **No Hardcoded Secrets:** Never commit credentials, API keys, PII, or hardcoded default admin PINs/passwords.
3. **Immutable History:** Never alter signed-off stage reports or raw execution logs.
4. **Honest Evidence Reporting:**
   - Never claim a test passed without running it.
   - Distinguish local mocked tests from live integration/E2E verification.
   - Keep production coverage strictly separate from mocks, fixtures, and uninstrumented UI/config files.
   - Mark an acceptance criterion `FULL` only when exact assertions are verified in code/logs.
5. **Authorization Gate:** Never push, merge, deploy, or modify production settings without explicit human authorization.

---

## 4. Standard Verification Commands

```bash
<install command>
<unit test command>
<integration test command>
<acceptance test command>
<unified local test command>
<production-only coverage command>
```

---

## 5. Portable Skills (`.agents/skills/`)
Load the relevant Skill before specialized work:
- `<skill-1>`: `<path>` — `<when to use>`
- `<skill-2>`: `<path>` — `<when to use>`
