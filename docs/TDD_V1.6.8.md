# Technical Design Document — MGSA Pickup Soccer Registration & Balanced Team System

- **Version:** `1.6.8` (Supersedes `V1.6.7` for active development and release)
- **Baseline Reference:** [`docs/TDD_V1.6.7.md`](TDD_V1.6.7.md) (preserved as archived V1.6.7 baseline)
- **Date:** December 2026
- **Runtime:** Google Apps Script (`V8`), `HtmlService`, Google Sheets, Google Forms, `America/Toronto`

---

## 1. Summary of Changes from V1.6.7 -> V1.6.8

1. **Split Player & Admin Web App (`Index.html` vs. `Admin.html`):**
   - `GET /exec` serves **`Index.html`** (Player-only: Match Hero -> Sign Up / Cancel -> Live Roster; zero admin controls).
   - `GET /exec?page=admin` serves **`Admin.html`** (Co-Admin Console, gated server-side by `ADMIN_PIN` in `PropertiesService`).
2. **Player UX Enhancements (`Index.html`):**
   - 1-tap **Quick Select** chips from `localStorage` (`recentEmails`).
   - Clickable **Google Maps** link on the match `Location`.
   - Accidental cancel confirmation dialog (`Cancel spot for <Name>?`).
   - Post-action confirmation banner and `"Updated HH:MM"` freshness indicator.
3. **Admin Console Capabilities (`Admin.html` + `Code.gs`):**
   - **Tab 1 (`Auto & Manual Teams + Roster`):**
     - `Auto-Generated Teams` with Rebuild, WhatsApp copy (with configurable **Jersey Color** tags), and 1-click **`Start Manual Editor from Auto Teams`**.
     - Interactive **Manual Team Adjustment** (`A`/`B`/`C`/`D` assignment buttons, search + `Unassigned Only` filter, live Draft Skill totals, raw text toggle, Save/Clear overrides).
     - **Waiting List — Last-Minute Replacement Order** (`W1`, `W2`, ...) displayed directly beneath Manual Team Adjustment for last-minute dropouts who did not cancel in the Web App.
     - **Live Player Roster** with 1-click **`Drop`** (`adminDropPlayer`, auto-promoting `W1` FIFO) and inline **`Skill_Level_Audit` (`1–5`)** editor (`adminUpdateSkillAudit`, updating `Profiles` and rebuilding `Registrations`/`Auto_Teams`).
   - **Tab 2 (`Match Settings`):** Full UI CRUD for `Schedule_Rules` (`adminSaveScheduleRule`, creating/updating weekly or ad-hoc sessions without opening Google Sheets) and `Admin Passcode` rotation (`adminChangePin`).
4. **Goalkeeper-First & Position/Age-Balanced Snake Draft (`Code.gs`):**
   - When `GOALKEEPER` / `position` / `ageGroup` metadata is present, `generateSnakeDraftTeams` distributes explicit `GOALKEEPER`s 1-per-team first, then runs Snake Draft on outfield players with deterministic position and age-group balance tie-breakers.
   - When metadata is absent, it falls back identically to pure `A, B, B, A` / `A, B, C, D, D, C, B, A` Snake Draft (`AT-26`, `AT-27`).
5. **Concurrency, Persistence & OAuth Hardening (`Code.gs` & `appsscript.json`):**
   - `lookupProfile_(email)` runs **before** acquiring `ScriptLock` in `mutateRegistration_`, eliminating external `openById()` latency inside the lock.
   - `reconcileAndRebuildInternal_` defers row updates and flushes all modified `Registrations` rows in **one** contiguous `setValues()` batch (`flushRegistrationsBatch_`).
   - Excess `ACTIVE -> WAITLIST` demotions preserve `ex.v.Queue_Entered_At || ex.v.First_Submitted_At` to prevent `39 -> 40 -> 39` threshold flip-flop priority loss.
   - `SpreadsheetApp.flush()` (`flushSafely_()`) is called before `lock.releaseLock()` on every write path.
   - Removed unused `https://www.googleapis.com/auth/forms` OAuth scope from `src/app/appsscript.json`.
