# Project Memory Pack — Starter Templates (`docs/memory/`)

Split these sections into individual files under `docs/memory/` during Gate `G3` (`P05`). Update them on meaningful project events (`P11`), never letting Memory contradict the authoritative TDD or source code.

---

## Template 1: `docs/memory/PROJECT_STATE.md`
```markdown
# <PROJECT_NAME> — Project State

- **Last Updated:** `<YYYY-MM-DD>`
- **Application Version:** `<semver>`
- **Primary Branch / Verified HEAD:** `<branch>` / `<commit-sha>`

## Stage Status Overview
| Stage | Scope | AI Status | Human Approval | Evidence / Commit |
| :--- | :--- | :---: | :---: | :--- |
| G0 / T0 | Discovery & Baseline | `<status>` | `<Pending / Approved>` | `<link or SHA>` |
| G1 / T1 | Init, Test Infra & CI | `<status>` | `<Pending / Approved>` | `<link or SHA>` |

## Verified Local Baseline
- **Runtime:** `<language/runtime version>`
- **Local Tests:** `<files, suites, unique tests, pass/fail/skip>`
- **Production-Only Coverage:** `<lines %, branches %, funcs %>` *(explicitly list excluded files)*
- **Acceptance Criteria:** `<X FULL / Y PARTIAL / Z NOT COVERED>` out of `<N total>`
```

---

## Template 2: `docs/memory/ARCHITECTURE_DECISIONS.md`
```markdown
# <PROJECT_NAME> — Architecture Decisions (ADRs)

| ID | Decision | Rationale | Trade-offs / Constraints | Source / Commit |
| :--- | :--- | :--- | :--- | :--- |
| ADR-01 | `<decision>` | `<why>` | `<constraints>` | `<TDD section / SHA>` |
```

---

## Template 3: `docs/memory/CARRY_FORWARD_GAPS.md`
```markdown
# <PROJECT_NAME> — Carry-Forward Gaps

> Do not mark any item `FULL` without verified assertions or live execution evidence.

| ID / AT | Target Stage | Current Status | Exact Gap to Close | Owner |
| :---: | :---: | :---: | :--- | :--- |
| `<AT-xx>` | `<Stage>` | `PARTIAL` / `NOT VERIFIED` | `<exact missing check or remediation>` | `<role>` |
```

---

## Template 4: `docs/memory/LESSONS_AND_GOTCHAS.md`
```markdown
# <PROJECT_NAME> — Lessons Learned & Gotchas

Record only **observed, reproducible** technical, testing, or operational gotchas (never invented history).

## Backend / Runtime Gotchas
- `<observed issue + exact prevention rule>`

## Testing, Coverage & CI Gotchas
- `<observed tool/mock/coverage nuance + exact command>`

## Deployment & Operations Gotchas
- `<environment isolation, OAuth, secrets, or platform-setting lesson>`
```

---

## Template 5: `docs/memory/UX_AND_PRODUCT_PREFERENCES.md` *(Optional — for user-facing apps)*
```markdown
# <PROJECT_NAME> — UX & Product Preferences

- **Target Devices / Browsers:** `<e.g., mobile Safari & Chrome, desktop>`
- **Visual Direction:** `<confirmed design preferences>`
- **Explicit Must-Haves / Do-Not-Show Rules:** `<confirmed organizer/user rules>`
- **Performance & Functional Preservation:** `<latency goals; zero regression constraint>`
```
