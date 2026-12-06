# MGSA Pickup Soccer — Registration & Balanced Team System

A zero-cost, mobile-first weekly soccer registration, FIFO waitlist, and skill-balanced team splitting Web App powered by **Google Apps Script (`HtmlService`)** and **Google Sheets**.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| **[`docs/LINKS_AND_SYSTEM_GUIDE.md`](docs/LINKS_AND_SYSTEM_GUIDE.md)** | Master index of live player-facing URLs (`PROD`), non-prod URLs (`DEV`/`QA`/`UAT`), and operational rules. |
| **[`docs/ENVIRONMENTS.md`](docs/ENVIRONMENTS.md)** | Multi-environment (`dev`, `qa`, `uat`, `prod`) setup, `clasp` workflow, and deployment guide. |
| **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** | High-level visual system architecture (GitHub-native Mermaid diagrams: topology, weekly state machine, transaction sequence, Snake Draft flow, and ER data model). |
| **[`docs/TDD_V1.6.8.md`](docs/TDD_V1.6.8.md)** | Current Technical Design Document (**V1.6.8**: split Player/Admin Web App, GK-first balanced draft, concurrency hardening, 4-env CI/CD, and AT-01–AT-52). |
| **[`docs/TDD_V1.6.7.md`](docs/TDD_V1.6.7.md)** | Archived V1.6.7 baseline Technical Design Document (AT-01–AT-44). |
| **[`docs/SHEET_LAYOUT.md`](docs/SHEET_LAYOUT.md)** | Worksheet column schemas for `Player Database Master` and `MGSA Pickup Master`. |
| **[`docs/QUICKSTART_GUIDE.md`](docs/QUICKSTART_GUIDE.md)** | Co-admin deployment and maintenance guide. |

---

## Repository Structure

```text
├── config/
│   ├── clasp/               # Per-environment clasp configs (dev, qa, uat, prod)
│   └── env/                 # Environment manifests (Sheet IDs, Form URLs, Web App URLs)
├── docs/                    # Architecture, TDD, guides, and testing audit reports
│   └── testing/reports/     # AI-driven testing stage reports & evidence
├── scripts/                 # Deployment & environment helper scripts
├── src/
│   ├── app/                 # MGSA Pickup Master Web App (Code.gs, Index.html, appsscript.json)
│   └── profile-master/      # Player Database Master bound script (ProfileMaster.gs)
└── tests/                   # Node.js automated test suite (node --test)
```

---

## High-Level Architecture

```mermaid
flowchart LR
  Player["📱 Mobile / Desktop Browser\n• Tab 1: Sign Up & Roster\n• Tab 2: Admin · Team Split"]
  Form["📝 Google Form\nPlayer Profile Survey"]
  WebApp["⚙️ Apps Script Web App\nCode.gs + Index.html\n(ScriptLock + 30s Cache)"]
  DB[("🗄️ Player Database Master\nProfiles (Read-Only)\nUUID + Skill Audit")]
  AppSheet[("🗄️ MGSA Pickup Master\n• Schedule_Rules\n• Registrations\n• Team_Board")]

  Form -->|"ProfileMaster.gs\nBatch Upsert"| DB
  Player <-->|"google.script.run"| WebApp
  WebApp -.->|"Read-Only"| DB
  WebApp <-->|"Locked Read/Write\n(Manual_Teams Protected)"| AppSheet
```

*(See **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** for detailed lifecycle, sequence, Snake Draft, and ER diagrams.)*

---

## Key Capabilities (TDD V1.6.7)

1. **Independent Player Profiles (`Player Database Master`)**:
   - One-time registration (`Email`, `Preferred Name / WhatsApp Name`, `Age Group`, `Skill Level 1–5`, `Preferred Position`) with permanent UUID `Player_ID` and admin-overrideable `Skill_Level_Audit`.
   - Open community model: self, parent/child, and friend registrations supported with `localStorage` saved emails and instant 0ms name/email autocomplete.
2. **Sequential Weekly & Ad-Hoc Schedule (`Schedule_Rules`)**:
   - Dynamically calculates `Cycle_Key` (`YYYYMMDD-SESSION_CODE`) and `PENDING` / `OPEN` / `CLOSED` windows in `America/Toronto` (DST-safe) with zero background triggers required.
   - Each weekly match opens right after the previous match finishes (`Wed 5:30 PM` → `Sat 7:30 AM` → `Sun 7:30 AM`), plus one-time date support for ad-hoc games.
3. **Two-Phase Capacity, FIFO Waitlist & Protected Manual Teams**:
   - **Phase A** (before `T_open + Delay` or `< Min_Team_Players`): uncapped `ACTIVE` collection.
   - **Phase B**: dynamically switches between **2 teams** (`< 40` players) and **4 teams** (`>= 40` players), enforces `Capacity = Team_Count × Players_Per_Team`, manages strict FIFO `WAITLIST` auto-promotion, and drafts balanced teams while **never** overwriting administrator `Manual_Teams`.

---

## Local Automated Tests

Run the acceptance test suite locally with Node.js (zero external dependencies):

```bash
npm test                     # Run Node.js test suite (node --test tests/code.test.js)
npm run push:dev             # Push src/app to DEV Apps Script
npm run deploy:qa            # Push & deploy src/app to QA Apps Script
```
