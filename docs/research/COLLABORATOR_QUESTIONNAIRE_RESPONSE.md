# Collaborator Confirmation Questionnaire & Evidence Pack

> **Reference Repository:** `victorwei1122/waitlist_system_with_google_workspace`
> **Prepared:** `2026-12-11`
> **Evidence Discipline:** Every answer strictly separates **Observed** (directly supported by Git commits, diffs, logs, or conversation records), **First-hand recollection** (human/session memory), and **Unknown** (not verified from available records — marked `"Not sure / Owner to confirm"` rather than guessed). Zero passwords, tokens, or secrets are included.

---

## PART II — Collaborator Confirmation Answers (`A1` – `H5`)

### A. Overall Development History

- **A1 (How the project started and major steps to current state):**
  - **Response:** Started on `2026-11-30` (`8cc2474`) as a pickup soccer scheduling prototype using Google Sheets/Apps Script, consolidated from 3 sheets into 1 with a simple web app (`38a9a08`), refined against TDD V1.6.7 (`183f1bf` – `81dd3df`), expanded into a 4-environment SDLC (`DEV`/`QA`/`UAT`/`PROD`) with layered automated tests (`426782e`), cross-audited with an external GPT reviewer across T0 (`2bb824f`), evolved to V1.6.8 with split `Index.html`/`Admin.html`, Roster Freeze, Vacancy Claiming, `Audit_Log`, and pro-sports mobile UI (`c146d95` – `a51d873`), passed T4 live QA E2E (`7/7` journeys) and T1 audit sign-off (`41a7da7`), added portable `AGENTS.md`/Skills/Memory (`9277eae`), and extracted a reusable project-agnostic AI Bootstrap Process (`68c530c`).
  - **Evidence:** Full 18-commit Git log (see Part III below). **Classification:** `Observed`. **Confidence:** High.

- **A2 (Materials existing before first public commit `8cc2474`):**
  - **Response:** *Owner to confirm* whether any private Google Sheets/Forms or draft TDD notes existed prior to `2026-11-30`. Publicly in Git, `8cc2474` is the earliest commit.
  - **Evidence:** `git log --reverse` starts at `8cc2474`. **Classification:** `Unknown (pre-Git)`. **Confidence:** Low (needs owner confirmation).

- **A3 (Earlier uncommitted design doc/spec/prototype):**
  - **Response:** Commit `183f1bf` (`2026-12-03`, *"refined based on TDD"*) precedes `81dd3df` (`2026-12-04`, *"adding tdd and architecture design document"*), indicating a TDD existed externally before being committed to Git. *Owner to confirm* exact date/origin of that earlier draft.
  - **Evidence:** Commit timestamps `183f1bf` vs. `81dd3df`. **Classification:** `Observed (commit order) / Inferred (external draft)`. **Confidence:** Medium.

- **A4 (Design-first, code-first, or iterative sequence):**
  - **Response:** **Iterative.** Started with an initial working prototype (`8cc2474` → `38a9a08`), then aligned to formal TDD V1.6.7 (`183f1bf` → `81dd3df`), then iterated through 4-env SDLC (`426782e`), external GPT audits (`3657d5a`, `ec907f3`), real user/organizer feedback (`05de8c5` *"fixing the issues tim found"*), V1.6.8 spec & UI/performance upgrades (`3129d4d`, `a51d873`), and formal T1/T4 verification (`41a7da7`).
  - **Evidence:** Commit sequence `8cc2474`..`68c530c`. **Classification:** `Observed`. **Confidence:** High.

