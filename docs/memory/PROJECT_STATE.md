# MGSA Pickup Soccer — Project State (`PROJECT_STATE.md`)

> **Last Updated:** `2026-12-11`
> **Application Version:** `1.6.8` (`package.json`, `src/app/Code.gs`, `docs/TDD_V1.6.8.md`)
> **Primary Branch:** `main` (`origin/main`)

---

## Stage Status Overview

| Stage | Scope | Status | Verified Commit / Evidence |
| :--- | :--- | :---: | :--- |
| **T0** | Baseline Acceptance Verification (V1.6.7) | **COMPLETE (Immutable)** | `2bb824f` — [`docs/testing/reports/T0/`](../testing/reports/T0/) |
| **T1** | Test Infrastructure, Layer Runners, Coverage & CI (V1.6.8) | **SIGNED OFF (Immutable)** | `41a7da7f964b483b222ea7da28c93038735fcc68` — CI Run [`47737725711`](https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47737725711) (`success`). Infrastructure & CI: `PASS`; Local ATs at T1: `49 FULL / 7 PARTIAL`. |
| **T2 + P0/P1** | P0 Security Remediations, P1 Audit/Freeze Hardening & Local Gap Closure (`AT-45`, `46`, `52`, `53`, `55`, `56`) | **SIGNED OFF (Immutable)** | `fbd83cac15f72126e444fda8a48369ce7f9dc8be` — CI Run [`48911871962`](https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/48911871962) (`success`); `47/47` PASS (`86.76%` backend `.gs` line coverage). |
| **T4** | Live QA Playwright E2E (`J1`–`J8`, incl. `AT-54` live concurrency) | **EXECUTED (`8/8` PASS — `56 / 56` ATs CLOSED)** | [`docs/testing/reports/T4/T4_E2E_Test_Report.md`](../testing/reports/T4/T4_E2E_Test_Report.md) (`J8` `AT-54` passed live on QA `@9` on `2026-12-11`, `Audit_Log` preserved). |
| **Bootstrap Asset** | Reusable Provider-Agnostic AI Software Project Bootstrap Process | **COMMITTED & PUSHED** | `68c530c75450c9eb9e95ad5ec15d411e954b707f` — [`docs/ai-bootstrap-process/`](../ai-bootstrap-process/README.md) & [`.agents/skills/ai-project-bootstrap/SKILL.md`](../../.agents/skills/ai-project-bootstrap/SKILL.md) |

---

## Current Verified Local Baseline (as of T1 Sign-Off `41a7da7`)
- **Runtime:** Node.js `v22.17.0` / npm `10.9.2`
- **Local Automated Tests (`npm test`):** `10` test files, `18` suites, **`44` unique tests** (`44` pass, `0` fail, `0` skip)
- **Backend `.gs` V8 Coverage (`src/**/*.gs` only):**
  - `src/app/Code.gs`: `3,175 / 3,824` lines (`83.03%`), `231 / 254` funcs (`90.94%`)
  - `src/profile-master/ProfileMaster.gs`: `208 / 232` lines (`89.66%`), `21 / 25` funcs (`84.00%`)
  - **Combined Backend `.gs`:** `3,383 / 4,056` lines (**`83.41%`**), `781 / 1,194` branches (`65.41%`), `252 / 279` funcs (`90.32%`)
  - Excluded from V8 CommonJS coverage: `src/app/Index.html` (`1,408` lines), `src/app/Admin.html` (`1,082` lines).
- **Acceptance Criteria (`AT-01`–`AT-56`):** `49` `FULL` locally, `7` `PARTIAL` locally (tracked in [`CARRY_FORWARD_GAPS.md`](CARRY_FORWARD_GAPS.md)).
