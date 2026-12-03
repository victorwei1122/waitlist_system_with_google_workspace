# MGSA Pickup Soccer — Master Links & System Behavior Guide

This document is the single source of truth for **where every live link lives**, **who has access**, and **how every part of the system behaves**.

---

## 1. Player-Facing Links (Safe to Share in WhatsApp / WeChat)

| Resource | Live Link | Who Uses It & Exact Behavior |
| :--- | :--- | :--- |
| **Main Mobile Web App (All Days)** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec | **Primary link for players.** Auto-selects the next upcoming match (`Wed`, `Sat`, or `Sun`), lets players switch tabs at the top, view live headcount & balanced teams, and sign up or cancel in 1 tap. |
| **Wednesday Direct Link** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=WED_PM | Opens the Web App directly on **Wednesday Evening Pickup (`WED_PM`)**. |
| **Saturday Direct Link** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=SAT_AM | Opens the Web App directly on **Saturday Morning Pickup (`SAT_AM`)**. |
| **Sunday Direct Link** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=SUN_AM | Opens the Web App directly on **Sunday Morning Pickup (`SUN_AM`)**. |
| **One-Time Player Profile & Skill Survey** | https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform | **Required once per player before their first sign-up.** Collects 5 fields: `Email Address` (any email domain), `Preferred Name / WhatsApp Name`, `Age Group` (`Under 30` / `30–39` / `40+`), `Skill Level (1-5)`, and `Preferred Position(s)`. No Google sign-in required. |
| **Google Site Hub (`MGSA Pickup Hub`)** | https://sites.google.com/view/mgsa-pickup-hub | All-in-one portal with a top button (`Sign Up / View Live Teams`), the embedded live Web App, and the embedded One-Time Player Profile Survey. |

---

## 2. Admin-Only Backend Links (Restricted to Co-Admins / Editors)

> **Privacy Rule:** Never share the two Google Sheets below publicly with regular players—they contain player email addresses and skill ratings (`1–5`). Only share the `MGSA_Pickup_Events` Drive folder with trusted Co-Admins.

| Resource | Admin Link | What Lives Here & When Admins Touch It |
| :--- | :--- | :--- |
| **Shared Drive Root Folder (`MGSA_Pickup_Events`)** | https://drive.google.com/drive/folders/1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A | Root Google Drive folder holding all active sheets, forms, and the Google Site. Share this folder (`Editor`) to onboard a new Co-Admin. |
| **Unified Match Backend Sheet (`MGSA Pickup Master`)** | https://docs.google.com/spreadsheets/d/1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA/edit | **Main operational control panel.** Co-Admins edit **`Schedule_Rules`** here whenever a field location, kickoff time, sign-up deadline, min team threshold, or max capacity changes. |
| **Apps Script Project (Web App Code & Deployments)** | https://script.google.com/u/0/home/projects/1U4oQAhU_244l6hYGE5AxorJVijMKWwrb0x2nrAVZr9Wh1maTcbS54wCx/edit | Container-bound Apps Script inside `MGSA Pickup Master` (`Code.gs`, `Index.html`, `appsscript.json`). Only needed if updating code (`Deploy -> Manage deployments -> Edit -> New version`). |
| **Player Database Sheet (`Player Database Master`)** | https://docs.google.com/spreadsheets/d/1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c/edit | Stores responses from `Player Profile & Skill Survey` (inside folder [`00 - Player Database`](https://drive.google.com/drive/folders/1bemhngS9uuKYhOY02kBX4D89G1KclPJs)). Read automatically by the Web App. |
| **Player Profile Form (Admin Edit View)** | https://docs.google.com/forms/d/1N2gIbvUP0V1TIAtxA3HP1W252asKebqr82Kp8f38vCA/edit | Edit questions/options on the One-Time Player Profile Survey. |
| **Google Site (Admin Edit View)** | https://sites.google.com/d/1w6L6salCCdiIUNGEzpaz4P7X0MpEjyVA/p/119xMYvy7hbPt23URIrqthVogT5pUAoOu/edit | Edit layout/text of `MGSA Pickup Hub` (click **Publish** after making edits). |

---

## 3. Exact System Behavior & Rules

### A. Player Experience on the Mobile Web App
1. **Top Day Tabs (`Wednesday Evening` / `Saturday Morning` / `Sunday Morning`):**
   - Defaults to the soonest upcoming match (unless `?session=WED_PM` / `SAT_AM` / `SUN_AM` is in the URL). Green dot = currently `OPEN`.
2. **Section 1 — Match Info & Window Status:**
   - Displays Kickoff date/time, Location (`Schedule_Rules!D`), Sign-up Deadline (`Close_Rule`), and live state badge (`OPEN`, `OPENS <Time>`, or `CLOSED`).
