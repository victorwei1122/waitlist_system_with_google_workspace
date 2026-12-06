# Google Sheets Data Schema (`SHEET_LAYOUT.md`)

The system uses **two decoupled Google Sheets workbooks** inside `MGSA_Pickup_Events`:

---

## Workbook 1: `Player Database Master` (`Profile_Master`)
- **Access:** Read-only lookup by `MGSA Pickup Master` via `PROFILE_SHEET_ID` (`App_Config!B2`). Restricted to Co-Admins in Google Drive.
- **Tab:** `Form Responses 1` (or `Profiles`)

| Column | Header | Notes |
| :--- | :--- | :--- |
| — | `Timestamp` | Submission timestamp (latest row wins on duplicate email) |
| — | `Email Address` | **Primary Key** (any valid email domain; normalized `trim().toLowerCase()`) |
| — | `Preferred Name / WhatsApp Name` | Public display name shown on roster & teams |
| — | `Age Group` | `Under 30`, `30–39`, `40+` (balanced across teams) |
| — | `Skill Level (1-5)` | `1` (Beginner) to `5` (Competitive/Advanced) — never exposed publicly |
| — | `Preferred Position(s)` | `Goalkeeper`, `Defense`, `Midfield`, `Forward / Striker`, `Any / Flexible` |

---

## Workbook 2: `MGSA Pickup Master` (`Match_Registration_App`)

### 1. `App_Config`
| Row | Key (`A`) | Default Value (`B`) | Description (`C`) |
| :--- | :--- | :--- | :--- |
| 2 | `PROFILE_SHEET_ID` | `1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c` | Sheet ID of `Player Database Master` |
| 3 | `PROFILE_FORM_URL` | `https://docs.google.com/forms/d/.../viewform` | One-time Profile Survey URL shown when profile is missing |

### 2. `Schedule_Rules`
| Col | Field | Default (`WED_PM` / `SAT_AM` / `SUN_AM`) | Description |
| :--- | :--- | :--- | :--- |
| A | `Session_Code` | `WED_PM`, `SAT_AM`, `SUN_AM` | Unique session identifier (`?session=SAT_AM`) |
| B | `Session_Title` | `Wednesday Evening Pickup`, etc. | Shown in Section 1 & session tabs |
| C | `Enabled` | `TRUE` | Toggle session visibility |
| D | `Location` | `TBD` | Venue shown in Section 1 |
| E | `Clear_Rule` | `Wed 19:30` / `Sat 09:30` / `Sun 09:30` | Archives finished match & opens next week's cycle (2h after kickoff so teams stay visible during game) |
| F | `Open_Rule` | `Wed 19:30` / `Sat 09:30` / `Sun 09:30` | When sign-up opens (`PENDING` before this time) |
| G | `Close_Rule` | `Wed 16:30` / `Sat 06:30` / `Sun 06:30` | Sign-up & cancellation deadline (`CLOSED` after this time) |
| H | `Event_Rule` | `Wed 17:30` / `Sat 07:30` / `Sun 07:30` | Actual match kickoff time |
| I | `Min_Team_Players` | `10` | Minimum confirmed players to auto-generate teams (`< 10` auto-cancels teams) |
| J | `Max_Display_Players` | `50` | Max capacity (`Enforce_Waitlist = TRUE` sends `51+` to FIFO Waitlist) |
| K | `Enforce_Waitlist` | `TRUE` | `TRUE` = FIFO Waitlist at cap; `FALSE` = display-only reference max |
| L | `Team_Count_Mode` | `AUTO` | `AUTO` (`2` teams for 10–27 players, `4` teams for 28+ players) or fixed integer (`2`, `4`) |
| M | `Active_Cycle_Key` | *(System)* | e.g. `2026-12-09_WED_PM` (idempotent rollover guard) |
| N | `Current_State` | *(System)* | `PENDING`, `OPEN`, `CLOSED`, or `DISABLED` |

### 3. `Registrations`
Columns `A:L`: `Cycle_Key`, `Session_Code`, `Email`, `Phone_Last4`, `Name`, `Skill_Level`, `Age_Group`, `Positions`, `Status` (`ACTIVE` | `WAITLIST` | `CANCELLED`), `Assigned_Team`, `First_Submitted_At_Ms`, `Updated_At`.

### 4. `Team_Results`
Columns `A:J`: `Cycle_Key`, `Session_Code`, `Team_Status` (`GROUPED` | `CANCELLED_UNDER_MIN`), `Team_Name`, `Player_Order`, `Player_Name`, `Positions`, `Age_Group`, `Skill_Level`, `Generated_At`.

### 5. `Session_Summary`
Columns `A:J`: `Cycle_Key`, `Event_Date`, `Session_Code`, `Session_Title`, `Location`, `Confirmed_Count`, `Waitlist_Count`, `Max_Capacity`, `Team_Count`, `Archived_At`.
