# Environments Guide (`dev`, `qa`, `uat`, `prod`)

All 4 environments share the exact same codebase (`src/app/Code.gs`, `src/app/Index.html`, `src/app/Admin.html`, `src/app/appsscript.json`, `src/profile-master/ProfileMaster.gs`) and are isolated by Google Drive folder, Sheets, Form, and Apps Script `ScriptProperties`.

---

## 1. Environment Registry

| Env | Drive Folder | Pickup Master Sheet | Player Database Sheet | Profile Form |
| :--- | :--- | :--- | :--- | :--- |
| **dev** | [`MGSA_Pickup_Events_DEV`](https://drive.google.com/drive/folders/18bcF1TKxB9Y80eJPFTG9smiOMay5-R9a) | [`MGSA Pickup Master [DEV]`](https://docs.google.com/spreadsheets/d/10hEqcYPq45Ng9V5O7hCm1jfWQSmGB8duVhO-9Zam6xk/edit) | [`Player Database Master [DEV]`](https://docs.google.com/spreadsheets/d/1zUS8cSRWVOKRCCHBpcYsVB8_dH5v8cmvk9sIDFzLn0k/edit) | [`Survey [DEV]`](https://docs.google.com/forms/d/1d6mcnfxSOvlP5ANcn22RxJL0-2RbHATwCU35dgxixAc/viewform) |
| **qa** | [`MGSA_Pickup_Events_QA`](https://drive.google.com/drive/folders/10FfLsJQabzPqkI4ujmtE-eFsaCcmFfCR) | [`MGSA Pickup Master [QA]`](https://docs.google.com/spreadsheets/d/1jq_08WE3XJN0Lq9wmdxLdD7bVq_FqOjiDvhTpvCxK88/edit) | [`Player Database Master [QA]`](https://docs.google.com/spreadsheets/d/115qXFj69qrKgzi1nRwQ8g0e_Hrl0jvSndX7-2GdwKJE/edit) | [`Survey [QA]`](https://docs.google.com/forms/d/13rncgC5S2sEsp-uoFfwuhPHokGHw2ghibcDlZgF7_bc/viewform) |
| **uat** | [`MGSA_Pickup_Events_UAT`](https://drive.google.com/drive/folders/1L7CjO3WgAbuSVJH_b96L2Lm585YZQfKX) | [`MGSA Pickup Master [UAT]`](https://docs.google.com/spreadsheets/d/1oBrJG1NjIPG6WpIlfzh3QmykzEjn0BG5MCxoUwQPMfQ/edit) | [`Player Database Master [UAT]`](https://docs.google.com/spreadsheets/d/1h46eRDhtjNSzoCfdXa_JxVjny26PKEvBW1CozppE7eI/edit) | [`Survey [UAT]`](https://docs.google.com/forms/d/1cjkHizNiE9CncKiY4DlPHCjqfo0kwS7AMHklbsoW1uo/viewform) |
| **prod** | [`MGSA_Pickup_Events`](https://drive.google.com/drive/folders/1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A) | [`MGSA Pickup Master`](https://docs.google.com/spreadsheets/d/1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA/edit) | [`Player Database Master`](https://docs.google.com/spreadsheets/d/1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c/edit) | [`Survey [PROD]`](https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform) |

Machine-readable configs live in [`config/env/`](../config/env/).

---

## 2. How Environment Isolation Works in Code

- [`src/app/Code.gs`](../src/app/Code.gs) reads `ENV_NAME`, `PROFILE_SHEET_ID`, `PROFILE_FORM_URL`, and `ADMIN_PIN` from `PropertiesService.getScriptProperties()` (with bound-sheet lookup via `EnvConfig.gs` strictly matched by `masterSheetId`). **Unconfigured or unrecognized sheets fail closed (`ENV_NOT_CONFIGURED`, zero implicit `prod` fallback).**
- Admin endpoints require an explicit `ADMIN_PIN` initialized in `ScriptProperties` (no hardcoded default PIN; returns `ADMIN_PIN_NOT_INITIALIZED` when unset).
- Non-`prod` environments automatically display a `[DEV]`, `[QA]`, or `[UAT]` badge in the top bar and page title ([`src/app/Index.html`](../src/app/Index.html) & [`src/app/Admin.html`](../src/app/Admin.html)).

---

## 3. One-Time Activation Checklist (for `dev`, `qa`, `uat`)

1. **Enable Apps Script API & login to `clasp`** (once on your machine):
   - Enable the Apps Script API at <https://script.google.com/home/usersettings>.
   - Run `npx @google/clasp login`.
2. **Link each copied sheet's bound Script ID**:
   - Open `MGSA Pickup Master [DEV]` (and `[QA]`, `[UAT]`) -> **Extensions -> Apps Script -> Project Settings**.
   - Copy the **Script ID** into `config/clasp/<env>.json` and `config/env/<env>.json`.
3. **Push code & set Script Properties per env**:
   - Run `npm run push:dev` (and `push:qa`, `push:uat`).
   - In each Apps Script editor -> **Project Settings -> Script Properties**, set:
     - `ENV_NAME`: `dev` / `qa` / `uat` / `prod`
     - `PROFILE_SHEET_ID`: from `config/env/<env>.json`
     - `PROFILE_FORM_URL`: from `config/env/<env>.json`
     - `ADMIN_PIN`: strong environment-specific admin passcode (never committed to Git)
   - Or run private helper `configureEnvironment_(envName, profileSheetId, profileFormUrl, adminPin)` once in the Apps Script editor.
4. **Create Web App deployments**:
   - In each Apps Script editor -> **Deploy -> New deployment -> Web app** (`Execute as: Me`, `Who has access: Anyone`).
   - Save the resulting `/exec` URL in `config/env/<env>.json` (`webAppUrl`).
   - For `Player Database Master [DEV/QA/UAT]`, run `Profile Admin -> Setup Profiles Tab & Form Sync Trigger` once so form submissions sync to `Profiles`.

---

## 4. Daily Workflow

```bash
npm run lint          # Static syntax check on src/**/*.gs
npm test              # Run local L1–L3 tests
npm run push:dev      # Push src/app/* + src/profile-master/* to dev
npm run deploy:dev    # Push + update Web App deployment in dev
npm run deploy:qa     # Promote to qa
npm run deploy:uat    # Promote to uat
npm run deploy:prod   # Promote to prod (requires 'main' branch + explicit authorization)
```

---

## 5. Automated GitHub Actions Deployments (`.github/workflows/deploy.yml`)

- **Auto-Deploy to `dev`:** Pushing changes in `src/app/**`, `config/clasp/**`, or `scripts/clasp-env.sh` to `main` runs `npm test` and then deploys to **`dev`**.
- **Manual Promotion (`qa`, `uat`, `prod`):** In GitHub **Actions -> Deploy Apps Script -> Run workflow**, choose `environment` (`dev` | `qa` | `uat` | `prod`) and `action` (`deploy` | `push`).
- **In-Place `/exec` URL Updates:** `scripts/clasp-env.sh` extracts the deployment ID from `config/env/<env>.json` (`webAppUrl`) and passes `-i <deploymentId>` to `clasp deploy` so your existing `/exec` URLs stay intact.

### One-Time GitHub Setup
1. Log in to `clasp` locally (`npx @google/clasp login`), then copy the contents of `~/.clasprc.json`.
2. In your GitHub repo -> **Settings -> Secrets and variables -> Actions -> New repository secret**, create **`CLASPRC_JSON`** with the contents of `~/.clasprc.json`.
3. *(Recommended)* In **Settings -> Environments**, create environments `dev`, `qa`, `uat`, and `prod`, and enable **Required reviewers** on `prod` (and `uat`) so production deployments always require explicit human approval.
