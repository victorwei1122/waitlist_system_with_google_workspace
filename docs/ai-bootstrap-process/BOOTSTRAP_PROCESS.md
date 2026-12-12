# AI Software Project Bootstrap Process — End-to-End Methodology (`G0`–`G6`)

> **Design Principle:** Build a repeatable engineering system that **any human developer or AI provider** can understand, verify, and safely continue—starting solely from a Technical Design Document (TDD).

---

## 1. Roles & Separation of Concerns

| Role | Responsibility |
| :--- | :--- |
| **Project Owner (Human)** | Supplies authoritative source docs, resolves business ambiguities, approves gate transitions, and authorizes all high-risk actions (push, merge, production deploy). |
| **AI Architect** | Runs discovery (`G0`), extracts traceable knowledge (`G2`), designs `AGENTS.md`/Skills/Memory (`G3`), and proposes release architecture (`G6`). |
| **AI Developer** | Initializes repository (`G1`), implements bounded Task Contracts (`G5`), writes regression tests, and supplies reproducible execution evidence. |
| **Independent AI Auditor (QA)** | Works in a **separate session/context** with independent criteria; inspects actual code, assertions, raw logs, and coverage directly—never trusts Developer summaries alone. |

---

## 2. End-to-End Lifecycle & Feedback Loops

```text
[P00 — Persistent Evidence, Traceability & Fail-Closed Security Rules]
  │
  ▼
[G0 / P01] Input Readiness & Discovery ──► (Human Gate: confirm facts & gaps)
  │
  ▼
[G1 / P02] Project Initialization + Early Test Strategy (Initial P08)
  │         └─ Clean-clone reproducible setup + fail-closed env config
  ▼
[G2 / P03] Knowledge Extraction (C1) ──► (Human Gate: validate knowledge)
  │
  ▼
[G3 / P04→P05] Skill Design (C2) ──► (Human Approval) ──► Context Generation (C3)
  │             └─ AGENTS.md + approved .agents/skills/ + docs/memory/
  ▼
[G4 / P12] Fresh AI Handover Test (H1–H7, zero prior chat history)
  │          ├─ PASS ──► Ready for Development
  │          └─ FAIL/PARTIAL ──► Fix root cause in G2/G3 & retest
  ▼
[G5 / P06→P07] Bounded Dev Task ──► Independent QA Audit
  │             ├─ PASS ──► Next Task / Release Prep
  │             └─ FAIL ──► Defect ID ─► P06 Fix + Regression Test ─► P07 Retest
  ▼
[G6 / P09→P10→P11] Release Controls & Audit ──► Human Release Approval ──► Deploy
  │
  └─► Event-Triggered Memory Maintenance (P11) loops back on every major milestone
```

---

## 3. Seven Acceptance Gates (`G0` – `G6`)

| Gate | Prompts | Focus | Mandatory Outputs | Human Gate |
| :---: | :---: | :--- | :--- | :--- |
| **G0** | `P00`, `P01` | **Input Readiness** | Document Inventory, Project Understanding, Requirements Inventory, Gap/Contradiction Register, Readiness Assessment. | Confirm facts; resolve or defer ambiguities. |
| **G1** | `P02`, `P08` (init) | **Project Initialization** | Repo structure, runtime/deps, `.gitignore`, fail-closed env configs, secrets policy, baseline test runner & layered test strategy. | Approve minimal setup; verify clean-clone run. |
| **G2** | `P03` | **Knowledge Extraction** | Traceable Project Knowledge Inventory (IDs + source refs), Architecture & Data Map, Business Rules, Decision/Constraint Register. | Validate accuracy before designing Skills. |
| **G3** | `P04`, `P05` | **AI Context Generation** | `AGENTS.md`, approved `.agents/skills/*/SKILL.md`, starter `docs/memory/*.md`, source traceability check. | Approve proposed Skills first, then generated files. |
| **G4** | `P12` | **Fresh AI Handover** | Independent handover audit (`H1`–`H7`) from a fresh session/provider with zero prior chat context. | Confirm handover passes or route fixes to `G2`/`G3`. |
| **G5** | `P06`, `P07` | **Dev & Independent QA** | Bounded Task Contracts, source diffs, raw test logs, strictly scoped coverage, AT traceability matrix, Defect Register. | Review QA report; approve fixes/waivers. |
| **G6** | `P09`, `P10`, `P11` | **Release & Memory** | Environment isolation spec, CI/CD checks, verified platform protections, rollback plan, release evidence, updated `docs/memory/`. | Explicit human authorization for any prod release. |

---

## 4. Non-Negotiable Engineering Guardrails (Lessons Baked In)

These guardrails prevent the most common AI-generated production failures:

1. **Fail-Closed Environment Configuration (No Implicit `PROD` Fallback):**
   - Never default an unconfigured or local environment to `PROD`, production IDs, or production URLs.
   - Require explicit environment selection and fail safely if configuration is missing.
2. **No Hardcoded Default Secrets or Passcodes:**
   - Never ship fallback default passwords, API keys, or admin PINs in source code. Require explicit initialization and reject privileged operations until initialized.
3. **Reliable, Non-Silent Audit Logging:**
   - Never swallow audit-log write failures in silent `catch` blocks. Surface write failures, define failure policy for critical mutations, and serialize concurrent audit appends.
4. **Explicit Concurrency & Freeze Boundaries:**
   - Document which operations mutate shared state, enforce locks/transactions consistently across all mutating endpoints (including admin endpoints), and assert persistence-before-unlock ordering where required.
5. **Honest Test & Coverage Discipline:**
   - Maintain a 5-layer test pyramid (`Legacy`, `L1 Unit`, `L2 Integration`, `L3 Acceptance`, `L4 Live E2E`).
   - **Never** treat coverage percentage as equivalent to acceptance-criteria coverage; maintain an explicit Requirement-to-Test Traceability Matrix (`AT-xx`).
   - **Never** combine mock/fixture coverage with production source coverage, and always disclose uninstrumented files (e.g., HTML templates, manifests).
   - **Never** treat single-threaded local mocks as proof of real cloud concurrency or platform security controls.
6. **Evidence Classification Discipline:**
   - Label every claim as `Observed`, `First-hand`, `Inferred`, `Recommended`, or `Unknown`.
   - A documented control (e.g., branch protection) is **not** proof the platform setting is enabled—verify platform settings separately.
7. **Event-Triggered Memory Maintenance:**
   - Update `docs/memory/` whenever requirements, ADRs, major tasks, QA defects, UX preferences, or releases change—never let Memory drift into a conflicting second spec.

---

## 5. Standard Status Vocabularies

- **Gate & QA Decision Status:**
  - `FULL PASS` — All mandatory conditions verified with direct evidence.
  - `CONDITIONAL PASS` — Core scope passes; documented limitations remain under stated conditions.
  - `PARTIAL` — Some required work is complete; gate not yet satisfied.
  - `FAIL` — One or more mandatory conditions failed (triggers Defect Lifecycle).
  - `NOT VERIFIED` — Insufficient evidence to confirm.
  - `NOT APPLICABLE` — Condition does not apply (rationale recorded).
- **Acceptance-Criteria Traceability Status:** `FULL` | `PARTIAL` | `NOT COVERED` | `NOT VERIFIED` | `NOT APPLICABLE`.
- **Separation Rule:** AI-reported status and Human Project Owner approval are always recorded separately.
