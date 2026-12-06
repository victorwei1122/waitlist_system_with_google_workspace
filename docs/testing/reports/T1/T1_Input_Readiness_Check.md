# T1 Input Readiness Check

- **Authorized Stage:** `T1` — Test Infrastructure
- **Authorization Reference:** User request on `2026-12-05T20:08:04-05:00` ("with t0 created and now lets try t1 for now")
- **Scope:** Create modular `tests/` structure (`unit`, `integration`, `acceptance`, `mocks`, `fixtures`), reusable Apps Script mocks & synthetic fixtures, `package.json` test scripts, `.github/workflows/test.yml`, and `docs/TESTING_SETUP.md`.
- **Prohibited Actions:** No broad application refactoring, no runner migration away from `node --test`, no DEV/QA credentials or Playwright E2E workflows, no implementation of full T2/T3 test backlogs.

---

## 1. Input Inventory

| Input | Criticality | Expected Version / Identity | Actual Path / Source | Access & Readability | Freshness / Identifier | Readiness |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **T0 Audit Deliverables & Owner Authorization** | CRITICAL | Accepted T0 + T1 auth | `docs/testing/reports/T0/` + user prompt | Readable (local) | `2026-12-05` | `SUFFICIENT` |
| **Repository & Working Branch** | CRITICAL | `main` with write access | `waitlist_system_with_google_workspace` | Read/write (local) | `main` @ `81dd3df` (+ reorganized `src/`, `config/`, `docs/`) | `SUFFICIENT` |
| **Existing Runner & `package.json`** | CRITICAL | `node --test` | `package.json`, `tests/code.test.js` | Readable (local) | `node v22.17.0`, `npm 10.9.2` | `SUFFICIENT` |
| **Approved Infrastructure Scope** | CRITICAL | L1–L3 local structure + CI | `docs/testing/reports/T0/T0_Recommended_Backlog.md` | Readable (local) | T0 output | `SUFFICIENT` |
| **Node.js Runtime** | CRITICAL | Node 22 LTS | `/usr/local/bin/node` | Executable | `v22.17.0` | `SUFFICIENT` |
| **GitHub Actions Permissions** | OPTIONAL (local creation) | `.github/workflows/test.yml` | Local repo write access | Local file creation ready; remote CI run occurs on push | N/A | `SUFFICIENT_WITH_LIMITATIONS` |

---

## 2. Overall Readiness Classification

- **Classification:** `SUFFICIENT`
- **Decision:** `PROCEED`
- **Limitation Noted:** `.github/workflows/test.yml` can be authored and syntax-checked locally in T1, while remote GitHub Actions execution can only be observed after the user pushes to GitHub.
