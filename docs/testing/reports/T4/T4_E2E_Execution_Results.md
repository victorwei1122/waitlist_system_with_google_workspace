# T4 E2E Execution Results

- **Target Environment:** `QA` (`https://script.google.com/macros/s/AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec`)
- **Playwright Config:** `playwright.config.js` (`@playwright/test`, `channel: 'chrome'`, headless Chrome)
- **Command Executed:** `E2E_RUN_MUTATIONS=1 npm run test:e2e` (`EXIT_CODE=0`, `1.5m` / `88s`)
- **Raw Log:** [`runs/2026-12-06_1533/t4_e2e_mutations_output.log`](runs/2026-12-06_1533/t4_e2e_mutations_output.log)
- **Summary Counts:** **`4` passed (`J1`, `J2`, `J3`, `J4`), `0` failed, `0` skipped**

## Journey Execution Table

| Journey ID | Related ATs | Description | Status | Duration | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **J1** | Isolation / `#envBadge` | Loads live `QA` `/exec`, verifies `#envBadge` = `qa`, and confirms `#tabAdmin` is absent | **`PASS`** | `4.9s` | Live `HtmlService` iframe rendered `Index.html` with `QA` badge. |
| **J2** | `AT-42`, `AT-44` | Multi-context anonymous access (`2` independent `browser.newContext()`) + `OPEN`/`CLOSED` control check | **`PASS`** | `5.0s` | Both anonymous contexts loaded `QA` independently. |
| **J3** | Admin Console | Loads live `QA` `/exec?page=admin`, unlocks with `ADMIN_PIN`, verifies Auto Teams, **Waiting List — Last-Minute Replacement Order**, and **Match Settings** | **`PASS`** | `6.6s` | Live `google.script.run` `getAdminData` succeeded against `QA` sheets. |
| **J4** | `AT-12`, `AT-14`, `AT-36` | Multi-player synthetic concurrent submit (`SYNTH-E2E-1`, `SYNTH-E2E-2`, `SYNTH-E2E-3`) + same-player concurrent double-submit idempotency + cleanup | **`PASS`** | `1.2m` | 3 seeded synthetic profiles in `Player Database Master [QA]` submitted concurrently across 3 browser contexts with zero duplicates, then 2 contexts submitted `SYNTH-E2E-1` simultaneously (1 roster entry), followed by full cancellation cleanup verified in `Registrations`. |