3. **Section 2 — Live Headcount, Balanced Teams & Copy Button:**
   - **`< 10` Confirmed Players:** Shows the Confirmed sign-up list and a notice that balanced teams form automatically once `10` players sign up.
   - **`10–27` Confirmed Players:** Automatically splits players into **2 balanced teams (`Team 1`, `Team 2`)** differing by at most 1 player.
   - **`28+` Confirmed Players (up to 50):** Automatically splits players into **4 balanced teams (`Team 1`..`Team 4`, ~10–13 per side)** differing by at most 1 player.
   - **Auto-Rebalance & Auto-Cancel:** Every new sign-up or cancellation immediately re-runs the team optimizer. If cancellations drop Confirmed headcount from `10` down to `9`, the split is **automatically cancelled** (`CANCELLED_UNDER_MIN`) until a 10th player signs up again.
   - **Capacity (`50`) & Waitlist:** When `Enforce_Waitlist` is `TRUE`, players `51+` join a strict FIFO Waitlist and automatically promote into Confirmed (and re-balance teams) the instant a Confirmed player cancels.
   - **Privacy:** Only `Preferred Name / WhatsApp Name` is shown publicly—emails and skill levels (`1–5`) are hidden from the page and network responses.
   - **`📋 Copy for WhatsApp`:** Copies a formatted text summary of the match info, teams/roster, and waitlist to paste straight into WhatsApp or WeChat.
4. **Section 3 — Email Verification, Hard Profile Gate & Memory:**
   - **Email Memory:** Remembers the player's email in browser `localStorage` (and provides a `Copy My Link` personal `?session=...&email=...` bookmark) so future visits are 1-tap.
   - **Profile Gate (No Forced Redirect):** When an email is entered, the backend checks `Player Database Master`:
     - **Not found:** Blocks sign-up *without* redirecting away; displays a button to open the One-Time Profile Survey in a new tab plus an **`I've Completed It — Re-check Now`** button.
     - **Found:** Displays `Submit (Confirm Sign-Up)` if not signed up, or `Cancel My Spot` if already `ACTIVE` or `WAITLIST`.
   - **Updating Profile Later:** If a player submits the Profile Survey again using the **same email address**, the system automatically uses their **latest** row (updating their name, skill level, age group, or positions).

---

### B. Weekly Automated Cycle Timeline (`America/Toronto`)

Each row in `MGSA Pickup Master → Schedule_Rules` runs on 4 wall-clock rules checked automatically every 10 minutes (`runPeriodicCycleSync`) and on every page load:

| Session | Kickoff (`Event_Rule`) | Deadline (`Close_Rule`) | Post-Game Reset (`Clear_Rule` & `Open_Rule`) |
| :--- | :--- | :--- | :--- |
| **`WED_PM`** | `Wed 17:30` (5:30 PM) | `Wed 16:30` (4:30 PM) | `Wed 19:30` (7:30 PM) |
| **`SAT_AM`** | `Sat 07:30` (7:30 AM) | `Sat 06:30` (6:30 AM) | `Sat 09:30` (9:30 AM) |
| **`SUN_AM`** | `Sun 07:30` (7:30 AM) | `Sun 06:30` (6:30 AM) | `Sun 09:30` (9:30 AM) |

**What happens at each stage:**
1. **`Open_Rule` → `Close_Rule` (`OPEN`):** Players can freely sign up and cancel; teams dynamically form/update whenever Confirmed `>= 10`.
2. **`Close_Rule` → `Clear_Rule` (`CLOSED` — Match Window):** Sign-ups and cancellations lock 1 hour before kickoff, **keeping the final roster and teams frozen on screen throughout the entire match** so players arriving at the field can check their team on their phones.
3. **At `Clear_Rule` (2 hours after kickoff):**
   - Writes one historical attendance row to **`Session_Summary`** (for NotebookLM / admin analytics).
   - Clears `Team_Results` for that session and advances `Active_Cycle_Key` (e.g., `2026-12-09_WED_PM` → `2026-12-16_WED_PM`).
   - Immediately transitions to `OPEN` for next week's match (all past player rows stay safely preserved in `Registrations` tagged by their historical `Cycle_Key`).

---

### C. What Each Tab in `MGSA Pickup Master` Does

1. **`App_Config`**: Stores `PROFILE_SHEET_ID` and `PROFILE_FORM_URL`.
2. **`Schedule_Rules`**: Co-admin control table. Edit `Location`, `Clear_Rule`, `Open_Rule`, `Close_Rule`, `Event_Rule`, `Min_Team_Players` (`10`), `Max_Display_Players` (`50`), `Enforce_Waitlist` (`TRUE`/`FALSE`), or `Team_Count_Mode` (`AUTO`/`2`/`4`) anytime—changes take effect immediately with zero code edits.
3. **`Registrations`**: Append/upsert ledger of every sign-up & cancellation per `(Cycle_Key, Session_Code, Email)`.
4. **`Team_Results`**: Live snapshot of current balanced teams read by Section 2.
5. **`Session_Summary`**: Historical per-match turnout summary (`Confirmed_Count`, `Waitlist_Count`, `Team_Count`) logged automatically at every `Clear_Rule` rollover.
