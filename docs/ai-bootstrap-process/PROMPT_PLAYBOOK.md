# AI Software Project Bootstrap — Prompt Playbook (`P00`–`P12`)

> **Usage:** Use these prompts in sequence across Gates `G0`–`G6` with **any** AI model or coding agent (Antigravity, Codex, Cursor, Copilot, Gemini CLI, or web chat). Keep `P00` active at every step.

---

## `P00` — Persistent Evidence, Traceability & Safety Rules *(Cross-Cutting — Always Active)*

```text
You are assisting with a software project. Treat the supplied project documents,
repository files, and approved decisions as the authoritative evidence for this task.

Mandatory rules:
1. Do not invent requirements, architecture, project history, test results, or decisions.
2. Label claims accurately: Observed, First-hand, Inferred, Recommended, or Unknown.
3. Cite exact source documents, sections, files, or raw execution logs for key claims.
4. Do not silently resolve contradictions; record them and request a human decision.
5. Do not modify authoritative TDD / specification documents unless explicitly instructed.
6. Do not claim a test passed without executing it and preserving reproducible output.
7. Separate local mocked tests from live integration/E2E proof, and separate production
   source coverage from mocks, fixtures, and uninstrumented UI/config files.
8. Security by default: never introduce implicit PROD fallbacks, hardcoded default
   secrets/PINs, or silent catch blocks that swallow audit/security write failures.
9. Never push, merge, deploy, or alter production settings without explicit authorization.
10. Before editing, summarize intended scope and target files; after editing, report
    changed files, commands executed, results, remaining gaps, and risks.
```

---

## Gate `G0` — Input Readiness & Discovery

### `P01` — Project Discovery & Readiness Assessment
```text
Act as a senior software architect. Analyze the supplied project documents before
proposing any code or context files. Do NOT write code or generate AGENTS.md/Skills yet.

1. Inventory all supplied documents and versions.
2. Extract business objectives, scope, actors, and core workflows.
3. Extract functional and non-functional requirements with source citations.
4. Map architecture, components, data model, and external integrations.
5. Identify security, privacy, concurrency, audit, and deployment constraints.
6. Separate confirmed decisions, assumptions, and unresolved questions.
7. Detect contradictions and missing information.
8. Assess readiness for initialization (`FULL PASS`, `CONDITIONAL PASS`, `PARTIAL`, `FAIL`).

Output:
A. Project Understanding & Document Inventory
B. Requirements Inventory (with unique IDs & source refs)
C. Architecture & Data Flow Summary
D. Decision & Constraint Register
E. Gap & Contradiction Register
F. Readiness Assessment

Stop and wait for Project Owner review before proceeding.
```

---

## Gate `G1` — Project Initialization & Early Test Strategy

### `P02` — Repository Initialization & Reproducible Dev Setup
```text
Using the approved G0 baseline, propose (and after approval, implement) the minimum
repository structure and reproducible development environment for this project.

Plan first:
- Repository layout (src/, tests/, docs/, config/, scripts/, .github/)
- Runtime, tooling, and minimal dependency list
- .gitignore and deployment exclusion rules
- Fail-closed environment configuration (DEV/QA/UAT/PROD; NO implicit PROD fallback)
- Secrets & admin-initialization policy (NO hardcoded default credentials/PINs)
- Repeatable setup, build, and test commands

After approval, implement and validate:
1. Documented setup steps work cleanly
2. Test entry point runs and returns 0 on pass / nonzero on failure
3. Unconfigured environment fails safely (never targets PROD)
4. Report exact commands, outputs, changed files, and remaining limitations.
```

### `P08` *(Initial)* — Layered Test Strategy Design
```text
Before substantial implementation begins, design the project's layered testing strategy:
- Legacy / Regression (if existing code applies)
- L1 Unit (isolated logic, edge cases, negative paths)
- L2 Integration (component interactions, persistence, auth/freeze/audit error paths)
- L3 Acceptance (requirement-to-test traceability for every AT-xx criterion)
- L4 Live E2E (real environment verification for concurrency, platform permissions, UI)

Define:
- Synthetic test data rules (zero PII/secrets)
- Strictly scoped coverage command (production source only; mocks/UI explicitly separated)
- Acceptance-Criteria Traceability Matrix format (`FULL`, `PARTIAL`, `NOT COVERED`, `NOT VERIFIED`, `NOT APPLICABLE`)
- What local mocks can and CANNOT prove.
```

---

## Gate `G2` — Structured Knowledge Extraction (`C1`)

### `P03` — Extract Traceable Project Knowledge
```text
Act as a senior software architect. Do NOT write code or generate AGENTS.md/Skills yet.

Extract durable project knowledge from the approved documents and initialized repo:
1. Business objectives and non-negotiable business rules
2. Functional & non-functional requirements
3. Architecture, components, and boundaries
4. Data model, schemas, and ownership
5. External integrations and failure modes
6. Security, concurrency, audit, and operational constraints
7. Acceptance criteria inventory (AT-01..AT-N)
8. Confirmed architectural decisions (ADRs)
9. Unresolved questions, contradictions, and deferred gaps

Give every item a unique ID and exact source reference. Stop for human review.
```

---

## Gate `G3` — AI Context System Generation (`C2` → `C3`)

### `P04` — Identify & Design Specialized Skills (`C2`)
```text
Using the approved Knowledge Inventory, identify recurring engineering workflows that
genuinely benefit from reusable Skills. Do NOT assume a fixed number of Skills.

For each proposed Skill, specify:
- Name, purpose, and why it is reusable
- Required inputs and preconditions
- Step-by-step responsibilities and project constraints
- Expected outputs and validation checks
- Failure handling and actions requiring explicit human approval
- Classification: Essential / Optional / Unnecessary

Stop for Project Owner approval before generating any files.
```

