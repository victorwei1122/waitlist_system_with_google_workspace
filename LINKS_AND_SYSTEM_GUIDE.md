# MGSA Pickup Soccer — Master Links & System Guide (TDD V1.6.7)

Everything runs through **one single mobile Web App** (no Google Site needed) backed by **two Google Sheets** in [`MGSA_Pickup_Events`](https://drive.google.com/drive/folders/1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A).

---

## 1. Player-Facing Links (Safe to Share in WhatsApp / WeChat)

| Resource | Live Link | Behavior |
| :--- | :--- | :--- |
| **Main Registration & Teams Web App** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec | Single mobile-first URL. Automatically shows the next upcoming match (with a compact switcher for other enabled weekly or ad-hoc sessions). Open community registration: anyone can register/cancel self, child, or friend by Email. |
| **One-Time Player Profile & Skill Survey** | https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform | Required once per player (5 fields: `Email Address`, `Preferred Name / WhatsApp Name`, `Age Group`, `Skill Level (1-5)`, `Preferred Position(s)`). No Google sign-in required. |

---

## 2. Admin-Only Backend Links (Restricted to Co-Admins)

| Resource | Link | Purpose |
| :--- | :--- | :--- |
| **Drive Root (`MGSA_Pickup_Events`)** | https://drive.google.com/drive/folders/1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A | Contains only **`MGSA Pickup Master`** and **`00 - Player Database`**. |
| **Application Sheet (`MGSA Pickup Master`)** | https://docs.google.com/spreadsheets/d/1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA/edit | Exactly 3 tabs: **`Schedule_Rules`** (edit weekly/ad-hoc times, locations, `Players_Per_Team`, `Team_Count_Threshold`, `Team_Generation_Delay_Minutes`), **`Registrations`** (authoritative ledger), **`Team_Board`** (system writes `All_Players` & `Auto_Teams` only; admins edit `Manual_Teams`). |
| **Apps Script Editor (`MGSA Pickup Master`)** | https://script.google.com/u/0/home/projects/1U4oQAhU_244l6hYGE5AxorJVijMKWwrb0x2nrAVZr9Wh1maTcbS54wCx/edit | Holds `Code.gs`, `Index.html`, and `appsscript.json`. |
| **Player Profile Sheet (`Player Database Master`)** | https://docs.google.com/spreadsheets/d/1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c/edit | Read-only `Profile_Master`. Contains `Profiles` (`Player_ID`, `Email`, `Preferred_Name`, `Age_Group`, `Skill_Level_Self`, `Skill_Level_Audit`, `Preferred_Position`, `Timestamp`). |

---

## 3. Core TDD V1.6.7 Mechanics

1. **Schedule & Ad-Hoc Sessions (`Schedule_Rules`):**
   - Weekly rows use weekday rules (e.g. `Wed 17:30`, `Sat 07:30`, `Sun 07:30`).
   - Ad-hoc one-time sessions (e.g. a Thursday special) just add a row with explicit dates (`2026-12-10 18:00`) and check `Enabled`.
   - No background triggers needed—`Cycle_Key` (`YYYYMMDD-SESSION_CODE`) and `PENDING` / `OPEN` / `CLOSED` state are computed live in `America/Toronto` on every request.
2. **Two-Phase Capacity & FIFO Waitlist:**
   - **Phase A** (before `T_open + Team_Generation_Delay_Minutes` or `< Min_Team_Players`): all sign-ups are `ACTIVE`; no waitlist yet.
   - **Phase B** (once delay has elapsed and `>= Min_Team_Players`):
     - `Team_Count = 4` if `ACTIVE + WAITLIST >= Team_Count_Threshold` (default `40`), else `2` (never 3).
     - `Capacity = Team_Count × Players_Per_Team` (default `12` → `24` for 2 teams, `48` for 4 teams).
     - Overflow enters `WAITLIST` and promotes automatically in strict FIFO order (`Queue_Entered_At ASC`, `Email ASC`) when an `ACTIVE` player cancels.
3. **Automatic Snake Draft & Protected `Manual_Teams`:**
   - Sorts `ACTIVE` players by Effective Skill (`Skill_Level_Audit || Skill_Level_Self`) DESC, `First_Submitted_At` ASC, `Email` ASC, and drafts `A, B, B, A` (2 teams) or `A, B, C, D, D, C, B, A` (4 teams).
   - `Team_Board.Manual_Teams` is **never** written or cleared by code; if valid it shows team counts & Skill Totals, otherwise it preserves the text and displays `Manual roster needs review`.
