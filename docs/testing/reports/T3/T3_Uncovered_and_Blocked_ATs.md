# T3 Uncovered and Blocked ATs

| AT_ID | Status | Reason / Mock Limitation | Resolution Path |
| :--- | :--- | :--- | :--- |
| **AT-08** | `Not Covered` | `ProfileMaster.gs` has no CommonJS `module.exports` (source untouched in T3) and `onProfileFormSubmit` requires Google Form trigger. | Either add test-only export in `ProfileMaster.gs` or verify directly via QA Form E2E in **T4**. |
| **AT-09** | `Not Covered` | Same as `AT-08`: parent creating child profile via Google Form. | Verify via QA Form E2E in **T4**. |
| **AT-12** | `Partially Covered` | Backend multi-submit works; browser UI multi-player flow in `Index.html` is not exercised by Node.js. | Add Playwright UI journey against `QA` Web App in **T4**. |
| **AT-14** | `Partially Covered` | Sequential Submit/Cancel verified locally; real concurrent `ScriptLock` interleaving cannot be simulated in single-threaded Node.js. | Add concurrent request test against `QA` Web App in **T4**. |
| **AT-33** | `Partially Covered` | App code preservation of `Manual_Teams` verified locally; real Google Sheets Range Protection enforcement requires Google Sheets. | Verify Range Protection in `MGSA Pickup Master [QA]` in **T4**. |
| **AT-36** | `Not Covered` | Real concurrent `Submit` requests under `ScriptLock` cannot be proven with local mocks. | Run parallel HTTP requests against `QA` Web App in **T4**. |
| **AT-44** | `Not Covered` | `CLOSED` page disabled UI controls in `Index.html` require a real DOM/browser. | Add Playwright assertion on `CLOSED` session in **T4**. |