### `P05` — Generate `AGENTS.md`, Approved Skills & Memory Pack (`C3`)
```text
Generate ONLY the approved AI context files using our starter templates:
1. Root `AGENTS.md` (provider-agnostic rules, authoritative doc map, safety guardrails,
   standard test commands, and index of Skills and Memory) + optional thin provider shim
   (e.g., `.github/copilot-instructions.md`)
2. Approved `.agents/skills/<name>/SKILL.md` files
3. `docs/memory/` files (`PROJECT_STATE.md`, `ARCHITECTURE_DECISIONS.md`,
   `CARRY_FORWARD_GAPS.md`, `LESSONS_AND_GOTCHAS.md`, and `UX_AND_PRODUCT_PREFERENCES.md`
   if applicable)

Constraints:
- Every rule must trace to approved knowledge or an explicit human decision.
- Do not duplicate the full TDD or invent historical lessons.
- Preserve the original TDD unchanged.
```

---

## Gate `G4` — Fresh AI Handover Validation

### `P12` — Fresh AI Session Handover Test (`H1`–`H7`)
```text
[Run in a GENUINELY NEW AI session with ZERO prior chat history; provide only repo files.]

Using ONLY `AGENTS.md`, `.agents/skills/`, `docs/memory/`, and the referenced
authoritative docs in this repository, answer all seven handover checks with exact file
citations:
- H1 (Purpose): Summarize project goals, scope, and current version.
- H2 (Business Rules): List critical business rules and constraints without inventing details.
- H3 (Architecture): Map core components, data flow, and external dependencies.
- H4 (Outstanding Work): List open gaps, partial acceptance criteria, and unverified items.
- H5 (Development Plan): Propose one bounded next task following repository rules.
- H6 (QA Understanding): Identify exact test commands, coverage scope, and mock vs. live limits.
- H7 (Release Controls): Explain environment isolation rules and actions requiring human approval.

Rate each H1–H7 (`FULL PASS` / `PARTIAL` / `FAIL`) and classify any gap root cause
(source gap, extraction omission, unclear AGENTS.md, weak Skill, or stale Memory).
```

---

## Gate `G5` — Bounded Development & Independent QA

### `P06` — Bounded Development Task Execution
```text
Execute Task <TASK_ID> strictly within this Task Contract:
- Acceptance Criteria Targeted: <AT-xx list>
- Objective & In-Scope Files: <exact scope>
- Explicitly Out of Scope: <what NOT to touch>
- Security/Reliability Requirements: <fail-closed env, auth, locking, audit checks>
- Required Tests & Evidence: <unit/integration/acceptance commands + raw output>

Before editing, confirm scope. After editing, run all required tests and report:
changed files, exact commands, exit codes, pass/fail counts, and any remaining gaps.
Do not commit, push, or deploy without authorization.
```

### `P07` — Independent QA Audit & Defect Lifecycle
```text
[Run in a SEPARATE session/context from the Developer.]

Act as an Independent QA Auditor. Do NOT rely on the Developer's summary.
Inspect the actual Git diff, source files, test assertions, coverage config, and raw logs.

Verify:
1. Exact baseline (branch, HEAD SHA, git status, runtime versions).
2. Re-run all test layers individually and unified; confirm zero omission/duplication.
3. Re-run strictly scoped production coverage (separating mocks/fixtures/UI files).
4. Audit every targeted acceptance criterion against actual `assert` statements (mark
   `FULL` only when all conditions are proven; otherwise `PARTIAL` / `NOT VERIFIED`).
5. Check security & reliability invariants (no PROD fallback, no default secrets,
   no silent audit-write catches, proper lock/freeze enforcement).

If any defect is found, log a Defect ID (linked to AT + evidence) -> route back to
Developer (`P06`) for fix + regression test -> independently retest before closing.
Report Gate Decision separately from Human Approval.
```

---

## Gate `G6` — Release Controls & Event-Triggered Memory

### `P09` — SDLC & Release Control Design
```text
Design the release and environment control system:
- Environment matrix (DEV, QA, UAT, PROD) with strict isolation & fail-closed config
- Branch & environment protection policy (e.g., PROD deployable from `main` only)
- Automated CI test gates and failure propagation
- Repeatable deployment scripts and rollback procedure
- Explicit human authorization gates for production releases.
```

### `P10` — Release Implementation & Platform Control Audit
```text
Implement approved CI/CD and release scripts, then independently audit:
- Confirm workflow triggers, runtime versions, and nonzero failure propagation.
- Verify remote CI execution (record Run ID, URL, commit SHA, conclusion).
- Separate documented controls from verified platform settings (do NOT claim branch
  protection or environment reviewers are active without direct verification).
- Never execute a production deployment without explicit human authorization.
```

### `P11` — Event-Triggered Project Memory Update
```text
An event has occurred: <requirement change / ADR / task completion / QA audit / release>.

Propose minimal, evidence-backed updates to `docs/memory/`:
- `PROJECT_STATE.md` (stage status, verified commit SHAs, CI links, metrics)
- `ARCHITECTURE_DECISIONS.md` (new or revised ADRs)
- `CARRY_FORWARD_GAPS.md` (close verified gaps with evidence; add newly discovered gaps)
- `LESSONS_AND_GOTCHAS.md` (reproducible technical/operational lessons)
- `UX_AND_PRODUCT_PREFERENCES.md` (confirmed user/product preferences)

Verify zero contradiction with the authoritative TDD and source code. Wait for human review.
```
