# MGSA Pickup Soccer — Master Links & System Guide (TDD V1.6.8)

Everything runs through **one single mobile Web App** (no Google Site needed) backed by **two Google Sheets** per environment (`dev`, `qa`, `uat`, `prod`). See [`ENVIRONMENTS.md`](ENVIRONMENTS.md) for `clasp` push/deploy commands.

---

## 1. Player-Facing Links (`PROD` — Safe to Share in WhatsApp / WeChat)

> **Warning:** Only share the `PROD` links below with players. Non-prod environments (`DEV`, `QA`, `UAT`) show a colored environment badge in the top bar.

| Resource | Live Link (`PROD`) | Behavior |
| :--- | :--- | :--- |
| **Player Sign-Up & Roster Web App** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec | Player-only mobile URL (Sign Up / Cancel + Live Roster at bottom; zero admin clutter). |
| **One-Time Player Profile & Skill Survey** | https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform | Required once per player (5 fields: `Email Address`, `Preferred Name / WhatsApp Name`, `Age Group`, `Skill Level (1-5)`, `Preferred Position(s)`). No Google sign-in required. |

> **Co-Admin Console (`?page=admin` — Passcode Protected, Do Not Share Publicly):**
> https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?page=admin
> *(Includes categorized Admin tabs for Roster/Teams, Manual Team Adjustment, Late Cancel/Vacancy, Match Settings / `Schedule_Rules`, and Audit Log / Passcode rotation. Requires explicit `ADMIN_PIN` initialization in `ScriptProperties` via `configureEnvironment()` or Apps Script Project Settings — no hardcoded default PIN.)*

---

## 2. All Environments Directory (`PROD`, `UAT`, `QA`, `DEV`)

### Production (`PROD`) — Live Community Environment

| Resource | Link |
| :--- | :--- |
| **Player Web App (`/exec`)** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec |
| **Admin Console (`/exec?page=admin`)** | https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?page=admin |
| **Profile Survey Form** | https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform |
| **Drive Root (`MGSA_Pickup_Events`)** | https://drive.google.com/drive/folders/1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A |
| **Application Sheet (`MGSA Pickup Master`)** | https://docs.google.com/spreadsheets/d/1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA/edit |
| **Apps Script Editor (`MGSA Pickup Master`)** | https://script.google.com/u/0/home/projects/1U4oQAhU_244l6hYGE5AxorJVijMKWwrb0x2nrAVZr9Wh1maTcbS54wCx/edit |
| **Player Profile Sheet (`Player Database Master`)** | https://docs.google.com/spreadsheets/d/1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c/edit |

### UAT (`UAT`) — Pre-Release Acceptance Testing

| Resource | Link |
| :--- | :--- |
| **Player Web App (`/exec`)** | https://script.google.com/macros/s/AKfycbwLQqB1ypTvRyGK0Cwwrx-WHEFEXdom6KYSie3tZLamPpsvA87Tsbi9FYV2Qe-m6mqAEg/exec |
| **Admin Console (`/exec?page=admin`)** | https://script.google.com/macros/s/AKfycbwLQqB1ypTvRyGK0Cwwrx-WHEFEXdom6KYSie3tZLamPpsvA87Tsbi9FYV2Qe-m6mqAEg/exec?page=admin |
| **Profile Survey Form (`[UAT]`)** | https://docs.google.com/forms/d/e/1FAIpQLScArP2SWpMqVGvuB7YFblys6osXeXAxKx5au95svE1DM5gYcg/viewform |
| **Drive Root (`MGSA_Pickup_Events_UAT`)** | https://drive.google.com/drive/folders/1L7CjO3WgAbuSVJH_b96L2Lm585YZQfKX |
| **Application Sheet (`MGSA Pickup Master [UAT]`)** | https://docs.google.com/spreadsheets/d/1oBrJG1NjIPG6WpIlfzh3QmykzEjn0BG5MCxoUwQPMfQ/edit |
| **Apps Script Editor (`[UAT]`)** | https://script.google.com/u/0/home/projects/1orG06FbVYE13FKjk_Lg2gCI5Y7h3Ebl4m--hD4DoWJC7HqkZnSjQhDP3/edit |
| **Player Profile Sheet (`Player Database Master [UAT]`)** | https://docs.google.com/spreadsheets/d/1h46eRDhtjNSzoCfdXa_JxVjny26PKEvBW1CozppE7eI/edit |

