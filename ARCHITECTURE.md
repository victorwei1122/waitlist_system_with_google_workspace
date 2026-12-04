# System Architecture Overview

> **Design Baseline:** [TDD V1.6.7](TDD_V1.6.7.md) · **Live Links & Operations:** [LINKS_AND_SYSTEM_GUIDE.md](LINKS_AND_SYSTEM_GUIDE.md)

This document provides a visual, high-level architectural overview of the **MGSA Pickup Soccer Registration & Team Balancing System** using GitHub-native Mermaid diagrams (automatically rendered with zoom/pan and light/dark theme support on GitHub).

---

## 1. High-Level System Topology & Data Boundaries

The system runs entirely serverless at zero hosting cost using **Google Apps Script HTML Service** and **two decoupled Google Sheets workbooks**. Strict write boundaries guarantee that automatic team generation can never overwrite administrator-curated lineups or player skill audits.

```mermaid
flowchart TB
  subgraph Client["📱 Mobile / Desktop Browser (No Login Required)"]
    Tab1["⚽ Tab 1: Sign Up & Roster\n(Hero Info → Register/Cancel → Live Roster)"]
    Tab2["🛡️ Tab 2: Admin · Team Split\n(Auto Teams vs. Manual Teams)"]
    LS[("Browser localStorage\n(Saved & Recent Emails)")]
    Tab1 <--> LS
  end

  subgraph Onboarding["📝 One-Time Player Onboarding"]
    GForm["Google Form\nPlayer Profile & Skill Survey"]
    PMScript["ProfileMaster.gs\n(onFormSubmit Batch Upsert)"]
    GForm --> PMScript
  end

  subgraph Backend["⚙️ Google Apps Script Web App (Code.gs)"]
    API["JSON RPC Endpoints\ngetPageData · getProfileDirectory\ncheckProfile · submitRegistration · cancelRegistration"]
    Lock["LockService.getScriptLock()\ntryLock(10s) Concurrency Guard"]
    Cache["CacheService (30s TTL)\n+ Live Bypass on Cache Miss"]
    Engine["Business Rule Engine\n• America/Toronto DST Cycle Calc\n• Phase A / Phase B Capacity & FIFO\n• 2 vs. 4 Team Snake Draft"]
    API --> Lock --> Engine
    API --> Cache
  end

  subgraph Storage["🗄️ Google Sheets Storage Layer"]
    subgraph File1["Workbook 1: Player Database Master (Read-Only to App)"]
      Profiles[("Profiles Tab\nPlayer_ID (UUID) · Email\nPreferred_Name · Age_Group\nSkill_Self · Skill_Audit · Position")]
    end

    subgraph File2["Workbook 2: MGSA Pickup Master (3 Application Tabs)"]
      Rules[("1. Schedule_Rules\nWeekly & Ad-Hoc Sessions\nOpen / Close / Event / Clear")]
      Regs[("2. Registrations\nSource of Truth Ledger\nACTIVE · WAITLIST · CANCELLED")]
      Board[("3. Team_Board\n• All_Players (System Write)\n• Auto_Teams (System Write)\n• Manual_Teams (🔒 Admin Only)")]
    end
  end

  PMScript -->|"Upsert by Email\n(Preserves UUID & Skill_Audit)"| Profiles
  Tab1 <-->|"google.script.run"| API
  Tab2 <-->|"google.script.run"| API
  Cache -.->|"Read-Only Lookup"| Profiles
  Engine -->|"Read Rules"| Rules
  Engine <-->|"Single Read + Row Write"| Regs
  Engine -->|"Header-Located Cell Write\n(All_Players & Auto_Teams ONLY)"| Board
  Board -.->|"Read-Only Validation\n(Manual_Teams)"| Engine
```

---

## 2. Weekly Sequential Schedule & Activity Lifecycle

No background cron triggers are required. Every request dynamically computes `Cycle_Key` (`YYYYMMDD-SESSION_CODE`) and session state in **`America/Toronto`** wall-clock time (DST-safe).

### A. Sequential Weekly Rolling Windows
Each recurring game opens **only after the previous game finishes**, ensuring players only sign up for the next upcoming match:

```mermaid
flowchart LR
  WedGame["Wed 17:30 Match\n(Closes 16:30 · Clears 19:30)"] -->|"Wed 19:30\nSAT_AM Opens"| SatGame["Sat 07:30 Match\n(Closes 06:30 · Clears 09:30)"]
  SatGame -->|"Sat 09:30\nSUN_AM Opens"| SunGame["Sun 07:30 Match\n(Closes 06:30 · Clears 09:30)"]
  SunGame -->|"Sun 09:30\nWED_PM Opens"| WedGame
```

*(Ad-hoc special sessions—such as a Thursday holiday match—can be enabled alongside weekly rows in `Schedule_Rules` using explicit dates like `2026-12-10 18:00`.)*

### B. Per-Session State Machine (Phase A → Phase B → Closed)

