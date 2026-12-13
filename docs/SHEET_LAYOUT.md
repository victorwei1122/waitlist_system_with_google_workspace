# Google Sheets Data Schema (`SHEET_LAYOUT.md` — V1.6.8)

Each environment (`dev`, `qa`, `uat`, `prod`) uses **two decoupled Google Sheets workbooks** configured via Apps Script `ScriptProperties` (`PROFILE_SHEET_ID`, `PROFILE_FORM_URL`, `ENV_NAME`, `ADMIN_PIN`) — never hardcoded in a sheet tab.

---

## Workbook 1: `Player Database Master` (`src/profile-master/ProfileMaster.gs`)

### 1. `Form Responses 1` (Google Form Destination)
Source responses collected from the one-time Player Profile Form (`Timestamp`, `Email Address`, `Preferred Name / WhatsApp Name`, `Age Group`, `Skill Level (1-5)`, `Preferred Position(s)`).

### 2. `Profiles` (Deduplicated Authoritative Player Directory)
Read-only lookup by `src/app/Code.gs` via `PROFILE_SHEET_ID`.
| Col | Header | Notes |
| :---: | :--- | :--- |
| A | `Player_ID` | Permanent UUID generated on first creation; reused on subsequent form updates (`AT-08`, `AT-09`) |
| B | `Email` | Primary key (`trim().toLowerCase()`) |
| C | `Preferred_Name` | Public display name shown on roster & teams |
| D | `Age_Group` | `UNDER_30`, `30_39`, `40_PLUS` |
| E | `Skill_Level_Self` | `1`–`5` self-reported skill (never exposed publicly) |
| F | `Skill_Level_Audit` | Admin-maintained `1`–`5` override (preserved on form re-submission; takes precedence over `Skill_Level_Self`) |
| G | `Preferred_Position` | Normalized comma-separated positions (`GOALKEEPER`, `DEFENSE`, `MIDFIELD`, `FORWARD_STRIKER`, `ANY`) |
| H | `Timestamp` | Latest form submission timestamp |

### 3. `Profile_Audit_Log`
Columns `A:F`: `Timestamp`, `Event_Type` (`PROFILE_CREATED` | `PROFILE_UPDATED`), `Player_ID`, `Email`, `Preferred_Name`, `Details`.

---

## Workbook 2: `MGSA Pickup Master` (`src/app/Code.gs`)

### 1. `Schedule_Rules`
| Col | Header | Default (`WED_PM` / `SAT_AM` / `SUN_AM`) | Description |
| :---: | :--- | :--- | :--- |
| A | `Session_Code` | `WED_PM`, `SAT_AM`, `SUN_AM` | Unique session identifier (`?session=SAT_AM`) |
| B | `Session_Title` | `Wednesday Evening Pickup`, etc. | Public session title |
| C | `Enabled` | `TRUE` (`THU_SPECIAL` = `FALSE`) | Toggle session visibility |
| D | `Location` | `TBD` | Match venue |
| E | `Clear_Rule` | `Mon 09:00` / `Wed 09:00` / `Thu 09:00` | Cycle boundary rollover |
| F | `Open_Rule` | `Mon 09:00` / `Thu 17:30` / `Fri 17:30` | Sign-up open time (`America/Toronto`) |
| G | `Close_Rule` | `Wed 16:30` / `Fri 21:00` / `Sat 21:00` | Sign-up close time |
| H | `Event_Rule` | `Wed 17:30` / `Sat 07:30` / `Sun 07:30` | Match kickoff time |
| I | `Min_Team_Players` | `10` | Minimum ACTIVE players to form teams |
| J | `Players_Per_Team` | `12` | Players per team (`24` for 2 teams, `48` for 4 teams) |
| K | `Team_Count_Threshold` | `40` | Total active+waitlist threshold to switch `2 -> 4` teams |
| L | `Default_Team_Count` | `2` | Base team count (`2` or `4`) |
| M | `Team_Generation_Delay_Minutes` | `120` | Delay after `Open_Rule` before Phase B Snake Draft |
| N | `Roster_Freeze_Hours` | `1` | Pre-kickoff freeze window (`ROSTER_FROZEN`) |

### 2. `Registrations`
Columns `A:L` (zero proxy/operator columns per `AT-43`):
`Cycle_Key`, `Session_Code`, `Player_ID`, `Email`, `Preferred_Name`, `Age_Group`, `Skill_Level_Effective`, `Preferred_Position`, `Status` (`ACTIVE` | `WAITLIST` | `CANCELLED`), `First_Submitted_At`, `Queue_Entered_At`, `Updated_At`.

### 3. `Team_Board`
Columns `A:F`:
`Cycle_Key`, `Session_Code`, `All_Players`, `Auto_Teams`, `Manual_Teams` *(range-protected for admins only; never overwritten by auto-rebuilds)*, `Final_Status` (`''` | `FINALIZED`).

### 4. `Audit_Log`
Columns `A:K`:
`Timestamp`, `Cycle_Key`, `Session_Code`, `Event_Type`, `Actor_Role`, `Player_ID`, `Target_Email`, `Target_Name`, `Prev_Status`, `New_Status`, `Details`.
