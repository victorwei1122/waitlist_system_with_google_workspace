# MGSA Pickup Soccer — Mobile Registration & Balanced Team Web App

> **Start here for all live URLs & exact system behavior:** **[LINKS_AND_SYSTEM_GUIDE.md](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/LINKS_AND_SYSTEM_GUIDE.md)**

A zero-cost, mobile-first weekly soccer registration, waitlist, and multi-factor balanced team system powered by **Google Apps Script Web App (`HtmlService`)** and **Google Sheets**.

## Architecture Highlights

1. **Decoupled Player Database (`Profile_Master` / `Player Database Master`)**:
   - Players register once via the **Player Profile & Skill Survey** (`Email Address` — any domain allowed, `Preferred Name / WhatsApp Name`, `Age Group` (`40+`), `Skill Level (1–5)`, and `Preferred Position(s)`).
   - Strict **Profile Gate without Auto-Redirect**: Unregistered emails are blocked from signing up with an inline card linking (`target="_blank"`) to the one-time Profile Survey plus a `"Re-check Now"` button.
   - Public privacy: Other players' email addresses and raw `Skill_Level` ratings are **never** exposed in public Web App payloads.

2. **Metadata-Driven Weekly Cycle Engine (`Schedule_Rules`)**:
   - Single unified system managing `WED_PM` (`Wed 17:30`), `SAT_AM` (`Sat 07:30`), and `SUN_AM` (`Sun 07:30`) via four independent wall-clock rules per session (`Clear_Rule`, `Open_Rule`, `Close_Rule`, `Event_Rule` in `America/Toronto`).
   - Deterministic `Cycle_Key` (`YYYY-MM-DD_<SESSION_CODE>`) with idempotent rollover (`PENDING` -> `OPEN` -> `CLOSED`), preserving final rosters and teams on screen during the match window (`Close_Rule` -> `Clear_Rule`) before archiving to `Session_Summary` and opening next week's cycle.

3. **Threshold-Linked Multi-Factor Team Optimizer**:
   - Automatically triggers when Confirmed players `>= Min_Team_Players` (default `10`), dynamically splitting into **2 teams** (`10–27` players) or **4 teams** (`28+` players, ~10–13 per side) via Snake Draft + Deterministic 1-for-1 Swap Optimization across **Skill Level**, **Goalkeepers / Positions**, and **`40+` count**.
   - Automatically cancels/clears teams (`CANCELLED_UNDER_MIN`) if cancellations drop Confirmed headcount below `Min_Team_Players`.
   - Configurable `Max_Display_Players` (default `50`) with `Enforce_Waitlist` (`TRUE` for strict FIFO waitlist & auto-promotion, or `FALSE` for display-only cap).

## Project Files

- **[Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/Code.gs)** — Apps Script V8 backend (`doGet`, JSON APIs, `Schedule_Rules` cycle engine, `Profile_Master` reader, and multi-factor team optimizer).
- **[Index.html](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/Index.html)** — Mobile-first 3-section Web App UI (`?session=&email=` + `localStorage` memory + 1-tap WhatsApp/WeChat copy).
- **[appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/appsscript.json)** — Manifest configured for anonymous mobile Web App access (`ANYONE_ANONYMOUS`, `America/Toronto`).
- **[SHEET_LAYOUT.md](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/SHEET_LAYOUT.md)** — Schema reference for `Profile_Master`, `App_Config`, `Schedule_Rules`, `Registrations`, `Team_Results`, and `Session_Summary`.
- **[QUICKSTART_GUIDE.md](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/QUICKSTART_GUIDE.md)** — Co-admin deployment and operation guide.

## Local Unit Tests

```bash
node --test tests/code.test.js
```
