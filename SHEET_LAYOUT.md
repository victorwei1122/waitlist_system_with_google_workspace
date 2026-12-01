# Sheet Layout & Cell Coordinate Map

This document defines the exact tab names, cell coordinates, formulas, and formatting used by [Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/Code.gs).

> **Note:** Running `setupTriggers()` or clicking **Signup Admin → Initialize / Repair Sheet Tabs** in Google Sheets creates and formats `Settings`, `Live Roster`, and `Attendance Archive` automatically using these exact coordinates.

---

## Tab 1: `Settings` (Admin Control Panel)

Co-admins edit **only cells `B2:B8`** (highlighted yellow) to configure the event and its recurring weekly schedule. Each standalone workbook (`Wednesday`, `Saturday`, `Sunday`) uses the exact same layout.

| Cell | Label (`Col A`) | Value / Formula (`Col B`) | Notes / Formula (`Col C`) | Format & Validation |
| :--- | :--- | :--- | :--- | :--- |
| `A1:C1` | *(Merged Header)* | `EVENT CONTROL PANEL (Co-Admins: Edit Highlighted Cells B2:B8 Only)` | — | Bold white text on `#1a73e8` |
| `A2:C2` | `Event Name` | `Sunday Morning Soccer` | `Shown on Form title & chat announcement` | `B2` editable text |
| `A3:C3` | `Date & Time` | `2026-12-06 08:30 AM` | `Auto-advances after cleanup (or edit manually for special dates)` | `B3` Plain Text (`@`) |
| `A4:C4` | `Location` | `Oakville Field #2` | `Shown on Form description & Live Roster` | `B4` editable text |
| `A5:C5` | `Max Capacity` | `14` | `Positive integer; extra signups go to Waitlist` | `B5` Integer `>= 1` validation (`0` format) |
| `A6:C6` | `Event Day` | `Sunday` | `Target weekday (Wednesday / Saturday / Sunday)` | `B6` Dropdown (`Sunday`..`Saturday`) |
| `A7:C7` | `Event Start Time` | `08:30 AM` | `Used when auto-advancing Date & Time` | `B7` Plain Text (`@`) |
| `A8:C8` | `Cleanup Hour (0-23)` | `23` | `End-of-day archive & reset hour (23 = 11 PM-midnight)` | `B8` Integer `0..23` validation |
| `A9:C9` | `Form URL` | *(Auto-filled by script or pasted)* | `Auto-filled after linking Form (used in chat copy-paste)` | Responder URL (`.../viewform`) |
| `A10:C10` | `Round Start Timestamp` | `0` *(or epoch ms set by cleanup)* | `=IF(B10=0,"All responses (Initial round)",IF(ISNUMBER(B10),TEXT(B10/86400000+DATE(1970,1,1),"yyyy-mm-dd hh:mm:ss")&" UTC",""))` | Managed by Apps Script + `PropertiesService` |
| `A11:C11` | `Last Synced` | *(Auto-updated timestamp)* | `Auto-updated by Apps Script` | `yyyy-MM-dd HH:mm:ss` |

---

## Tab 2: `Live Roster` (Multi-Admin Dashboard & Chat Copy-Paste)

`Live Roster` uses fixed side-by-side tables (`Confirmed` in `A:C`, `Waitlist` in `E:G`) so coordinates never shift when `Max Capacity` changes. Full phone numbers **never** appear on this tab.

### Header Block (`A1:C6`)

| Cell | Label (`Col A`) | Value / Formula (`Col B`) | Notes |
| :--- | :--- | :--- | :--- |
| `A1:C1` | *(Merged Header)* | `LIVE EVENT ROSTER` | Bold white text on `#188038` |
| `A2:B2` | `Event Name` | `=Settings!B2` | Live formula |
| `A3:B3` | `Date & Time` | `=IF(Settings!B3="","",IF(ISNUMBER(Settings!B3),TEXT(Settings!B3,"yyyy-mm-dd hh:mm AM/PM"),Settings!B3))` | Handles both text and date serials |
| `A4:B4` | `Location` | `=Settings!B4` | Live formula |
| `A5:B5` | `Spots Filled / Capacity` | `=COUNTA(B10:B)&" / "&Settings!B5` | Live count of populated Confirmed rows |
| `A6:B6` | `Round Status` | *(Written by Apps Script)* | e.g., `Open — 4 spots remaining`, `Full — Waitlist Active (2 waiting)`, or `Round closed & archived. Ready for next event.` |

### Copy-Paste WhatsApp / WeChat Announcement Block (`E1:G6`)