```mermaid
stateDiagram-v2
  [*] --> PENDING: Cycle Anchor (T_clear)
  PENDING --> OPEN_PHASE_A: now >= T_open

  state "OPEN — Phase A (Uncapped)" as OPEN_PHASE_A
  note right of OPEN_PHASE_A
    Before T_open + Delay OR ACTIVE < Min_Team_Players
    • All sign-ups become ACTIVE
    • WAITLIST not yet active
  end note

  OPEN_PHASE_A --> OPEN_PHASE_B: now >= T_open + Delay AND Eligible >= Min_Team_Players

  state "OPEN — Phase B (Capacity & Auto Teams)" as OPEN_PHASE_B
  note right of OPEN_PHASE_B
    • Team_Count = 2 (< 40) or 4 (>= 40)
    • Capacity = Team_Count × Players_Per_Team
    • Overflow enters FIFO WAITLIST
    • ACTIVE cancel auto-promotes #1 WAITLIST
    • Deterministic Snake Draft rebuilt on change
  end note

  OPEN_PHASE_A --> CLOSED: now >= T_close
  OPEN_PHASE_B --> CLOSED: now >= T_close

  state "CLOSED (Match Window)" as CLOSED
  note right of CLOSED
    • Input, Check, Submit & Cancel disabled
    • Final roster & teams stay visible on field
    • Below Min_Team_Players → Awaiting admin decision
  end note

  CLOSED --> [*]: Next T_clear (New Cycle_Key; history retained)
```

---

## 3. End-to-End Sign-Up / Cancel Transaction Sequence

All write mutations serialize through `LockService.getScriptLock()` (`10s` timeout), read `Registrations` **once**, write modified rows in single contiguous RPCs, and never touch `Manual_Teams`.

```mermaid
sequenceDiagram
  autonumber
  actor User as Player / Parent / Friend
  participant UI as Web App (Index.html)
  participant GAS as Apps Script (Code.gs)
  participant Cache as CacheService / Profile_Master
  participant Sheet as MGSA Pickup Master

  User->>UI: Open Web App
  UI->>UI: Pre-fill saved email from localStorage
  UI->>GAS: getProfileDirectory() (async)
  GAS->>Cache: Load valid {email, name} list (30s cache)
  Cache-->>UI: Instant 0ms typeahead directory

  User->>UI: Type name/email or select suggestion
  alt 0 directory matches (2+ chars)
    UI-->>User: Inline "No user found" + Profile Form link
  else Valid selection / Check Profile
    UI->>GAS: checkProfile(email, sessionCode)
    GAS->>Cache: Lookup email (bypasses cache on miss!)
    Cache-->>GAS: Profile (Effective Skill = Audit || Self)
    GAS->>Sheet: Read current cycle status
    GAS-->>UI: Profile summary + ACTIVE / WAITLIST / NONE
  end

  User->>UI: Tap "Sign Up" or "Cancel Spot"
  UI->>GAS: submitRegistration / cancelRegistration
  GAS->>GAS: Acquire ScriptLock (tryLock 10s)
  GAS->>Sheet: Re-verify T_open <= now < T_close
  GAS->>Sheet: Single read of Registrations
  GAS->>Sheet: Upsert row + FIFO Waitlist promote/demote
  GAS->>Sheet: Write ONLY All_Players & Auto_Teams on Team_Board
  GAS->>Sheet: Read & validate Manual_Teams (read-only)
  GAS->>GAS: Release ScriptLock
  GAS-->>UI: Fresh Section 1, Roster & Admin Teams payload
  UI-->>User: Update Live Roster & status badge in place
```

---

## 4. Dynamic Team Count, Capacity & Snake Draft Flow

```mermaid
flowchart TD
  Start(["Rebuild Triggered\n(Submit / Cancel / Admin Rebuild)"]) --> TimeCheck{"now >= T_open + Delay?"}
  TimeCheck -- No --> WaitMsg["Phase A: All Sign-Ups ACTIVE\nAuto_Teams: 'Starts at <Time>'"]
  TimeCheck -- Yes --> MinCheck{"ACTIVE >= Min_Team_Players\n(default 10)?"}

  MinCheck -- No --> ClosedCheck{"State == CLOSED?"}
  ClosedCheck -- No --> InsuffOpen["Auto_Teams:\n'Insufficient players for automatic team generation'"]
  ClosedCheck -- Yes --> InsuffClosed["Auto_Teams:\n'Insufficient players. Awaiting administrator decision.'"]

  MinCheck -- Yes --> CountCalc{"Eligible (ACTIVE + WAITLIST)\n>= Team_Count_Threshold (40)?"}
  CountCalc -- No --> TwoTeams["Team_Count = 2\n(Team A, Team B)\nCapacity = 2 × Players_Per_Team"]
  CountCalc -- Yes --> FourTeams["Team_Count = 4\n(Team A, Team B, Team C, Team D)\nCapacity = 4 × Players_Per_Team"]

  TwoTeams --> Reconcile["Reconcile Capacity & FIFO\n• Promote earliest WAITLIST if ACTIVE < Capacity\n• Move latest ACTIVE to WAITLIST if ACTIVE > Capacity"]
  FourTeams --> Reconcile

  Reconcile --> Sort["Deterministic Sort of ACTIVE Players\n1. Effective Skill DESC (Audit || Self)\n2. First_Submitted_At ASC\n3. Normalized Email ASC"]
  Sort --> Draft["Snake Draft Allocation\n• 2 Teams: A, B, B, A ...\n• 4 Teams: A, B, C, D, D, C, B, A ..."]
  Draft --> Save["Update Team_Board (All_Players & Auto_Teams)\nValidate Manual_Teams (Read-Only)"]
```

