# T4 Handoff and Owner Decisions

## 1. Next Steps to Complete Live `QA` E2E Execution
1. Deploy the latest `src/app/` (`Code.gs`, `Index.html`, `Admin.html`, generated `EnvConfig.gs`) to **QA** via GitHub Actions (`Deploy Apps Script` -> `qa`) or `npm run deploy:qa`.
2. Run `npm run test:e2e` to execute `J1`–`J3` against live `QA` in headless Chrome.
3. Seed one synthetic profile in `Player Database Master [QA]` (e.g., `synth.player1@example.test`) and run `E2E_RUN_MUTATIONS=1 npm run test:e2e` to verify `J4` (`AT-12`, `AT-14`, `AT-36`).
