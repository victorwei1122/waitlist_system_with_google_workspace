---
name: ai-project-bootstrap
description: >-
  Reusable, provider-agnostic AI Software Project Bootstrap Process. Use when
  starting a software project from a Technical Design Document (TDD) or
  specification to systematically build the repository, dev environment,
  AGENTS.md, specialized Skills, Memory knowledge base, layered testing pyramid,
  CI/CD gates, and Fresh AI Handover verification.
---

# AI Software Project Bootstrap Skill (`ai-project-bootstrap`)

## Purpose
Turn any Technical Design Document (TDD) or requirements specification into a **reproducible, multi-provider AI-assisted software development environment** through 7 human-gated stages (`G0`–`G6`)—without inventing requirements, skipping verification, or locking into a single AI vendor.

## Persistent Cross-Cutting Rules (`P00` — Always Active)
1. **No Invention:** Never invent requirements, architecture, test results, or decisions. Cite exact source sections or files.
2. **Evidence Classification:** Clearly separate `Observed`, `First-hand`, `Inferred`, `Recommended`, and `Unknown`.
3. **Immutable Authority:** The original TDD and approved design specs remain authoritative. `AGENTS.md`, Skills, and Memory summarize and route—they never silently override the TDD.
4. **Honest Testing & Coverage:** Never claim a test passed without executing it. Separate local mocked unit/integration tests from live environment E2E proof, and separate production source coverage from mocks/fixtures/uninstrumented UI files.
5. **Security by Default (Fail-Closed):** Never generate implicit `PROD` fallbacks, hardcoded default PINs/passwords/secrets, or silent catch blocks that swallow audit/security failures.
6. **Human Approval Gate:** An AI-reported `FULL PASS` is **not** human approval. Never push, merge, deploy, or alter production settings without explicit human authorization.

---

## Execution Sequence (Gates `G0`–`G6`)

Execute gates strictly in order. Stop at every human gate for Project Owner review.

### Gate `G0` — Input Readiness & Discovery (`P01`)
- **Do NOT write code or generate `AGENTS.md`/Skills yet.**
- Inventory supplied documents and versions; extract business objectives, functional/non-functional requirements, architecture, data model, integrations, security constraints, confirmed decisions, and contradictions/gaps.
- Output: Project Understanding, Requirements Inventory, Gap & Contradiction Register, Readiness Assessment.
- **Stop for Human Gate:** Project Owner confirms facts and resolves/defers gaps.

### Gate `G1` — Project Initialization & Early Test Strategy (`P02` + Initial `P08`)
- Propose and (after approval) scaffold minimum repository layout (`src/`, `tests/`, `docs/`, `config/`, `.github/`), runtime/dependencies, `.gitignore`, fail-closed environment configuration (`DEV`/`QA`/`UAT`/`PROD` with zero implicit `PROD` fallback), secrets policy, and runnable baseline test command.
- Define the layered test strategy early (`Legacy`, `L1 Unit`, `L2 Integration`, `L3 Acceptance`, `L4 Live E2E`) and acceptance-criteria traceability format.
- Validate setup commands and clean-clone reproducibility.

### Gate `G2` — Structured Knowledge Extraction (`P03`)
- Extract and classify durable project knowledge with unique IDs and source references (business rules, requirements, architecture, data model, security/ops constraints, acceptance criteria, confirmed ADRs, unresolved questions).
- **Stop for Human Gate:** Project Owner validates extracted knowledge before designing Skills.

### Gate `G3` — AI Context System Generation (`P04` → Human Review → `P05`)
1. **Design Skills (`P04`):** Propose only recurring workflows that justify reusable Skills (do not hardcode a fixed number of Skills). For each Skill, define purpose, inputs, preconditions, steps, outputs, validation, failure handling, and human-approval rules.
2. **Human Approval:** Approve, revise, merge, or reject proposed Skills.
3. **Generate Context (`P05`):** Generate:
   - Root `AGENTS.md` (single source of truth for Antigravity, Codex, Cursor, Copilot, Gemini CLI) + optional 1-line provider shim (`.github/copilot-instructions.md`).
   - Approved `.agents/skills/<name>/SKILL.md` files.
   - `docs/memory/` files (`PROJECT_STATE.md`, `ARCHITECTURE_DECISIONS.md`, `CARRY_FORWARD_GAPS.md`, `LESSONS_AND_GOTCHAS.md`, and `UX_AND_PRODUCT_PREFERENCES.md` where relevant).

### Gate `G4` — Fresh AI Handover Test (`P12`)
- Start a **genuinely fresh AI session** (ideally on a second provider/model) with **only** the repository files (`AGENTS.md`, Skills, Memory, TDD)—no prior chat history.
- Run Handover Tests `H1`–`H7` (Purpose, Business Rules, Architecture, Outstanding Work, Bounded Dev Plan, QA Understanding, Release Controls).
- If any `H1`–`H7` fails, classify root cause (source gap, extraction omission, unclear `AGENTS.md`, weak Skill, stale Memory) and fix before proceeding.

### Gate `G5` — Bounded Development & Independent QA (`P06` + `P07`)
- Execute bounded tasks with explicit Task Contracts (ID, AT refs, scope, files, tests, evidence).
- Run **Independent QA** (separate session/context inspecting actual code, assertions, coverage, and raw logs—never trusting the Developer summary alone).
- Enforce closed-loop **Defect Lifecycle**: `Defect ID` → link to AT/evidence → Developer fix + regression test → Independent QA retest → Close/Reopen.

### Gate `G6` — Release Controls & Event-Triggered Memory (`P09`, `P10`, `P11`)
- Define environment isolation, CI gates, branch/environment protections, rollback steps, and explicit human production authorization.
- Verify platform settings separately from documentation (a written rule is not proof a platform guard is enabled).
- Update `docs/memory/` on meaningful events (requirements, ADRs, tasks, QA defects, releases, handovers) with human review.

---

## Standard Status Vocabulary
- **Gate / QA Status:** `FULL PASS` | `CONDITIONAL PASS` | `PARTIAL` | `FAIL` | `NOT VERIFIED` | `NOT APPLICABLE`
- **Acceptance-Criteria Traceability:** `FULL` | `PARTIAL` | `NOT COVERED` | `NOT VERIFIED` | `NOT APPLICABLE`

## Reference Assets
See [`docs/ai-bootstrap-process/`](../../../docs/ai-bootstrap-process/README.md) for the full methodology (`BOOTSTRAP_PROCESS.md`), copy-paste `P00`–`P12` prompt playbook (`PROMPT_PLAYBOOK.md`), and project-agnostic starter templates (`templates/`).
