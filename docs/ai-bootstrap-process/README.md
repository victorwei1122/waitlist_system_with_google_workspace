# AI Software Project Bootstrap Process (Reusable Stage Asset)

> **Purpose:** A **project-agnostic, AI-provider-independent** bootstrap framework. Feed it **any** Technical Design Document (TDD) or requirements spec, and any modern AI coding agent (**Antigravity / Gemini**, **OpenAI Codex**, **Cursor**, **GitHub Copilot**, **Gemini CLI**, etc.) will step-by-step establish the repository, dev environment, `AGENTS.md`, specialized Skills, Memory knowledge base, layered test suite, CI/CD release controls, and verified Fresh AI Handover.

---

## Package Contents

| File | Purpose |
| :--- | :--- |
| [`BOOTSTRAP_PROCESS.md`](BOOTSTRAP_PROCESS.md) | Complete 7-Gate (`G0`–`G6`) end-to-end methodology, roles, feedback loops, security-by-default engineering guardrails, and status vocabulary. |
| [`PROMPT_PLAYBOOK.md`](PROMPT_PLAYBOOK.md) | Copy-paste-ready `P00`–`P12` prompt sequence mapped 1:1 to Gates `G0`–`G6` (works in any AI IDE, CLI, or chat interface). |
| [`.agents/skills/ai-project-bootstrap/SKILL.md`](../../.agents/skills/ai-project-bootstrap/SKILL.md) | Executable portable Agent Skill that agents can auto-discover and run directly. |
| [`templates/AGENTS.template.md`](templates/AGENTS.template.md) | Project-agnostic root `AGENTS.md` starter template. |
| [`templates/SKILL.template.md`](templates/SKILL.template.md) | Project-agnostic `.agents/skills/<name>/SKILL.md` starter template. |
| [`templates/MEMORY_PACK.template.md`](templates/MEMORY_PACK.template.md) | Starter templates for the 5 `docs/memory/` files (`PROJECT_STATE`, `ARCHITECTURE_DECISIONS`, `CARRY_FORWARD_GAPS`, `LESSONS_AND_GOTCHAS`, `UX_AND_PRODUCT_PREFERENCES`). |
| [`templates/GATE_SIGNOFF_CHECKLIST.template.md`](templates/GATE_SIGNOFF_CHECKLIST.template.md) | Gate `G0`–`G6` sign-off scorecard, Fresh AI Handover rubric (`H1`–`H7`), and Defect Register template. |

---

## How to Reuse This Asset on a Brand-New Project

1. **Copy two folders** into your new repository:
   - `.agents/skills/ai-project-bootstrap/`
   - `docs/ai-bootstrap-process/`
2. **Add your authoritative TDD** (e.g., `docs/TDD.md`) and any architecture/schema docs.
3. **Start Gate `G0`** with your preferred AI coding agent:
   - **IDE / CLI Agents (Antigravity, Codex, Cursor, Gemini CLI):** Tell the agent: *"Load the `ai-project-bootstrap` skill and start Gate `G0` using `docs/TDD.md`."*
   - **Web Chat UIs (ChatGPT / Gemini Web):** Paste `P00` + `P01` from [`PROMPT_PLAYBOOK.md`](PROMPT_PLAYBOOK.md) along with your TDD.
4. **Approve each Gate (`G0` → `G6`)** explicitly as Project Owner before moving to the next gate.
5. **Run Gate `G4` (Fresh AI Handover)** in a brand-new session (or different AI provider) to verify that `AGENTS.md`, Skills, and Memory are genuinely self-sufficient.

---

## Provider Auto-Discovery Matrix

| Artifact | Antigravity / Gemini | OpenAI Codex | Cursor | GitHub Copilot | Gemini CLI |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Root `AGENTS.md` | Auto | Auto | Auto | Auto | Auto |
| `.agents/skills/*/SKILL.md` | Auto | Auto | Auto | Via `AGENTS.md` | Auto |
| `.github/copilot-instructions.md` | Optional | Optional | Optional | Auto | Optional |
| `docs/memory/*.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` | Via `AGENTS.md` |