### QA (`QA`) — Integration & Regression Testing

| Resource | Link |
| :--- | :--- |
| **Player Web App (`/exec`)** | https://script.google.com/macros/s/AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec |
| **Admin Console (`/exec?page=admin`)** | https://script.google.com/macros/s/AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec?page=admin |
| **Profile Survey Form (`[QA]`)** | https://docs.google.com/forms/d/e/1FAIpQLSeQcr_RcHmpGxh7Vjolc1U4DAre5-jOGwDBMvKzBB9WqyPE4g/viewform |
| **Drive Root (`MGSA_Pickup_Events_QA`)** | https://drive.google.com/drive/folders/10FfLsJQabzPqkI4ujmtE-eFsaCcmFfCR |
| **Application Sheet (`MGSA Pickup Master [QA]`)** | https://docs.google.com/spreadsheets/d/1jq_08WE3XJN0Lq9wmdxLdD7bVq_FqOjiDvhTpvCxK88/edit |
| **Apps Script Editor (`[QA]`)** | https://script.google.com/u/0/home/projects/1iLxroKrIHEE-2DatJAomStrBTXxXrBj0pIzDVTIYKPK5RxqoSj-Acrxy/edit |
| **Player Profile Sheet (`Player Database Master [QA]`)** | https://docs.google.com/spreadsheets/d/115qXFj69qrKgzi1nRwQ8g0e_Hrl0jvSndX7-2GdwKJE/edit |

### Development (`DEV`) — Active Feature Work

| Resource | Link |
| :--- | :--- |
| **Player Web App (`/exec`)** | https://script.google.com/macros/s/AKfycbzEZpAzyf1rBiYDQmSLQYmWDHdad34I4JaCIzqgRMD18fTqWqa8B20u395aehmwNpPf/exec |
| **Admin Console (`/exec?page=admin`)** | https://script.google.com/macros/s/AKfycbzEZpAzyf1rBiYDQmSLQYmWDHdad34I4JaCIzqgRMD18fTqWqa8B20u395aehmwNpPf/exec?page=admin |
| **Profile Survey Form (`[DEV]`)** | https://docs.google.com/forms/d/e/1FAIpQLSe6V1Of429JMoPQsaOiv9xWnDrwdIsthz8ojDJLSXP3yBiuWg/viewform |
| **Drive Root (`MGSA_Pickup_Events_DEV`)** | https://drive.google.com/drive/folders/18bcF1TKxB9Y80eJPFTG9smiOMay5-R9a |
| **Application Sheet (`MGSA Pickup Master [DEV]`)** | https://docs.google.com/spreadsheets/d/10hEqcYPq45Ng9V5O7hCm1jfWQSmGB8duVhO-9Zam6xk/edit |
| **Apps Script Editor (`[DEV]`)** | https://script.google.com/u/0/home/projects/1_CYvI8SWBxGNuWLikrZMA6iH5fUN8Hjy3CG2d5e697VGd05_YMVYEDid/edit |
| **Player Profile Sheet (`Player Database Master [DEV]`)** | https://docs.google.com/spreadsheets/d/1zUS8cSRWVOKRCCHBpcYsVB8_dH5v8cmvk9sIDFzLn0k/edit |

> **Sheet Tabs (`MGSA Pickup Master`):** **`Schedule_Rules`** (weekly/ad-hoc times, locations, `Players_Per_Team`, `Team_Count_Threshold`, `Team_Generation_Delay_Minutes`), **`Registrations`** (authoritative ledger), **`Team_Board`** (system writes `All_Players` & `Auto_Teams` only; admins edit `Manual_Teams`).
> **Player DB Tabs (`Player Database Master`):** Read-only `Profile_Master` with `Profiles` (`Player_ID`, `Email`, `Preferred_Name`, `Age_Group`, `Skill_Level_Self`, `Skill_Level_Audit`, `Preferred_Position`, `Timestamp`).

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
