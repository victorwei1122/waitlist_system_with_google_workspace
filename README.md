# MGSA Pickup Soccer — Registration & Balanced Team System

A zero-cost, mobile-first weekly soccer registration, FIFO waitlist, and skill-balanced team splitting Web App powered by **Google Apps Script (`HtmlService`)** and **Google Sheets**.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| **[`ARCHITECTURE.md`](ARCHITECTURE.md)** | High-level visual system architecture (GitHub-native Mermaid diagrams: topology, weekly state machine, transaction sequence, Snake Draft flow, and ER data model). |
| **[`TDD_V1.6.7.md`](TDD_V1.6.7.md)** | Complete Technical Design Document (V1.6.7 baseline: requirements, business rules, concurrency, user cases, and acceptance criteria AT-01–AT-44). |
| **[`LINKS_AND_SYSTEM_GUIDE.md`](LINKS_AND_SYSTEM_GUIDE.md)** | Master index of live player-facing URLs, admin-only backend links, and operational rules. |
| **[`SHEET_LAYOUT.md`](SHEET_LAYOUT.md)** | Worksheet column schemas for `Player Database Master` and `MGSA Pickup Master`. |
| **[`QUICKSTART_GUIDE.md`](QUICKSTART_GUIDE.md)** | Co-admin deployment and maintenance guide. |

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

*(See **[`ARCHITECTURE.md`](ARCHITECTURE.md)** for detailed lifecycle, sequence, Snake Draft, and ER diagrams.)*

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
node --test tests/code.test.js
```
