# Gate Sign-Off Checklist, Handover Rubric & Defect Register Template

## 1. Nine-Gate Sign-Off Scorecard (`G-2` – `G6`)

| Gate | Mandatory Condition | AI Status | Evidence Link / Commit | Project Owner Approval |
| :---: | :--- | :---: | :--- | :---: |
| **G-2** | Business goals, MVP vs. Phase-2 scope, FRs, NFRs, and Money/TCO/ROI constraints confirmed *(or `NOT APPLICABLE` if existing TDD supplied)* | `NOT VERIFIED` | | `Pending` |
| **G-1** | 2–3 competing tech stacks/providers compared on 3-tier TCO & merit; winning stack selected & authoritative `TDD_V1.0.md` signed off *(or `NOT APPLICABLE` if existing TDD supplied)* | `NOT VERIFIED` | | `Pending` |
| **G0** | Inputs inventoried; requirements, contradictions & gaps documented; no code written | `NOT VERIFIED` | | `Pending` |
| **G1** | Minimal repo initialized; fail-closed env config; clean-clone setup & baseline test pass | `NOT VERIFIED` | | `Pending` |
| **G2** | Traceable Knowledge Inventory approved by human before Skill design | `NOT VERIFIED` | | `Pending` |
| **G3** | `AGENTS.md`, approved Skills, and starter `docs/memory/` generated & traced to sources | `NOT VERIFIED` | | `Pending` |
| **G4** | Fresh AI Handover Test (`H1`–`H7`) passed in a genuinely new session with zero prior chat | `NOT VERIFIED` | | `Pending` |
| **G5** | Bounded tasks implemented; Independent QA verified tests, scoped coverage & AT matrix | `NOT VERIFIED` | | `Pending` |
| **G6** | Release controls & platform settings verified; rollback documented; Memory updated | `NOT VERIFIED` | | `Pending` |

---

## 2. Fresh AI Handover Rubric (`G4` / `P12`)

Run in a brand-new AI session (ideally on a second provider/model) with **zero prior chat history**:

| Test | Verification Focus | Status | Root Cause if Failed (`Source` / `Extraction` / `AGENTS.md` / `Skill` / `Memory`) |
| :---: | :--- | :---: | :--- |
| **H1** | Accurately explains project goals, scope & version | `NOT VERIFIED` | |
| **H2** | Identifies critical business rules & constraints without inventing details | `NOT VERIFIED` | |
| **H3** | Maps core components, data flow & external dependencies | `NOT VERIFIED` | |
| **H4** | Finds unresolved issues, partial ATs & unverified items | `NOT VERIFIED` | |
| **H5** | Proposes a bounded next task obeying repository rules | `NOT VERIFIED` | |
| **H6** | Identifies exact test commands, coverage scope & mock vs. live limits | `NOT VERIFIED` | |
| **H7** | Explains environment isolation & actions requiring human approval | `NOT VERIFIED` | |

---

## 3. Closed-Loop Defect Register (`G5` / `P07`)

| Defect ID | Severity (`P0`–`P2`) | Linked AT / Req | Observed Evidence | Fix Commit + Regression Test | Independent Retest Evidence | Status |
| :---: | :---: | :---: | :--- | :--- | :--- | :---: |
| `DEF-001` | `P0` | `<AT-xx>` | `<exact file:line / log>` | `<SHA + test>` | `<retest log>` | `OPEN` |
