# AI Business-to-Production Software Bootstrap Process (Reusable Stage Asset)

> **Purpose:** A **100% tech-stack-agnostic, cloud/service-provider-agnostic, and AI-vendor-independent** end-to-end framework. Start either from a **raw business idea / use case** (acting as a Business Consultant + FinOps Analyst + Principal Solution Architect to gather FRs, NFRs, and TCO/ROI constraints, pick the objectively superior stack/providers, and co-author the TDD) **or** from an **existing TDD**—and step-by-step establish the repository, dev environment, `AGENTS.md`, specialized Skills, Memory knowledge base, layered test suite, CI/CD + cost controls, and verified Fresh AI Handover.

---

## Package Contents

| File | Purpose |
| :--- | :--- |
| [`.agents/skills/ai-business-consultant/SKILL.md`](../../.agents/skills/ai-business-consultant/SKILL.md) | **Pre-TDD Consulting Skill (`G-2` & `G-1`):** Elicits business goals, FRs, NFRs, and Money/TCO/ROI factors; compares competing tech stacks & service providers without bias; co-authors `docs/TDD_V1.0.md`. |
| [`.agents/skills/ai-project-bootstrap/SKILL.md`](../../.agents/skills/ai-project-bootstrap/SKILL.md) | **Bootstrap Orchestrator Skill (`G0`–`G6`):** Builds the stack-appropriate repo, fail-closed env config, `AGENTS.md`, `docs/memory/`, 5-layer test strategy, and Fresh AI Handover (`H1`–`H7`). |
| [`.agents/skills/ai-software-developer/SKILL.md`](../../.agents/skills/ai-software-developer/SKILL.md) | **Adaptive Full-Stack Engineer Skill (`G5` Dev):** Auto-detects any project's language, framework, DB, and cloud provider from `AGENTS.md`/`TDD`/`docs/memory/` while enforcing security, concurrency, FinOps, audit, and synthetic test invariants. |
| [`.agents/skills/ai-qa-auditor/SKILL.md`](../../.agents/skills/ai-qa-auditor/SKILL.md) | **Adaptive Independent QA Auditor Skill (`G5` QA):** Audits test layers, strictly scoped production coverage, code-level `AT-01..AT-N` assertions, P0/P1 security/FinOps rules, and remote CI across any toolchain. |
| [`.agents/skills/ai-release-guard/SKILL.md`](../../.agents/skills/ai-release-guard/SKILL.md) | **Adaptive Release & FinOps Guard Skill (`G6`):** Enforces `DEV`/`QA`/`UAT`/`PROD` isolation, pre-commit/deploy checks, migration & billing-cap safety, and human approval gates on any cloud/platform. |
| [`BOOTSTRAP_PROCESS.md`](BOOTSTRAP_PROCESS.md) | Complete 9-Gate (`G-2`, `G-1`, `G0`–`G6`) end-to-end methodology, roles, meritocratic stack/TCO selection rules, security/FinOps guardrails, and status vocabulary. |
| [`PROMPT_PLAYBOOK.md`](PROMPT_PLAYBOOK.md) | Copy-paste-ready `P00` + `P-02`..`P12` prompt sequence mapped 1:1 to Gates `G-2`–`G6` (works in any AI IDE, CLI, or web chat). |
| [`templates/SOLUTION_OPTIONS_AND_TCO.template.md`](templates/SOLUTION_OPTIONS_AND_TCO.template.md) | Stack- & provider-agnostic Architecture Trade-Off Matrix + 3-tier TCO/ROI comparison template (`G-1A`). |
| [`templates/TDD.template.md`](templates/TDD.template.md) | Authoritative Technical Design Document starter template covering FRs, NFRs, FinOps guardrails, architecture, security, and falsifiable `AT-01..AT-N` (`G-1B`). |
| [`templates/AGENTS.template.md`](templates/AGENTS.template.md) | Project-agnostic root `AGENTS.md` starter template. |
| [`templates/SKILL.template.md`](templates/SKILL.template.md) | Project-agnostic `.agents/skills/<name>/SKILL.md` starter template. |
| [`templates/MEMORY_PACK.template.md`](templates/MEMORY_PACK.template.md) | Starter templates for the 5 `docs/memory/` files (`PROJECT_STATE`, `ARCHITECTURE_DECISIONS`, `CARRY_FORWARD_GAPS`, `LESSONS_AND_GOTCHAS`, `UX_AND_PRODUCT_PREFERENCES`). |
| [`templates/GATE_SIGNOFF_CHECKLIST.template.md`](templates/GATE_SIGNOFF_CHECKLIST.template.md) | Gate `G-2`–`G6` sign-off scorecard, Fresh AI Handover rubric (`H1`–`H7`), and Defect Register template. |

---

## How to Reuse This Asset on Any Brand-New Project

1. **Copy two folders** into an empty or new repository (bringing all 5 universal skills + templates):
   - `.agents/skills/` (`ai-business-consultant`, `ai-project-bootstrap`, `ai-software-developer`, `ai-qa-auditor`, `ai-release-guard`)
   - `docs/ai-bootstrap-process/`
2. **Choose your starting point:**
   - **Path A — You have a business use case / idea (No TDD yet):**
     - *IDE / CLI Agents (Antigravity, Codex, Cursor, Gemini CLI):* Tell the agent: *"Load `ai-business-consultant` and interview me about my use case (`G-2`) so we can evaluate the best tech stack & costs (`G-1`) and draft `docs/TDD_V1.0.md`."*
     - *Web Chat UIs:* Paste `P00` + `P-02` from [`PROMPT_PLAYBOOK.md`](PROMPT_PLAYBOOK.md) and describe your use case.
   - **Path B — You already have an authoritative TDD (`docs/TDD.md`):**
     - *IDE / CLI Agents:* Tell the agent: *"Load `ai-project-bootstrap` and start Gate `G0` using `docs/TDD.md`."*
     - *Web Chat UIs:* Paste `P00` + `P01` from [`PROMPT_PLAYBOOK.md`](PROMPT_PLAYBOOK.md) along with your TDD.
3. **Approve each Gate (`G-2` → `G6`)** explicitly as Project Owner before advancing.
4. **Run Gate `G4` (Fresh AI Handover)** in a brand-new session (or a second AI provider) to verify that `AGENTS.md`, Skills, and Memory are genuinely self-sufficient.

---

## Provider Auto-Discovery Matrix

| Artifact | Antigravity / Gemini | OpenAI Codex | Cursor | GitHub Copilot | Gemini CLI |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Root `AGENTS.md` | Auto | Auto | Auto | Auto | Auto |
| `.agents/skills/*/SKILL.md` | Auto | Auto | Auto | Via `AGENTS.md` | Auto |
| `.github/copilot-instructions.md` | Optional | Optional | Optional | Auto | Optional |
| `docs/memory/*.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` |
