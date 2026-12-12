# <PROJECT_NAME> — Architecture, Tech-Stack & TCO Trade-Off Matrix (`Gate G-1A`)

> **Vendor-Neutral Rule:** Compare 2–3 genuinely distinct options across competing tech stacks and service providers strictly on requirements fit, Total Cost of Ownership (TCO), operational simplicity, and exit portability.

---

## 1. Candidate Options Overview

| Dimension | Option A: `<e.g., Lean Managed / Serverless>` | Option B: `<e.g., Portable Mainstream Full-Stack>` | Option C: `<e.g., High-Scale / Custom>` |
| :--- | :--- | :--- | :--- |
| **Frontend** | `<framework / platform>` | `<framework / platform>` | `<framework / platform>` |
| **Backend / Compute** | `<runtime / provider>` | `<runtime / provider>` | `<runtime / provider>` |
| **Database / Storage** | `<DB / provider>` | `<DB / provider>` | `<DB / provider>` |
| **Auth & Permissions** | `<auth approach / provider>` | `<auth approach / provider>` | `<auth approach / provider>` |
| **3rd-Party / AI APIs** | `<best-fit provider(s)>` | `<best-fit provider(s)>` | `<best-fit provider(s)>` |
| **Hosting & CI/CD** | `<provider>` | `<provider>` | `<provider>` |

---

## 2. Financial & 3-Tier TCO Comparison ("The Money Factor")

| Cost Horizon / Metric | Option A | Option B | Option C |
| :--- | :--- | :--- | :--- |
| **MVP Build Effort (Time / Complexity)** | `<days/weeks>` | `<days/weeks>` | `<days/weeks>` |
| **Tier 1 — Launch MVP (`<e.g., 100 users / mo>`)** | `$\<X> / mo` | `$\<Y> / mo` | `$\<Z> / mo` |
| **Tier 2 — 10x Growth (`<e.g., 1,000–10,000 users / mo>`)** | `$\<X> / mo` | `$\<Y> / mo` | `$\<Z> / mo` |
| **Tier 3 — 100x Scale (`<e.g., 100,000+ users / mo>`)** | `$\<X> / mo` | `$\<Y> / mo` | `$\<Z> / mo` |
| **Marginal Unit Cost (`$ per active user or 1k txns`)** | `$\<unit>` | `$\<unit>` | `$\<unit>` |
| **Ongoing Ops / Maintenance Burden (hrs/mo)** | `<hrs/mo>` | `<hrs/mo>` | `<hrs/mo>` |
| **Hidden Pricing Cliffs & Quota Limits** | `<free-tier cliffs, per-seat, egress, MAU, token burn>` | `<cliffs>` | `<cliffs>` |

---

## 3. Functional, NFR & Portability Scorecard (`1–5`)

| Criterion | Weight | Option A | Option B | Option C | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Functional Fit (MVP Scope)** | High | `/5` | `/5` | `/5` | |
| **Concurrency & Data Integrity** | High | `/5` | `/5` | `/5` | |
| **Latency & Mobile/UX Performance** | High | `/5` | `/5` | `/5` | |
| **Security, Compliance & Auditability** | High | `/5` | `/5` | `/5` | |
| **TCO & Unit-Economics Fit** | High | `/5` | `/5` | `/5` | |
| **Local Testability & CI Speed** | Med | `/5` | `/5` | `/5` | |
| **Vendor Lock-In / Exit Portability** | Med | `/5` | `/5` | `/5` | |

---

## 4. Recommendation & Human Decision Record

- **Recommended Option:** `<Option X>`
- **Why It Is Superior for This Project:** `<concise evidence-backed rationale>`
- **When NOT to Choose `<Option X>`:** `<explicit conditions under which Option Y/Z becomes better>`
- **Project Owner Decision (`Approved` / `Modified`):** `<Pending Human Selection>`
