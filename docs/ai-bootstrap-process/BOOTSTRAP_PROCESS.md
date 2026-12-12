# AI Business-to-Production Bootstrap Process — End-to-End Methodology (`G-2`–`G6`)

> **Design Principle:** Go from **raw business use case → meritocratic stack/provider & TCO selection → authoritative TDD → verified production-ready software** in a structured, vendor-neutral system that **any human developer or AI provider** can understand, verify, and safely continue.

---

## 1. Roles & Separation of Concerns

| Role | Responsibility |
| :--- | :--- |
| **Project Owner / Stakeholder (Human)** | Explains the business problem, budget, and timeline; resolves business trade-offs; chooses the winning architecture option; approves gate transitions and all high-risk actions (spend, push, merge, prod deploy). |
| **AI Business Consultant & FinOps Analyst** | Elicits business goals, Functional (`FR`), Non-Functional (`NFR`), and Financial/TCO/ROI (`FIN`) requirements (`G-2`); challenges scope creep; models 3-tier unit economics & TCO (`G-1A`). |
| **AI Principal Solution Architect** | Compares competing tech stacks & service providers without bias (`G-1A`), co-authors `docs/TDD_V1.0.md` (`G-1B`), extracts traceable knowledge (`G2`), designs `AGENTS.md`/Skills/Memory (`G3`), and designs release/cost controls (`G6`). |
| **AI Developer** | Initializes the stack-appropriate repository (`G1`), implements bounded Task Contracts (`G5`), writes layered automated tests, and supplies reproducible execution evidence. |
| **Independent AI Auditor (QA)** | Works in a **separate session/context** with independent criteria; inspects actual code, assertions, raw logs, coverage, security, and cost guardrails directly—never trusts Developer summaries alone. |

---

## 2. End-to-End Lifecycle & Feedback Loops

```text
[P00 — Persistent Evidence, Vendor-Neutral Meritocracy, FinOps & Fail-Closed Security Rules]
  │
  ▼  (Entry A: Raw Business Idea / Use Case)
[G-2 / P-02] Business, FR, NFR & Money/ROI Discovery Interview
  │          └─► (Human Gate: confirm Discovery & Budget Brief)
  ▼
[G-1 / P-01] Meritocratic Stack/Provider & 3-Tier TCO Matrix (G-1A)
  │          └─► (Human Decision: select superior stack & providers)
  │          └─► Co-Author Authoritative TDD_V1.0.md with AT-01..AT-N (G-1B)
  │          └─► (Human Sign-Off: freeze TDD baseline)
  ▼  (Entry B: Existing Approved TDD joins here)
[G0 / P01] Input Readiness & Spec Audit ──► (Human Gate: confirm facts & gaps)
  │
  ▼
[G1 / P02] Stack-Appropriate Repo Init + Early Test Strategy (Initial P08)
  │         └─ Clean-clone reproducible setup + fail-closed env & cost guardrails
  ▼
[G2 / P03] Knowledge Extraction (C1) ──► (Human Gate: validate knowledge)
  │
  ▼
[G3 / P04→P05] Skill Design (C2) ──► (Human Approval) ──► Context Generation (C3)
  │             └─ AGENTS.md + stack-tailored .agents/skills/ + docs/memory/
  ▼
[G4 / P12] Fresh AI Handover Test (H1–H7, zero prior chat history)
  │          ├─ PASS ──► Ready for Development
  │          └─ FAIL/PARTIAL ──► Fix root cause in G2/G3 & retest
  ▼
[G5 / P06→P07] Bounded Dev Task ──► Independent QA Audit
  │             ├─ PASS ──► Next Task / Release Prep
  │             └─ FAIL ──► Defect ID ─► P06 Fix + Regression Test ─► P07 Retest
  ▼
[G6 / P09→P10→P11] Release & FinOps Controls Audit ──► Human Release Approval ──► Deploy
  │
  └─► Event-Triggered Memory Maintenance (P11) loops back on every major milestone
```

---

## 3. Nine Acceptance Gates (`G-2` – `G6`)