- **A5 (Important activities/decisions not in Git history):**
  - **Response:** Live Google Workspace setup (creating the 4 Google Drive folders, 4 `MGSA Pickup Master` sheets, 4 `Player Database Master` sheets, 4 Google Forms, Apps Script web-app deployments, and `clasp` OAuth), organizer usability feedback (e.g., Tim's feedback referenced in `05de8c5`), and interactive sign-off reviews with an external GPT reviewer.
  - **Evidence:** `docs/LINKS_AND_SYSTEM_GUIDE.md`, `05de8c5`, `3657d5a`, `ec907f3`. **Classification:** `Observed + First-hand`. **Confidence:** High.

---

### B. AI Tools and Working Arrangement

- **B1 (AI products, models, IDEs, agents used):**
  - **Response:** Primary repo-integrated coding agent: **Google Antigravity (AGY)** (Gemini models inside Antigravity IDE with shell/file/browser subagent tools). Secondary independent reviewer: **OpenAI ChatGPT / GPT** (used by the user as an external QA/architecture reviewer via copy-paste reports and ZIP reviews).
  - **Evidence:** Conversation logs, commit messages (`3657d5a`, `ec907f3`), and external GPT sign-off prompts. **Classification:** `Observed`. **Confidence:** High.

- **B2 (Where AI work took place):**
  - **Response:** Combination of **Antigravity IDE** (direct repo file editing, local terminal test/coverage execution, `git` commits/pushes, Chrome DevTools browser subagent for Google Forms/QA verification) and **browser chat** (ChatGPT web UI for independent audit/review prompts).
  - **Evidence:** Antigravity workspace tool calls and user copy-paste sign-off prompts. **Classification:** `Observed`. **Confidence:** High.

- **B3 (Prompt style — long detailed vs. short instructions):**
  - **Response:** **Mixed:** Short conversational instructions from the owner for UX/feature/workflow requests (e.g., *"make the app faster and change the theme..."*, *"remove Other Games: ... PENDING"*, *"lets do it besides the claude one"*), paired with **long structured audit/sign-off prompts** generated from the external GPT reviewer (e.g., *T1 Verification Audit*, *T1 Final Sign-Off Corrections*, *T1 Sign-Off Authorization and T2 Transition*).
  - **Evidence:** Conversation history. **Classification:** `Observed`. **Confidence:** High.

- **B4 (Direct repo access vs. manual copy/paste):**
  - **Response:** **Antigravity** had direct repository read/write/terminal access (with human approval gates for unsandboxed git push / network commands). **External GPT** operated via manual copy/paste of reports and uploaded ZIP/PDF artifacts.
  - **Evidence:** Session tool execution records and user prompts. **Classification:** `Observed`. **Confidence:** High.

- **B5 (Multiple AI models/providers and role split):**
  - **Response:** Yes — **Antigravity (Gemini)** acted as primary Architect/Developer/Test-Runner with direct repo access, while **GPT** acted as an independent QA/Code Reviewer and sign-off gatekeeper.
  - **Evidence:** Session history + commits `3657d5a`, `ec907f3`, `41a7da7`. **Classification:** `Observed`. **Confidence:** High.

---

### C. Creation of `AGENTS.md`, Skills, and Memory

- **C1 (Who first proposed creating `AGENTS.md`, Skills, and Memory):**
  - **Response:** **The user (owner)** initiated it by asking: *"is there a way that we can create our own agents that can be picked up by any provider either you gemini or gpt or other so that when someone uses this repo and their agent can auto pick up those agents and memory / knowledge base and etc"*. Antigravity then proposed the `AGENTS.md` + `.agents/skills/` + `docs/memory/` layout.
  - **Evidence:** Conversation record immediately prior to commit `9277eae`. **Classification:** `Observed`. **Confidence:** High.

- **C2 (Exact inputs provided before creation):**
  - **Response:** Existing committed repository (`41a7da7`: `TDD_V1.6.8.md`, `Code.gs`, `ProfileMaster.gs`, `Index.html`, `Admin.html`, `tests/`, `docs/testing/reports/T0`, `T1`, `T4`, `docs/LINKS_AND_SYSTEM_GUIDE.md`), plus Antigravity's built-in `agy-customizations` discovery guide, plus the prior multi-day conversation history (used in the second enrichment pass).
  - **Evidence:** Session history + commit `9277eae`. **Classification:** `Observed`. **Confidence:** High.

- **C3 (One operation vs. multiple steps):**
  - **Response:** **Two steps:**
    1. Initial scaffold: `AGENTS.md`, `.github/copilot-instructions.md`, 3 skills (`mgsa-gas-developer`, `mgsa-qa-auditor`, `mgsa-release-guard`), and 3 memory docs (`PROJECT_STATE.md`, `ARCHITECTURE_DECISIONS.md`, `CARRY_FORWARD_GAPS.md`).
    2. Enrichment pass (requested by user: *"can we enrich the knowledge base and our agents based on the context we have in the chats for the past few days"*): added `UX_AND_PRODUCT_PREFERENCES.md` and `LESSONS_AND_GOTCHAS.md`, updated `AGENTS.md` index, and enriched all 3 skills. Both steps were committed together in `9277eae`.
  - **Evidence:** Session history + `git show --stat 9277eae`. **Classification:** `Observed`. **Confidence:** High.

- **C4 (Who identified the three Skills):**
  - **Response:** **Antigravity proposed** the three recurring roles (`mgsa-gas-developer`, `mgsa-qa-auditor`, `mgsa-release-guard`) based on the repo's actual workflows (GAS dev/testing, T-stage QA auditing, and 4-env release safety), and the user approved creating them.
  - **Evidence:** Session history. **Classification:** `Observed`. **Confidence:** High.

- **C5 (Source of the five Memory files):**
  - **Response:** **Combination:** `PROJECT_STATE.md`, `ARCHITECTURE_DECISIONS.md`, and `CARRY_FORWARD_GAPS.md` were extracted from committed docs/reports (`TDD_V1.6.8.md`, T1/T4 reports); `UX_AND_PRODUCT_PREFERENCES.md` and `LESSONS_AND_GOTCHAS.md` combined committed evidence (`git log`, `deploy.yml`, T4 logs) with recent conversation feedback (mobile Safari/Chrome, pro-sports theme, removing `Other Games: ... PENDING`, tabbed Admin UI).
  - **Evidence:** Session history + commit `9277eae`. **Classification:** `Observed`. **Confidence:** High.

- **C6 (Human review and edits of generated files):**
  - **Response:** The user reviewed the proposed layout (explicitly removing `CLAUDE.md`) and requested the enrichment pass before committing `9277eae`. *Owner to confirm* whether any manual line edits were made locally before committing `9277eae`.
  - **Evidence:** User prompt *"lets do it besides the claude one we dont need"* and *"can we enrich..."*. **Classification:** `Observed`. **Confidence:** High.

- **C7 (Rejected or removed proposed files):**
  - **Response:** **`CLAUDE.md`** was explicitly rejected by the user (*"besides the claude one we dont need"*).
  - **Evidence:** User prompt. **Classification:** `Observed`. **Confidence:** High.

- **C8 (Original prompts/chat/drafts for commit `9277eae`):**
  - **Response:** Yes — the full Antigravity conversation transcript is preserved locally in the Antigravity app data logs (`transcript.jsonl`) and summarized in this response.
  - **Evidence:** Antigravity conversation ID `61835b33-9cc1-475c-af87-d0289b62ee04`. **Classification:** `Observed`. **Confidence:** High.

---

### D. How the AI Uses Project Context

- **D1–D4 (Session startup, auto-discovery, Skill invocation, preventing stale Memory):**
  - **Response:** In Antigravity, root `AGENTS.md` is auto-injected as a user rule on every turn, and `.agents/skills/*/SKILL.md` names/descriptions are auto-discovered via progressive disclosure (loaded on demand when relevant). `AGENTS.md` explicitly designates `docs/TDD_V1.6.8.md` as the immutable baseline and directs agents to read `docs/memory/*.md` before edits.
  - **Evidence:** Antigravity system prompt injection of `AGENTS.md` and `.agents/skills/*`. **Classification:** `Observed`. **Confidence:** High.

- **D5 (Tested takeover by a different AI model/provider):**
  - **Response:** Not yet tested via a formal Gate `G4` Fresh AI Handover (`H1`–`H7`) in a separate repo-connected provider; external GPT reviewed a ZIP snapshot of the repo (including `AGENTS.md` and `CARRY_FORWARD_GAPS.md`) and independently identified the 7 partial ATs and P0/P1 code review findings.
  - **Evidence:** External Code Review & Technical Review reports (`2026-12-11`). **Classification:** `Observed`. **Confidence:** High.

---

### E. Development, Testing, and QA

- **E1–E5 (T0/T1/T4 definitions, test authorship, QA separation, defect lifecycle):**
  - **Response:**
    - `T0` = V1.6.7 baseline acceptance verification (`2bb824f`).
    - `T1` = Test infrastructure, 4-layer runners, strictly scoped V8/LCOV coverage, and remote GitHub Actions CI (`41a7da7`).
    - `T4` = Live Google `QA` Playwright E2E (`J1`–`J7`, `7/7` pass).
    - Tests were primarily written by Antigravity and iteratively strengthened/audited based on external GPT review findings (e.g., adding 40-player threshold workflow test in T0 R2, reconciling 31→32→44 tests in T1, and closing P0/P1 + `AT-45`/`46`/`52`/`53`/`55`/`56` in T2).
    - QA separation was achieved by having external GPT audit raw logs, diffs, and reports independently from Antigravity's implementation turns.
  - **Evidence:** `docs/testing/reports/T0/`, `T1/`, `T4/` and commit history. **Classification:** `Observed`. **Confidence:** High.

- **E6 (Examples of misleading/insufficient test results caught on review):**
  - **Response:** Yes — three concrete examples caught during T1/Code Review audits:
    1. Earlier unfiltered coverage (`93.47%`) included `tests/**`, and V8 coverage excluded `Index.html`/`Admin.html` (`2,490` lines) — corrected to strictly report `83.41%` as Backend `.gs` coverage only.
    2. Local `LockService` mock is single-threaded and cannot prove real concurrent `claimVacancy` (`AT-54`), and T4 `J4` tested Submit/Cancel race rather than concurrent vacancy claims.
    3. `AT-45`, `AT-46` (`4/10` admin endpoints), `AT-52` (flush count without flush-before-release ordering), `AT-53` (`adminLateCancelReplace` & `adminUpdateSkillAudit`), `AT-55` (2-team multi-slot), and `AT-56` (`Profile_Audit_Log`) were initially over-assumed from test titles and corrected to `PARTIAL` before being closed with explicit assertions.
  - **Evidence:** `docs/testing/reports/T1/T1_Verification_Audit_Report.md` (§6 & §9). **Classification:** `Observed`. **Confidence:** High.

---

### F. Git, Deployment, and Release Controls

- **F1 (Environments created & used):**
  - **Response:** All 4 environments (`DEV`, `QA`, `UAT`, `PROD`) were created with separate Google Drive roots, `MGSA Pickup Master` sheets, `Player Database Master` sheets, Google Forms, and Apps Script projects (`config/env/*.json`, `docs/LINKS_AND_SYSTEM_GUIDE.md`). Automated Playwright E2E ran strictly against `QA`.
  - **Evidence:** `config/env/*.json`, `docs/LINKS_AND_SYSTEM_GUIDE.md`, T4 logs. **Classification:** `Observed`. **Confidence:** High.

- **F2 (GitHub branch protections & environment reviewers):**
  - **Response:** *Unknown / Owner to confirm* via GitHub Repository Settings screenshot. `.github/workflows/deploy.yml` enforces `main`-only for `prod` in workflow logic (`c9899f1`), but platform-level branch protection / required reviewers are not verifiable from local Git files alone.
  - **Evidence:** `.github/workflows/deploy.yml`. **Classification:** `Unknown (platform setting)`. **Confidence:** Low (owner to confirm).

- **F3–F4 (Automatic vs. manual deployments & production authorization):**
  - **Response:** `.github/workflows/test.yml` runs automatically on `push`/`pull_request` to `main`. Deployments (`.github/workflows/deploy.yml`) are manually triggered (`workflow_dispatch`) and require explicit human authorization; `AGENTS.md` and `mgsa-release-guard` forbid unapproved production pushes/deployments.
  - **Evidence:** `.github/workflows/test.yml`, `.github/workflows/deploy.yml`. **Classification:** `Observed`. **Confidence:** High.

- **F5 (Operational/deployment lessons):**
  - **Response:** (1) `onProfileFormSubmit` triggers in `DEV`/`QA`/`UAT` require one-time owner OAuth consent in each `Player Database Master` sheet; (2) GAS Web Apps render inside nested `sandboxFrame` → `userHtmlFrame` iframes in Playwright; (3) Implicit `PROD` fallback and default `ADMIN_PIN` were caught in code review and remediated to fail closed.
  - **Evidence:** `docs/memory/LESSONS_AND_GOTCHAS.md`, T4 report, Code Review Report. **Classification:** `Observed`. **Confidence:** High.

---

### G. Memory Maintenance & Project Handover

- **G1–G5 (Memory update cadence, verification, conflict rules, usefulness):**
  - **Response:** Memory is updated at milestone/remediation events (never silently overriding `docs/TDD_V1.6.8.md` or source code, which remain authoritative). In practice, `CARRY_FORWARD_GAPS.md` and `LESSONS_AND_GOTCHAS.md` have been the highest-value files (immediately surfacing the 7 partial ATs and GAS/coverage gotchas), while `PROJECT_STATE.md` requires strict discipline to stay synchronized with T-stage reports.
  - **Evidence:** `AGENTS.md`, `docs/memory/*.md`, Technical Review §3.5. **Classification:** `Observed + First-hand`. **Confidence:** High.

---

### H. Lessons & Recommendations

- **H1–H5 (Starting from zero, biggest time savers, AI pitfalls, minimum starting inputs, cross-provider advice):**
  - **Response:**
    - **Start from zero differently:** Run our new reusable **7-Gate AI Bootstrap Process** (`docs/ai-bootstrap-process/`) from Day 1 — enforce fail-closed env config, zero default secrets/PINs, non-silent audit logging, and early test strategy (`G1`) before writing feature code.
    - **Biggest time savers:** Zero-dependency Node 22 `node --test` (`< 300ms` local CI), synthetic fixtures (`*@example.test`), and independent two-provider QA review (Gemini dev + GPT audit).
    - **Where AI needed most human/audit intervention:** Over-optimistic coverage/AT claims (`PARTIAL` marked as covered from test titles), subtle security defaults (`ENV_NAME: 'prod'` fallback, `DEFAULT_ADMIN_PIN`), and stale docs (`QUICKSTART_GUIDE.md`).
    - **Minimum starting inputs:** Authoritative TDD (with numbered ATs), environment/security constraints, and clear scope boundaries.
    - **Cross-provider advice:** Keep `AGENTS.md` + `.agents/skills/*/SKILL.md` + `docs/memory/` in plain Markdown/YAML, never hardcode vendor-specific syntax, and always run a **Fresh AI Handover Test (`G4` / `H1`–`H7`)**.
  - **Evidence:** `docs/ai-bootstrap-process/BOOTSTRAP_PROCESS.md`. **Classification:** `Recommended (derived from Observed lessons)`. **Confidence:** High.

---

## PART III — Non-Sensitive Evidence Request Checklist

### 1. Complete Commit List (`git log --reverse`)
| # | Full Commit SHA | Date | Subject |
| :-: | :--- | :--- | :--- |
| 1 | `8cc247448496b9f71af32ef711117d6cb0d31b4c` | `2026-11-30 20:46:49 -0500` | adding the project for setting up pickup soccer scheduling |
| 2 | `38a9a08e19c5cd999b45ee669979b2d307e58653` | `2026-12-02 20:47:00 -0500` | consolidated 3 sheets into 1; created a simple website |
| 3 | `183f1bf6fb7c66d61bc23164846451e8be81611a` | `2026-12-03 20:17:24 -0500` | refined based on TDD |
| 4 | `6f99166aa3c76ea47eadba6d34094e0ce5803bed` | `2026-12-04 08:43:03 -0500` | optimized a little to fix errors |
| 5 | `377b70c3c1f9c7ca90d8b253e7eefa126a71737d` | `2026-12-04 11:56:47 -0500` | updating based on further feedback |
| 6 | `81dd3dfe5b9f75cf2f7e7e495f7c09ecd4a0376f` | `2026-12-04 16:35:28 -0500` | adding tdd and architecture design document |
| 7 | `426782ea7edb0de43a70bcb6539d1f6e1a6bfc75` | `2026-12-05 20:38:04 -0500` | we created 4 envs for better SDLC for developers and make things professional for maintain |
| 8 | `3657d5ac6a91b1b431a3723caeeff1e16015a291` | `2026-12-05 20:52:19 -0500` | updated based on gpt feedback |
| 9 | `ec907f36b5b76f5f6f511e8bd8034d30e5f5b4fb` | `2026-12-05 21:08:00 -0500` | further feedback from gpt |
| 10 | `2bb824fac0973e408302e2e2d8597e0390873142` | `2026-12-05 21:31:49 -0500` | finished t0 |
| 11 | `c146d9515125cfa19fffca81b5fa229ff200909d` | `2026-12-06 15:00:38 -0500` | making the app more practical |
| 12 | `05de8c5f60f11debb984b249414b9810634008ba` | `2026-12-06 15:14:03 -0500` | fixing the issues tim found |
| 13 | `3129d4d3d90ad971f3e284cb72a4e076d7a318fd` | `2026-12-06 16:15:37 -0500` | updated 1.6.8 for a better version |
| 14 | `c9899f16e718f19f92dc02ae5c31078563d36295` | `2026-12-06 16:43:29 -0500` | allowing us to deploy from other feature branches as well but not to prod. prod still requires deployment from main |
| 15 | `a51d8736468d3b15690f782b98f7e4eef37c1d63` | `2026-12-06 21:25:26 -0500` | updated based on the latest feedback and enhanced performance with more functionalities and less latency |
| 16 | `41a7da7f964b483b222ea7da28c93038735fcc68` | `2026-12-06 21:44:39 -0500` | docs(testing): finalize T1 V1.6.8 verification evidence |
| 17 | `9277eae8e88a311163b7303808d020ebf670cda2` | `2026-12-06 21:58:25 -0500` | added custom agents and knowledge base so that whoever picks up later using any provider's llm can get the same context |
| 18 | `68c530c75450c9eb9e95ad5ec15d411e954b707f` | `2026-12-11 19:51:42 -0500` | docs(bootstrap): add reusable AI software project bootstrap process asset |

### 2. Direct Links to Non-Sensitive Artifacts
- **Context-system commit diff (`9277eae`):** https://github.com/victorwei1122/waitlist_system_with_google_workspace/commit/9277eae8e88a311163b7303808d020ebf670cda2
- **Reusable Bootstrap Process commit (`68c530c`):** https://github.com/victorwei1122/waitlist_system_with_google_workspace/commit/68c530c75450c9eb9e95ad5ec15d411e954b707f
- **T0 Reports (`2bb824f`):** `docs/testing/reports/T0/`
- **T1 Reports (`41a7da7`):** `docs/testing/reports/T1/`
- **T4 Live QA E2E Report (`7/7` PASS):** `docs/testing/reports/T4/T4_E2E_Test_Report.md`
- **Verified GitHub Actions Runs:**
  - `a51d873`: https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47735512180 (`success`)
  - `41a7da7`: https://github.com/victorwei1122/waitlist_system_with_google_workspace/actions/runs/47737725711 (`success`)
- **Items Requiring Owner Supplement (Not in Git):**
  - Screenshot/confirmation of GitHub branch protection & environment reviewer settings (`F2`).
  - Confirmation of pre-Git private TDD/prototype history (`A2`, `A3`).