6. **4-Environment SDLC (`dev`, `qa`, `uat`, `prod`) & Automated CI/CD:**
   - Single source of truth in `config/env/{dev,qa,uat,prod}.json` and `config/clasp/{dev,qa,uat,prod}.json`.
   - `scripts/clasp-env.sh` runs `scripts/generate-env-config.js` to inject `src/app/EnvConfig.gs` at push/deploy time and pushes both `src/app/` and `src/profile-master/` (`ProfileMaster.gs`).
   - Non-`prod` environments render a colored `#envBadge` (`DEV`, `QA`, `UAT`) in both `Index.html` and `Admin.html`.
   - GitHub Actions: `.github/workflows/test.yml` (L1–L3 Node tests on push/PR) and `.github/workflows/deploy.yml` (auto-deploy `dev` on `main`, manual `workflow_dispatch` for `qa`/`uat`/`prod`).

---

## 2. System Architecture & Endpoints

```mermaid
flowchart LR
  Player["📱 Player Browser\nGET /exec (Index.html)\nSign Up + Live Roster"]
  Admin["🛡️ Admin Browser\nGET /exec?page=admin (Admin.html)\nPIN Gate + Teams + Settings"]
  Form["📝 Google Form\nOne-Time Profile Survey"]
  GAS["⚙️ Apps Script (Code.gs)\nScriptLock + Batch Writes + flush()"]
  DB[("🗄️ Player Database Master\nProfiles + ProfileMaster.gs")]
  AppSheet[("🗄️ MGSA Pickup Master\nSchedule_Rules · Registrations · Team_Board")]

  Player <-->|"google.script.run"| GAS
  Admin <-->|"PIN + google.script.run"| GAS
  Form -->|"onFormSubmit"| DB
  GAS <-->|"Read / Skill Audit Write"| DB
  GAS <-->|"Locked Batch Read/Write"| AppSheet
```

---

## 3. Data & Rules Contract (Inherited from V1.6.7 + V1.6.8 Extensions)

- **Spreadsheets & Tabs:** Unchanged from V1.6.7 (`Schedule_Rules`, `Registrations`, `Team_Board` in `MGSA Pickup Master`; `Profiles`, `Form Responses 1` in `Player Database Master`).
- **Two-Phase Capacity & FIFO Waitlist:** Unchanged (`Phase A` uncapped until `T_open + Delay` & `>= Min_Team_Players`; `Phase B` switches between `2` teams `< Team_Count_Threshold` [default `40`] and `4` teams `>= Team_Count_Threshold`, `Capacity = Team_Count × Players_Per_Team`).
- **Demotion Anchor Rule (V1.6.8):** On `ACTIVE -> WAITLIST` demotion during threshold reduction or capacity decrease, `Queue_Entered_At` preserves `ex.v.Queue_Entered_At || ex.v.First_Submitted_At || new Date(nowMs + i)`.
- **`Manual_Teams` Protection:** Automatic system rebuilds (`SUBMIT`, `CANCEL`, `REBUILD`, `ADMIN_DROP` during `OPEN`, `SKILL_AUDIT`) **never** overwrite `Team_Board.Manual_Teams`. Only explicit admin actions (`adminSaveManualTeams`, `adminLateCancelReplace`, or `adminDropPlayer` during `CLOSED` late-cancellation mode) update `Manual_Teams`.

### 3.1 Late Cancellation & Frozen-Roster In-Place Replacement (Final Hour)

Automatic FIFO waitlist pulling has a strict deadline at **`Close_Rule` (1 hour before kickoff)**. Once teams are published in the final hour, running a full automatic re-draft or silently auto-pulling waitlisters causes unnecessary disruption and no-shows.

- **Time-Window Phases (`getLateCancellationPhase`):**
  | Phase | Window | Behavior |
  | :--- | :--- | :--- |
  | **`NORMAL`** | Sign-up `OPEN` (`> 1 hr` before kickoff, before `Close_Rule`) | Standard automatic FIFO promotion from waitlist into the live roster + balanced draft. |
  | **`LATE_CANCELLATION`** | Sign-up `CLOSED` (`< 1 hr` before kickoff, `Close_Rule` → `Event_Rule`) | **Automatic waitlist pulling stops.** If a player cancels, their spot is released while existing teams stay **frozen**. Waitlist players decide among themselves in the **WhatsApp group** who claims the open spot(s); the Admin checks `Sub In` for the volunteer(s) and places them via **In-Place Optimal Placement**. |
  | **`POST_KICKOFF`** | `now ≥ Event_Rule` | Cancellations recorded only; no new replacements placed. |