| Cell | Content | Format |
| :--- | :--- | :--- |
| `E1:G1` | `WHATSAPP / WECHAT COPY-PASTE BLOCK (Tap Cell E2 to Copy)` | Merged header, bold white on `#1a73e8` |
| `E2:G6` | *(Merged cell written by `Code.gs`)* | Wrap text, top-aligned, monospace (`Roboto Mono`) |

**Generated `Live Roster!E2` Example:**

```text
📣 Sunday Morning Soccer
📅 2026-12-06 08:30 AM
📍 Oakville Field #2
👥 Spots: 2 / 14

Confirmed (2):
1. Alice (***-1234)
2. Bob (***-5678)

Waitlist: None

Sign Up / Cancel:
https://docs.google.com/forms/d/e/.../viewform
```

### Roster Tables (`Row 8` onward, Frozen Rows `1–9`)

| Range | Section | Columns |
| :--- | :--- | :--- |
| `A8:C8` | `CONFIRMED ROSTER` | Merged banner (`#e6f4ea` / `#137333`) |
| `A9:C9` | Confirmed Headers | `A9`: `Rank` \| `B9`: `Participant (Masked)` \| `C9`: `Submitted At` |
| `A10:C(9+N)` | Confirmed Rows (`1..Max Capacity`) | `1`, `Alice (***-1234)`, `2026-12-03 10:00:00` |
| `D1:D...` | Spacer Column | Width `28px` |
| `E8:G8` | `WAITLIST` | Merged banner (`#fef7e0` / `#b06000`) |
| `E9:G9` | Waitlist Headers | `E9`: `Waitlist #` \| `F9`: `Participant (Masked)` \| `G9`: `Submitted At` |
| `E10:G...` | Waitlist Rows (`1..M`) | `1`, `Charlie (***-9012)`, `2026-12-03 10:15:00` |

---

## Tab 3: `Form Responses 1` (Raw Audit Log)

Created automatically when Google Forms is linked to the spreadsheet. Never delete rows manually; round isolation filters by `Timestamp >= Settings!B10`.

| Column | Header | Source |
| :--- | :--- | :--- |
| `A` | `Timestamp` | Auto-generated by Google Forms |
| `B` | `Name / Nickname` | Form Question 1 (Short Answer, Required) |
| `C` | `Phone Number` | Form Question 2 (Short Answer, Required, Regex `^[0-9+\-\s().]{10,20}$`) |
| `D` | `Action` | Form Question 3 (Multiple Choice, Required: `Sign Up` \| `Cancel`) |

---

## Tab 4: `Attendance Archive` (Historical Log)

Appended automatically at the configured `Event Day` (`Settings!B6`) and `Cleanup Hour` (`Settings!B8`, default `23` = 11:00 PM – midnight) — or via **Signup Admin → Archive & Reset Round Now** — with all finalized `Confirmed` participants before clearing `Live Roster` and advancing `Settings!B3` (`Date & Time`) to next week's date.

| Column | Header (`Row 1`) | Data Written by `Code.gs` | Format |
| :--- | :--- | :--- | :--- |
| `A` | `Event Date` | `Settings!B3` display value | Text |
| `B` | `Event Name` | `Settings!B2` display value | Text |
| `C` | `Location` | `Settings!B4` display value | Text |
| `D` | `Player Name` | Trimmed display name | Text |
| `E` | `Normalized Phone (10-digit)` | Trailing 10 digits (`4165551234`) | **Plain Text (`@`)** to preserve leading zeros |
| `F` | `Archived At` | `yyyy-MM-dd HH:mm:ss` | Timestamp |

---

## Tab 5: `Session Summary` (Event-Level Analytics Log)

Appended at the exact same moment as `Attendance Archive` during each end-of-day refresh (one row per completed event) for attendance tracking, capacity planning, and NotebookLM analysis.

| Column | Header (`Row 1`) | Data Written by `Code.gs` | Notes |
| :--- | :--- | :--- | :--- |
| `A` | `Event Date` | `Settings!B3` display value | e.g., `2026-12-02 07:30 PM` |
| `B` | `Event Day` | `Settings!B6` | `Wednesday`, `Saturday`, or `Sunday` |
| `C` | `Event Name` | `Settings!B2` | e.g., `Wednesday Evening Soccer` |
| `D` | `Location` | `Settings!B4` | e.g., `Oakville Field #2` |
| `E` | `Confirmed Count` | Integer | Total confirmed players at close |
| `F` | `Waitlist Count` | Integer | Total waitlisted players at close |
| `G` | `Max Capacity` | `Settings!B5` | Configured capacity for that session |
| `H` | `Fill Rate` | Percentage string | `Confirmed Count / Max Capacity` (e.g., `100%`) |
| `I` | `Archived At` | `yyyy-MM-dd HH:mm:ss` | Exact refresh timestamp |
