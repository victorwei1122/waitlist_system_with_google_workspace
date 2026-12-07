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

### 3.1 Roster Freeze Rule, Finalized Vacancy Claiming & Audit Log

1. **Roster Freeze Rule (Highest Priority — `Roster_Freeze_Hours`, default `1` hour):**
   - Configurable per-session parameter `Roster_Freeze_Hours` in `Schedule_Rules` (default `1`).
   - Freeze time: `T_freeze = T_event − Roster_Freeze_Hours × 3600000`.
   - At or after `T_freeze`, the session enters a **one-way `FROZEN` state** for all activities regardless of whether teams were finalized.
   - **Backend-enforced:** All mutating player and admin endpoints (`submitRegistration`, `cancelRegistration`, `claimVacancy`, `adminDropPlayer`, `adminSaveManualTeams`, `adminFinalizeTeams`, `adminLateCancelReplace`, `adminRebuildTeams`) reject requests with **`ROSTER_FROZEN`** and record `ROSTER_FROZEN_REJECTED` in `Audit_Log`. Read-only viewing (`getPageData`, `getAdminData`) remains available.

2. **Finalized-Team Vacancy Claiming (`FINALIZED` → `[VACANT]` → `CLAIMED`):**
   - **Stage 1 — `OPEN` (before `Close_Rule`):** Standard registration, cancellation, automatic FIFO waitlist promotion, and balanced auto-draft.
   - **Stage 2 — `CLOSED_DRAFTING` (after `Close_Rule`, before Admin clicks `Finalize Teams`):** Normal sign-up closes; Admin adjusts teams in `Admin.html` and clicks **`✅ Finalize Teams`** (`Team_Board.Final_Status = FINALIZED`).
   - **Stage 3 — `VACANCY_OPEN` (`FINALIZED` until `T_freeze`):**
     - If an `ACTIVE` player cancels (self-cancel in `Index.html` or Admin drop), their exact slot on their finalized team becomes **`[VACANT]`** (**0 existing players move**, no automatic re-balancing).
     - **Only players currently on `WAITLIST`** can see and claim a `[VACANT]` slot in `Index.html` (`claimVacancy`) on a **First-Come, First-Served (FCFS)** basis.
     - Protected by `LockService.getScriptLock()`: if two waitlisters click simultaneously, only one succeeds (`WAITLIST → ACTIVE`, filling the `[VACANT]` slot in-place and updating team count & skill total); the second receives **`SLOT_ALREADY_TAKEN`**.
     - If multiple `[VACANT]` slots exist, the system automatically places the claimant into whichever open slot best preserves `Headcount → GK → Skill → Position/Age` balance.
     - If the claimant cancels again before `T_freeze`, that slot re-opens as `[VACANT]`. Unclaimed `[VACANT]` slots remain open after `T_freeze`.
   - **Stage 4 — `FROZEN` (`T_freeze` → Kickoff):** Hard lock (`ROSTER_FROZEN`); use the frozen final roster.

3. **Independent `Audit_Log` (No-Show & Dispute Accountability):**
   - Append-only **`Audit_Log`** tab in `MGSA Pickup Master` (`Timestamp`, `Cycle_Key`, `Session_Code`, `Event_Type`, `Actor_Role`, `Target_Player_ID`, `Target_Email`, `Target_Name`, `Prev_Status`, `New_Status`, `Details`) logging `REGISTRATION_CONFIRMED`, `WAITLIST_ADDED`, `REGISTRATION_CANCELLED`, `WAITLIST_PROMOTED`, `ADMIN_DROP`, `MANUAL_TEAMS_UPDATED`, `TEAMS_FINALIZED`, `VACANCY_OPENED`, `VACANCY_CLAIMED`, `VACANCY_CLAIM_REJECTED`, and `ROSTER_FROZEN_REJECTED`.
   - Append-only **`Profile_Audit_Log`** tab in `Player Database Master` (`ProfileMaster.gs`) logging `PROFILE_CREATED` and `PROFILE_UPDATED` across all `Form Responses*` tabs.

---

## 4. Acceptance Criteria (`AT-01` – `AT-56`)

- **`AT-01` – `AT-44`:** Inherited identically from [`docs/TDD_V1.6.7.md`](TDD_V1.6.7.md) (§23).
- **V1.6.8 Extensions (`AT-45` – `AT-56`):**

| ID | Feature / Scenario | Expected Result |
| :--- | :--- | :--- |
| **AT-45** | Split Web App (`Index.html` vs. `Admin.html`) | `GET /exec` renders `Index.html` without `#tabAdmin` or `#sAdminTeams`; `GET /exec?page=admin` renders `Admin.html` PIN gate. |
| **AT-46** | Admin Passcode Gate & Rotation | All `getAdminData` / `admin*` endpoints reject invalid PIN with `UNAUTHORIZED`; `adminChangePin` updates `ADMIN_PIN` in `ScriptProperties`. |
| **AT-47** | Interactive Manual Teams Save & Clear | `adminSaveManualTeams` saves/clears `Manual_Teams` in `Team_Board`; subsequent player registrations still never overwrite `Manual_Teams`. |
| **AT-48** | Admin Match Settings (`Schedule_Rules`) | `adminSaveScheduleRule` validates rule syntax (including `Roster_Freeze_Hours`), updates existing sessions or appends new ad-hoc sessions, and rejects invalid rules with `SCHEDULE_CONFIG_ERROR`. |
| **AT-49** | Admin 1-Click `Drop` & FIFO Promotion (`OPEN`) | During `OPEN`, `adminDropPlayer` sets target player `CANCELLED`, auto-promotes `W1` -> `ACTIVE`, and rebuilds `Team_Board`. |
| **AT-50** | Admin Inline `Skill_Level_Audit` | `adminUpdateSkillAudit` validates `1–5` (or blank), updates `Profiles.Skill_Level_Audit`, clears cache, and refreshes `Registrations` & `Auto_Teams`. |
| **AT-51** | GK-First & Position/Age Balanced Draft | Explicit `GOALKEEPER`s are distributed 1-per-team first; equal-skill players balance `position` & `ageGroup`; pure Snake Draft (`AT-26`, `AT-27`) is preserved when metadata is absent. |
| **AT-52** | `39 -> 40 -> 39` Waitlist Anchor & Flush | `39 -> 40 -> 39` threshold flip preserves original `First_Submitted_At` waitlist order; `SpreadsheetApp.flush()` executes before releasing `ScriptLock`. |
| **AT-53** | Roster Freeze Rule (`Roster_Freeze_Hours = 1`) | At `now >= T_event − Roster_Freeze_Hours`, all mutating player and admin endpoints reject with `ROSTER_FROZEN` and log `ROSTER_FROZEN_REJECTED`; read-only views remain accessible. |
| **AT-54** | Finalized Vacancy Claiming (FCFS + `ScriptLock`) | After `adminFinalizeTeams`, cancellation opens `[VACANT]` without moving existing players; only `WAITLIST` players can claim (`claimVacancy` FCFS); second claimant receives `SLOT_ALREADY_TAKEN`; re-cancellation re-opens `[VACANT]`. |
| **AT-55** | Optimal In-Place Slot Fill (2 or 4 Teams) | `assignLateReplacements` and `claimVacancy` move `0` existing players, prioritize missing `GK` slots, and minimize skill spread & variance across 2 or 4 teams. |
| **AT-56** | Independent `Audit_Log` & `Profile_Audit_Log` | All registration, cancellation, FIFO promotion, finalize, vacancy open/claim/reject, freeze-reject, and profile create/update events are appended to `Audit_Log` / `Profile_Audit_Log`. |