- **Frozen-Roster Optimal Slot Placement (`assignLateReplacements` / `adminLateCancelReplace`):**
  - Supports **single or batch** dropouts and WhatsApp waitlist volunteers across **2 or 4 teams**, as well as **two-step** workflows (release the spot first, then sub in the WhatsApp volunteer minutes later).
  - **0 existing players move** across teams.
  - Evaluates all permutations of `{Selected Waitlist Volunteers} → {Open Team Slots}` (for `≤ 6` slots; greedy fallback for `> 6`) minimizing:
    1. **Headcount spread** (`max(size) - min(size)`) — keeps team sizes even on partial fills (`m < k`).
    2. **Goalkeeper (`GK`) coverage** — if a team lost its only GK and a volunteer is a GK, places them there first.
    3. **Skill spread & variance** across all 2 or 4 teams.
    4. **Position & Age-Group overlap** (tie-breaker).
  - Saves the resulting frozen teams to `Team_Board.Manual_Teams` (single source of truth) and returns a copyable group-chat summary (`summaryText`).

---

## 4. Acceptance Criteria (`AT-01` – `AT-55`)

- **`AT-01` – `AT-44`:** Inherited identically from [`docs/TDD_V1.6.7.md`](TDD_V1.6.7.md) (§23).
- **V1.6.8 Extensions (`AT-45` – `AT-55`):**

| ID | Feature / Scenario | Expected Result |
| :--- | :--- | :--- |
| **AT-45** | Split Web App (`Index.html` vs. `Admin.html`) | `GET /exec` renders `Index.html` without `#tabAdmin` or `#sAdminTeams`; `GET /exec?page=admin` renders `Admin.html` PIN gate. |
| **AT-46** | Admin Passcode Gate & Rotation | All `getAdminData` / `admin*` endpoints reject invalid PIN with `UNAUTHORIZED`; `adminChangePin` updates `ADMIN_PIN` in `ScriptProperties`. |
| **AT-47** | Interactive Manual Teams Save & Clear | `adminSaveManualTeams` saves/clears `Manual_Teams` in `Team_Board`; subsequent player registrations still never overwrite `Manual_Teams`. |
| **AT-48** | Admin Match Settings (`Schedule_Rules`) | `adminSaveScheduleRule` validates rule syntax, updates existing sessions or appends new ad-hoc sessions, and rejects invalid rules with `SCHEDULE_CONFIG_ERROR`. |
| **AT-49** | Admin 1-Click `Drop` & FIFO Promotion (`OPEN`) | During `OPEN`, `adminDropPlayer` sets target player `CANCELLED`, auto-promotes `W1` -> `ACTIVE`, and rebuilds `Team_Board`. |
| **AT-50** | Admin Inline `Skill_Level_Audit` | `adminUpdateSkillAudit` validates `1–5` (or blank), updates `Profiles.Skill_Level_Audit`, clears cache, and refreshes `Registrations` & `Auto_Teams`. |
| **AT-51** | GK-First & Position/Age Balanced Draft | Explicit `GOALKEEPER`s are distributed 1-per-team first; equal-skill players balance `position` & `ageGroup`; pure Snake Draft (`AT-26`, `AT-27`) is preserved when metadata is absent. |
| **AT-52** | `39 -> 40 -> 39` Waitlist Anchor & Flush | `39 -> 40 -> 39` threshold flip preserves original `First_Submitted_At` waitlist order; `SpreadsheetApp.flush()` executes before releasing `ScriptLock`. |
| **AT-53** | 1-Hour Auto-Pull Deadline | `getLateCancellationPhase` classifies `NORMAL` (`OPEN`, auto-pull active), `LATE_CANCELLATION` (`CLOSED`, `< 1 hr` auto-pull stopped), and `POST_KICKOFF` accurately. |
| **AT-54** | Frozen-Roster Batch Replacement (2 or 4 Teams) | `assignLateReplacements` moves `0` existing players, prioritizes missing `GK` slots, minimizes skill spread & variance across 2 or 4 teams, and outputs a copyable group-chat summary. |
| **AT-55** | Final-Hour Spot Release & WhatsApp Claim Fill | Within 1 hour of kickoff (`CLOSED`), `adminDropPlayer` releases the spot on the frozen team without auto-pulling from waitlist; `adminLateCancelReplace` places WhatsApp-claimed waitlist volunteer(s) into open slot(s) and saves authoritative `Manual_Teams`. |
