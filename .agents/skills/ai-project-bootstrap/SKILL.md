---
name: ai-project-bootstrap
description: >-
  Reusable, tech-stack and provider-agnostic AI Software Project Bootstrap &
  Execution Process. Use either (A) after ai-business-consultant co-authors a
  TDD from a raw business use case, or (B) directly from an existing TDD to
  systematically build the repository, dev environment, AGENTS.md, specialized
  Skills, Memory knowledge base, layered testing pyramid, CI/CD + cost gates,
  and Fresh AI Handover verification.
---

# AI Software Project Bootstrap Skill (`ai-project-bootstrap`)

## Purpose
Turn **either a raw business use case** (via `ai-business-consultant` Gates `G-2`–`G-1`) **or an existing Technical Design Document (TDD)** (Gates `G0`–`G6`) into a **reproducible, stack-agnostic, multi-provider AI-assisted software development environment**—without inventing requirements, locking into a pet stack/vendor, ignoring financial TCO, or skipping independent QA.

## Two Entry Modes
- **Entry Mode A — Raw Idea / Business Use Case (No TDD Yet):**
  Load [`.agents/skills/ai-business-consultant/SKILL.md`](../ai-business-consultant/SKILL.md) first to run:
  - **Gate `G-2` (`P-02`):** Interactive Business, Functional (`FR`), Non-Functional (`NFR`), and Financial/TCO/ROI (`FIN`) discovery.
  - **Gate `G-1` (`P-01A` / `P-01B`):** Meritocratic, stack- & provider-agnostic architecture comparison (with 3-tier TCO matrix) + authoritative `docs/TDD_V1.0.md` authoring.
  Then continue directly into **Gate `G0`** below.
- **Entry Mode B — Existing TDD Supplied:**
  Start directly at **Gate `G0`** below.

## Persistent Cross-Cutting Rules (`P00` — Always Active)
1. **No Invention:** Never invent requirements, budgets, architecture, test results, or decisions. Cite exact source sections or files.
2. **Zero Stack or Provider Lock-In Bias:** Choose and use whichever language, framework, database, cloud/hosting provider, and AI provider is objectively superior for the approved FRs, NFRs, and TCO budget.
3. **Evidence Classification:** Clearly separate `Observed`, `First-hand`, `Inferred`, `Recommended`, and `Unknown`.
4. **Immutable Authority:** The approved TDD and design specs remain authoritative. `AGENTS.md`, Skills, and Memory summarize and route—they never silently override the TDD.
5. **Honest Testing & Coverage:** Never claim a test passed without executing it. Separate local mocked unit/integration tests from live environment E2E proof, and separate production source coverage from mocks/fixtures/uninstrumented UI files.
6. **Security & FinOps by Default (Fail-Closed):** Never generate implicit `PROD` fallbacks, hardcoded default PINs/passwords/secrets, unbounded paid API loops without rate/cost guardrails, or silent catch blocks that swallow audit/security failures.
7. **Human Approval Gate:** An AI-reported `FULL PASS` is **not** human approval. Never push, merge, deploy, incur unplanned paid cloud spend, or alter production settings without explicit human authorization.

---

## Execution Sequence (Gates `G0`–`G6`, Preceded by `G-2`–`G-1` When Starting from a Use Case)

Execute gates strictly in order. Stop at every human gate for Project Owner review.

### *(Pre-Bootstrap, if no TDD exists)* Gates `G-2` & `G-1` — Business Consulting, Stack/TCO Selection & TDD Authoring (`P-02`, `P-01`)
- Follow [`ai-business-consultant`](../ai-business-consultant/SKILL.md) to elicit FRs + NFRs + Money/TCO constraints (`G-2`), compare 2–3 competing tech stacks/providers on merit & 3-tier cost (`G-1A`), and co-author + freeze `docs/TDD_V1.0.md` (`G-1B`).

### Gate `G0` — Input Readiness & Discovery (`P01`)
- **Do NOT write application code or generate `AGENTS.md`/Skills yet.**
- Inventory supplied/approved TDD and design docs; verify completeness across business objectives, FRs, NFRs, financial/cost guardrails, architecture, data model, integrations, security constraints, confirmed decisions, and any remaining contradictions/gaps.
- Output: Project Understanding, Requirements Inventory, Gap & Contradiction Register, Readiness Assessment.
- **Stop for Human Gate:** Project Owner confirms facts and resolves/defers gaps.