---

## 5. Data Model (`erDiagram`)

```mermaid
erDiagram
  PROFILES ||--o{ REGISTRATIONS : "referenced by Player_ID + Email"
  SCHEDULE_RULES ||--o{ REGISTRATIONS : "scopes via Session_Code"
  SCHEDULE_RULES ||--o{ TEAM_BOARD : "scopes via Session_Code"

  PROFILES {
    string Player_ID PK "Permanent UUID"
    string Email UK "Normalized lookup key"
    string Preferred_Name "Public display name"
    string Age_Group "UNDER_30 | 30_39 | 40_PLUS"
    int Skill_Level_Self "1-5 (Form input)"
    int Skill_Level_Audit "1-5 Nullable (Admin override)"
    string Preferred_Position "Position enum(s)"
    datetime Timestamp "Created / updated at"
  }

  SCHEDULE_RULES {
    string Session_Code PK "WED_PM | SAT_AM | SUN_AM | Ad-hoc"
    string Session_Title "Display title"
    boolean Enabled "Active toggle"
    string Location "Field venue"
    string Clear_Rule "Cycle anchor"
    string Open_Rule "Sign-up open rule"
    string Close_Rule "Sign-up deadline rule"
    string Event_Rule "Match kickoff rule"
    int Min_Team_Players "Default 10"
    int Players_Per_Team "Default 12"
    int Team_Count_Threshold "Default 40 (2 -> 4 teams)"
    int Default_Team_Count "Fixed 2"
    int Team_Generation_Delay_Minutes "Default 120"
  }

  REGISTRATIONS {
    string Cycle_Key PK "YYYYMMDD-SESSION_CODE"
    string Session_Code PK "Foreign session key"
    string Email PK "Normalized player email"
    string Player_ID FK "Permanent player UUID"
    string Preferred_Name "Synced display name"
    string Age_Group "Synced age enum"
    int Skill_Level "Effective skill (1-5)"
    string Preferred_Position "Synced position(s)"
    string Status "ACTIVE | WAITLIST | CANCELLED"
    datetime First_Submitted_At "Original timestamp"
    datetime Queue_Entered_At "FIFO waitlist timestamp"
    datetime Updated_At "Last status change"
  }

  TEAM_BOARD {
    string Cycle_Key PK "YYYYMMDD-SESSION_CODE"
    string Session_Code PK "Session identifier"
    text All_Players "System-maintained roster"
    text Auto_Teams "System-maintained Snake Draft"
    text Manual_Teams "Admin-only cell (never overwritten)"
  }
```

---

## 6. Repository Structure

| File | Role |
| :--- | :--- |
| [`Code.gs`](Code.gs) | Google Apps Script Web App backend: schedule/DST engine, profile directory & lookup, locked registration transactions, FIFO waitlist, Snake Draft, and `Team_Board` sync. |
| [`Index.html`](Index.html) | Mobile-first 2-tab Web App UI (`⚽ Sign Up & Roster` for players + `🛡️ Admin · Team Split` for team management), `localStorage` memory, and instant name/email autocomplete. |
| [`ProfileMaster.gs`](ProfileMaster.gs) | Companion script for `Player Database Master` that deduplicates form submissions into `Profiles`, preserves permanent `Player_ID` UUIDs, and protects `Skill_Level_Audit`. |
| [`appsscript.json`](appsscript.json) | Apps Script V8 manifest (`America/Toronto` timezone, anonymous Web App configuration, OAuth scopes). |
| [`tests/code.test.js`](tests/code.test.js) | Automated Node.js acceptance test suite (`node --test tests/code.test.js`) covering TDD V1.6.7 rules. |
| [`TDD_V1.6.7.md`](TDD_V1.6.7.md) | Authoritative Technical Design Document (V1.6.7 baseline). |
| [`LINKS_AND_SYSTEM_GUIDE.md`](LINKS_AND_SYSTEM_GUIDE.md) | Live production URLs, admin backend links, and operational rules. |
| [`SHEET_LAYOUT.md`](SHEET_LAYOUT.md) | Worksheet column schemas for both Google Sheets workbooks. |
| [`QUICKSTART_GUIDE.md`](QUICKSTART_GUIDE.md) | Step-by-step deployment and admin maintenance guide. |
