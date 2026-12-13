# Co-Admin Quickstart & Web App Deployment Guide (V1.6.8)

## 1. Deploy from This Repository (`clasp` Workflow)

All production and non-production code lives under `src/app/` (`Code.gs`, `Index.html`, `Admin.html`, `appsscript.json`) and `src/profile-master/` (`ProfileMaster.gs`, `appsscript.json`).

1. **Authenticate `clasp` once:**
   ```bash
   npx @google/clasp login
   ```
2. **Verify locally before pushing:**
   ```bash
   npm run lint
   npm test
   ```
3. **Push or deploy to an isolated environment** (`dev`, `qa`, `uat`, or `prod` from `main` only):
   ```bash
   npm run deploy:dev   # Push src/app/ + src/profile-master/ and update DEV deployment
   npm run deploy:qa    # Promote to QA
   ```
   See [`docs/ENVIRONMENTS.md`](ENVIRONMENTS.md) and [`docs/LINKS_AND_SYSTEM_GUIDE.md`](LINKS_AND_SYSTEM_GUIDE.md) for all environment URLs and Script IDs.

---

## 2. One-Time Environment Initialization (Fail-Closed)

1. Open the target environment's **MGSA Pickup Master** sheet → **Extensions → Apps Script → Project Settings → Script Properties** and set:
   - `ENV_NAME` (`dev`, `qa`, `uat`, or `prod`)
   - `PROFILE_SHEET_ID` (matching `config/env/<env>.json`)
   - `PROFILE_FORM_URL` (matching `config/env/<env>.json`)
   - `ADMIN_PIN` (environment-specific passcode — **never** commit to Git)
2. Reload the spreadsheet and run **Signup Admin → Setup / Repair Sheets (TDD V1.6.8)** (`setupSystem_`).
   - Creates/verifies `Schedule_Rules`, `Registrations`, `Team_Board`, and `Audit_Log`, removes legacy prototype tabs/triggers (zero time-based triggers required in V1.6.8), and protects `Team_Board!Manual_Teams`.
3. In the matching **Player Database Master** sheet, run **Profile Admin → Setup Profiles Tab & Form Sync Trigger** (`setupProfileMaster`) once.

---

## 3. Web App URLs (Split Player & Admin Apps — `AT-45`)

- **Player Web App:** `GET /exec` (optional `?session=SAT_AM` deep link) — renders `src/app/Index.html` with zero admin controls.
- **Admin Console:** `GET /exec?page=admin` — renders PIN-gated `src/app/Admin.html` (`Team Management`, `Player Roster`, `Audit Log`, `Match Settings`).

---

## 4. Routine Co-Admin Configuration (`Schedule_Rules` or Admin Console)

Manage sessions either in the **Match Settings** tab of the Admin Console (`GET /exec?page=admin`) or directly in `Schedule_Rules`:
- **`Open_Rule` / `Close_Rule` / `Event_Rule` / `Clear_Rule`:** Weekly (`Wed 17:30`, `Sat 07:30`) or one-time (`YYYY-MM-DD HH:MM`) rules evaluated in `America/Toronto`.
- **`Min_Team_Players` (`10`), `Players_Per_Team` (`12`), `Team_Count_Threshold` (`40`), `Default_Team_Count` (`2`):** Two-phase capacity (2 teams for `< 40` active/waitlist total; 4 teams at `>= 40`).
- **`Team_Generation_Delay_Minutes` (`120`):** Phase A (headcount only) → Phase B (Snake Draft auto-teams).
- **`Roster_Freeze_Hours` (`1`):** Locks all roster and team mutations `1` hour before kickoff (`ROSTER_FROZEN`).
