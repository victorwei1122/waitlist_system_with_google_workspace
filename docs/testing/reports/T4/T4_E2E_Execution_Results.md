# T4 E2E Execution Results

- **Target Environment:** `QA` (`https://script.google.com/macros/s/AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec`)
- **Playwright Config:** `playwright.config.js` (`@playwright/test`, `channel: 'chrome'`, headless Chrome)
- **Command Executed:** `E2E_RUN_MUTATIONS=1 npm run test:e2e` (`EXIT_CODE=0`, `2.2m` / `132s`)
- **Raw Log:** [`runs/2026-12-06_2120/t4_e2e_full_t0_closure.log`](runs/2026-12-06_2120/t4_e2e_full_t0_closure.log)
- **Summary Counts:** **`7` passed (`J1`–`J7`), `0` failed, `0` skipped**

## Journey Execution Table

| Journey ID | Related ATs / T0 Gaps | Description | Status | Duration | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **J1** | Isolation / `#envBadge` | Loads live `QA` `/exec`, verifies `#envBadge` = `qa`, and confirms `#tabAdmin` is absent | **`PASS`** | `5.0s` | Live `HtmlService` iframe rendered `Index.html` with `QA` badge. |
| **J2** | `AT-42` (`UV-03`) | Multi-context anonymous access (`2` independent `browser.newContext()`) | **`PASS`** | `2.4s` | Both anonymous contexts loaded `QA` independently with zero login. |
| **J3** | Admin Console | Loads live `QA` `/exec?page=admin`, unlocks with `ADMIN_PIN`, verifies Auto Teams, **Waiting List — Last-Minute Replacement Order**, and **Match Settings** | **`PASS`** | `5.3s` | Live `google.script.run` `getAdminData` succeeded against `QA` sheets. |
| **J4** | `AT-12`, `AT-14`, `AT-36` (`UV-01`, `UV-03`) | Multi-player concurrent submit (3 contexts) + same-player concurrent double-submit + **simultaneous conflicting Submit vs Cancel race** + cleanup | **`PASS`** | `1.5m` | Zero duplicate rows under live `ScriptLock`; full cancellation cleanup verified. |
| **J5** | `AT-33`, `AT-40` (`UV-02`) | Live `QA` Sheets API check of `Team_Board.Manual_Teams` Range Protection (Column E, strict non-warning, admin-only) & `America/Toronto` TimeZone | **`PASS`** | `1.6s` | Confirmed `protectedRangeId: 151523081` on Column E and `timeZone: America/Toronto`. |
| **J6** | `AT-44` (`UV-03`) | Creates temporary `CLOSED` QA session `E2E_CLOSED`, opens as anonymous player, asserts `#s1 .b-closed` + `#email`, `.clear-btn`, `.btn-green`, `.btn-red` ALL `disabled`, then disables `E2E_CLOSED` | **`PASS`** | `19.6s` | Deterministic real-browser `CLOSED` control lockout verified live. |
| **J7** | `AT-08`, `AT-09` (`UV-04`) | Live anonymous QA Google Form submission for synthetic Parent & Child (`synth.form.parent.*@example.test`, `synth.form.child.*@example.test`) | **`PASS`** | `6.2s` | Both anonymous submissions accepted and verified in `Player Database Master [QA]`. |
