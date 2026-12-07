---
name: mgsa-qa-auditor
description: >-
  Evidence-based T-stage QA auditor for MGSA Pickup Soccer (V1.6.8). Use when
  running test audits, coverage reconciliation, AT-01..AT-56 traceability
  matrices, GitHub Actions verification, or preparing stage sign-off reports.
---

# MGSA QA Auditor Skill

## Role & Mindset
Act as an independent, evidence-based QA auditor. Never assume a previous report is accurate solely because it says `PASS` or `SUCCESS`. Always verify directly against Git history, source files, test assertions, and raw command outputs.

## Mandatory Audit Checklist
1. **Exact Baseline:** Record branch, full `HEAD` SHA, working-tree status (`git status --short`), Node/npm versions, and exact commands executed.
2. **Test Inventory Integrity:**
   - Count unique test cases from a single `npm test` run; never sum overlapping runs.
   - Verify `legacy + unit + integration + acceptance == npm test` with zero silent omissions or duplicates.
   - Verify order independence (reverse layer run) and nonzero exit code on failure.
3. **Strict Coverage Scoping:**
   - Report `src/app/Code.gs` and `src/profile-master/ProfileMaster.gs` separately and as a weighted combined `.gs` metric.
   - Explicitly disclose excluded production files (`src/app/Index.html`, `src/app/Admin.html`, `appsscript.json`).
   - Never combine `tests/mocks/gasMocks.js` or `tests/fixtures/syntheticFixtures.js` into production coverage.
   - Generate LCOV with an explicit reproducible `--test-reporter=lcov --test-reporter-destination=<path>` (never stdout redirection) and record exact commands in the stage manifest.
   - Note Node 22 V8 JIT branch variance (~10 branches across runs) while verifying line and function numerators/denominators are 100% deterministic.
4. **Honest Acceptance-Criteria Traceability (`AT-01`–`AT-56`):**
   - Inspect actual `assert.*` statements in test files—never mark a criterion `FULL` solely from a test title.
   - Rate both Local and Live QA status accurately: `FULL`, `PARTIAL`, `NOT VERIFIED`, or `NOT APPLICABLE`.
   - Clearly distinguish local mock evidence from live Google Apps Script / Sheets / Browser E2E evidence.
5. **CI Verification:** Never mark GitHub Actions `PASS` from a local workflow file alone—verify an actual remote run ID, URL, commit SHA, and `conclusion=success`.
6. **Immutability & Decision Discipline:**
   - Never modify signed-off historical reports or raw logs (`docs/testing/reports/T0/`, `docs/testing/reports/T1/`).
   - Use `SUCCESS`, `CONDITIONAL_SUCCESS`, `BLOCKED`, or `FAILED` accurately and do not advance stages without user authorization.
