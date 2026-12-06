# T3 Proposed Exploratory Tests

> **Label:** `PROPOSED — NOT PART OF TDD`  
> These scenarios are AI-discovered risk proposals for owner review and are **not** part of the formal `TDD_V1.6.7.md` acceptance criteria unless explicitly approved.

| Scenario ID | Related TDD / AT | Risk | Preconditions & Synthetic Data | Action | Expected-Result Basis | Layer / Env |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXP-01** | `AT-40` (Fall-back DST) | Spring-forward DST is tested, but Toronto fall-back (Nov, 2:00 AM repeated hour) could shift `Cycle_Key` or close times by 1h. | Synthetic weekly rule spanning first Sunday of November. | Call `computeCycleWindow` before and after 02:00 AM EDT/EST transition. | Local wall-clock times remain `07:30` / `17:30` EST. | L1 / Local Mock (`PROPOSED — NOT PART OF TDD`) |
| **EXP-02** | `Code.gs:configureEnvironment` | Missing or whitespace `ScriptProperties` in `QA`/`DEV` could silently fall back to `PROD` `PROFILE_SHEET_ID`. | Mock `PropertiesService` returning `""` or `'   '`. | Call `getEnvName_()`, `getProfileSheetId_()`. | Falls back cleanly or alerts in non-prod startup check. | L2 / Local Mock (`PROPOSED — NOT PART OF TDD`) |
| **EXP-03** | `Index.html` (`#envBadge`) | Testers could confuse `QA` with `PROD` if `#envBadge` fails to render on non-prod. | Open `QA` Web App URL (`config/env/qa.json`). | Load page in Playwright and inspect `#envBadge`. | `#envBadge` is visible with text `QA`. | L4 / QA Playwright (`PROPOSED — NOT PART OF TDD`) |