| Gate | Prompts | Focus | Mandatory Outputs | Human Gate |
| :---: | :---: | :--- | :--- | :--- |
| **G-2** | `P00`, `P-02` | **Business, FR/NFR & Money Discovery** | Problem & ROI Brief, MVP vs. Phase-2 Scope, `FR` list, `NFR` targets (scale, latency, compliance, mobile), Budget & Unit-Economics Constraints. | Confirm business priorities, NFRs, and budget ceilings. |
| **G-1** | `P-01` | **Stack/TCO Matrix & TDD Authoring** | 2–3 competing Stack/Provider Options with 3-Tier TCO Matrix (`G-1A`) → Authoritative `docs/TDD_V1.0.md` with `AT-01..AT-N` (`G-1B`). | Pick winning stack/providers (`G-1A`), then sign off TDD (`G-1B`). |
| **G0** | `P01` | **Input Readiness** | Document Inventory, Requirements Inventory, Gap/Contradiction Register, Readiness Assessment. | Confirm baseline facts; resolve or defer ambiguities. |
| **G1** | `P02`, `P08` (init) | **Project Initialization** | Stack-appropriate repo layout, runtime/deps, `.gitignore`, fail-closed env configs, secrets & cost-cap policy, baseline test runner & 5-layer test strategy. | Approve minimal setup; verify clean-clone run. |
| **G2** | `P03` | **Knowledge Extraction** | Traceable Project Knowledge Inventory (IDs + source refs), Architecture & Data Map, Business Rules, FinOps/Security Constraints, ADR Register. | Validate accuracy before designing Skills. |
| **G3** | `P04`, `P05` | **AI Context Generation** | `AGENTS.md`, approved stack-specific `.agents/skills/*/SKILL.md`, starter `docs/memory/*.md`, source traceability check. | Approve proposed Skills first, then generated files. |
| **G4** | `P12` | **Fresh AI Handover** | Independent handover audit (`H1`–`H7`) from a fresh session/provider with zero prior chat context. | Confirm handover passes or route fixes to `G2`/`G3`. |
| **G5** | `P06`, `P07` | **Dev & Independent QA** | Bounded Task Contracts, source diffs, raw test logs, strictly scoped coverage, AT traceability matrix, Defect Register. | Review QA report; approve fixes/waivers. |
| **G6** | `P09`, `P10`, `P11` | **Release, FinOps & Memory** | Environment isolation spec, CI/CD checks, verified platform & billing protections, rollback plan, release evidence, updated `docs/memory/`. | Explicit human authorization for any prod spend/release. |

---

## 4. Non-Negotiable Consulting & Engineering Guardrails

1. **Meritocratic Tech-Stack & Service-Provider Selection (Zero Lock-In Bias):**
   - Evaluate candidates purely on requirements fit, TCO, operational simplicity, performance, security, and exit portability.
   - Always present at least **2–3 genuinely distinct options** (e.g., managed serverless/PaaS vs. mainstream open-source full-stack vs. specialized/enterprise) with explicit **when-to-choose / when-to-avoid** trade-offs.
2. **First-Class Financial & TCO Discipline ("The Money Factor"):**
   - Quantify **Build Cost (time/complexity)** + **Monthly Run Cost** at **MVP (1x)**, **Growth (10x)**, and **Scale (100x)**.
   - Expose hidden pricing cliffs (per-seat licenses, MAU auth tiers, database IOPS/egress, serverless cold-start/execution spikes, LLM token burn, SMS/email fees, and human DevOps maintenance hours).
   - Bake hard **cost guardrails** (rate limits, quotas, caching, billing alerts, circuit breakers) into the TDD and `G6` release checklist.
3. **Fail-Closed Environment Configuration (No Implicit `PROD` Fallback):**
   - Never default an unconfigured or local environment to `PROD`, production IDs, or paid production APIs.
4. **No Hardcoded Default Secrets or Passcodes:**
   - Never ship fallback default passwords, API keys, or admin PINs in source code. Require explicit initialization and reject privileged operations until initialized.
5. **Reliable, Non-Silent Audit Logging:**
   - Never swallow audit-log write failures in silent `catch` blocks. Surface write failures, define failure policy for critical mutations, and serialize concurrent audit appends.
6. **Honest Test & Coverage Discipline:**
   - Maintain a 5-layer test pyramid (`Legacy`, `L1 Unit`, `L2 Integration`, `L3 Acceptance`, `L4 Live E2E`) appropriate to the chosen tech stack.
   - Never equate code coverage `%` with requirement coverage; maintain an explicit `AT-xx` Traceability Matrix.
   - Never merge mock/fixture coverage into production coverage, and never claim single-threaded local mocks prove live distributed concurrency.
7. **Evidence Classification & Platform Verification:**
   - Label claims as `Observed`, `First-hand`, `Inferred`, `Recommended`, or `Unknown`.
   - Verify platform settings (branch protection, IAM roles, billing alerts) separately from markdown docs.

---

## 5. Standard Status Vocabularies

- **Gate & QA Decision Status:** `FULL PASS` | `CONDITIONAL PASS` | `PARTIAL` | `FAIL` | `NOT VERIFIED` | `NOT APPLICABLE`.
- **Acceptance-Criteria Traceability Status:** `FULL` | `PARTIAL` | `NOT COVERED` | `NOT VERIFIED` | `NOT APPLICABLE`.
- **Separation Rule:** AI-reported status and Human Project Owner approval are always recorded separately.
