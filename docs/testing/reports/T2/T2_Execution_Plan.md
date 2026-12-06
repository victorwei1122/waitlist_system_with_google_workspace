# T2 Execution Plan

- **Stage:** `T2` — Unit and Backend Integration Tests
- **Authorization:** User request (`2026-12-05T20:18:20-05:00`)
- **Runner:** `node --test` + `--experimental-test-coverage` (Node.js `v22.17.0`)

## 1. Tasks
1. Add CommonJS `module.exports` block to `src/profile-master/ProfileMaster.gs` and export `configureEnvironment`, `getEnvName_`, `getProfileSheetId_`, `getProfileFormUrl_` in `src/app/Code.gs`.
2. Implement L1 unit suite `tests/unit/helpers_and_rules.test.js` covering email/age/position normalization, `calculateCapacity`, DST/schedule rules, `evaluateAutoTeams` (`AT-17`, `AT-41`), `generateSnakeDraftTeams` (`AT-26`–`AT-28`), `validateManualTeams` (`AT-29`–`AT-31`), and `REG_HEADERS` (`AT-43`).
3. Implement L2 backend integration suite `tests/integration/profile_master_and_backend.test.js` covering `ProfileMaster.gs` form sync, UUID reuse on update (`AT-08`), independent child `Player_ID` generation (`AT-09`), `Skill_Level_Audit` preservation, `PropertiesService` environment config, and `LOCK_TIMEOUT` zero-write enforcement (`AT-35`).
4. Run `npm test` and `node --test --experimental-test-coverage`, capturing raw outputs to `docs/testing/reports/T2/runs/2026-12-05_2020_81dd3df/`.
5. Generate `T2_Test_Inventory.csv`, `T2_Test_Execution_Results.md`, `T2_Failure_Analysis.md`, `T2_Test_Implementation_Report.md`, `T2_Execution_Report.md`, `T2_Run_Manifest.json`, and `T2_Handoff_and_Decisions.md`.