### Gate `G1` — Project Initialization & Early Test Strategy (`P02` + Initial `P08`)
- Propose and (after approval) scaffold the minimum repository layout appropriate for the **chosen tech stack** (`src/`, `tests/`, `docs/`, `config/`, `.github/`), runtime/dependencies, `.gitignore`, fail-closed environment configuration (`DEV`/`QA`/`UAT`/`PROD` with zero implicit `PROD` fallback), secrets policy (zero hardcoded secrets/PINs in `src/` or `tests/`), static lint/syntax/typecheck gate, cost/quota guardrails, and runnable baseline test command.
- Define the layered test strategy early (`L1 Unit`, `L2 Integration`, `L3 Acceptance`, `L4 Live E2E`, plus optional `Legacy` regression layer for migrations) and acceptance-criteria traceability format.
- Validate setup commands and clean-clone reproducibility.

### Gate `G2` — Structured Knowledge Extraction (`P03`)
- Extract and classify durable project knowledge with unique IDs and source references (business rules, FRs, NFRs, FinOps/cost constraints, architecture, data model, security/ops constraints, acceptance criteria `AT-01..AT-N`, confirmed ADRs, unresolved questions).
- **Stop for Human Gate:** Project Owner validates extracted knowledge before designing Skills.

### Gate `G3` — AI Context System Generation (`P04` → Human Review → `P05`)
1. **Design Skills (`P04`):** Propose only recurring workflows tailored to the project's chosen tech stack and domain that justify reusable Skills (do not hardcode a fixed number of Skills). For each Skill, define purpose, inputs, preconditions, steps, outputs, validation, failure handling, and human-approval rules.
2. **Human Approval:** Approve, revise, merge, or reject proposed Skills.
3. **Generate Context (`P05`):** Generate:
   - Root `AGENTS.md` (single source of truth for Antigravity, Codex, Cursor, Copilot, Gemini CLI) + optional 1-line provider shim (`.github/copilot-instructions.md`).
   - Approved `.agents/skills/<name>/SKILL.md` files.
   - `docs/memory/` files (`PROJECT_STATE.md`, `ARCHITECTURE_DECISIONS.md`, `CARRY_FORWARD_GAPS.md`, `LESSONS_AND_GOTCHAS.md`, and `UX_AND_PRODUCT_PREFERENCES.md` where relevant).

### Gate `G4` — Fresh AI Handover Test (`P12`)
- Start a **genuinely fresh AI session** (ideally on a second AI provider/model) with **only** the repository files (`AGENTS.md`, Skills, Memory, TDD)—no prior chat history.
- Run Handover Tests `H1`–`H7` (Purpose, Business Rules & Cost Guardrails, Architecture, Outstanding Work, Bounded Dev Plan, QA Understanding, Release Controls).
- If any `H1`–`H7` fails, classify root cause (source gap, extraction omission, unclear `AGENTS.md`, weak Skill, stale Memory) and fix before proceeding.

### Gate `G5` — Bounded Development & Independent QA (`P06` + `P07`)
- **Development (`P06`):** Load [`.agents/skills/ai-software-developer/SKILL.md`](../ai-software-developer/SKILL.md) to execute bounded tasks with explicit Task Contracts (ID, AT refs, scope, files, static lint/typecheck, tests, evidence).
- **Independent QA (`P07`):** Load [`.agents/skills/ai-qa-auditor/SKILL.md`](../ai-qa-auditor/SKILL.md) in a separate session/context to inspect actual code, assertions, strictly scoped coverage, secret/doc-drift checks, and raw logs—never trusting the Developer summary alone.
- Enforce closed-loop **Defect Lifecycle**: `Defect ID` → link to AT/evidence → Developer fix + regression test → Independent QA retest → Close/Reopen.

### Gate `G6` — Release Controls, FinOps Guardrails & Event-Triggered Memory (`P09`, `P10`, `P11`)
- Load [`.agents/skills/ai-release-guard/SKILL.md`](../ai-release-guard/SKILL.md) to define and enforce environment isolation, CI/lint/secret-scan gates, branch/environment protections, zero-downtime migration & health-check rules, cloud billing alerts / quota caps, rollback steps, and explicit human production authorization.
- Verify platform settings separately from documentation (a written rule is not proof a platform guard or billing cap is enabled).
- Update `docs/memory/` on meaningful events (requirements, ADRs, cost/stack changes, tasks, QA defects, releases, handovers) with human review.

---

## Standard Status Vocabulary
- **Gate / QA Status:** `FULL PASS` | `CONDITIONAL PASS` | `PARTIAL` | `FAIL` | `NOT VERIFIED` | `NOT APPLICABLE`
- **Acceptance-Criteria Traceability:** `FULL` | `PARTIAL` | `NOT COVERED` | `NOT VERIFIED` | `NOT APPLICABLE`

## Reference Assets
See [`docs/ai-bootstrap-process/`](../../../docs/ai-bootstrap-process/README.md) for the full methodology (`BOOTSTRAP_PROCESS.md`), copy-paste `P-02`..`P12` prompt playbook (`PROMPT_PLAYBOOK.md`), and project-agnostic starter templates (`templates/`).
