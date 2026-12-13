# MGSA Pickup Soccer — Lessons Learned & Gotchas (`LESSONS_AND_GOTCHAS.md`)

Hard-won technical, testing, and operational lessons from building and auditing V1.6.7 -> V1.6.8.

---

## 1. Google Apps Script & Backend Gotchas
- **Stale `CANCELLED` Status Across Cycles:** `checkProfile` must never carry over a stale `CANCELLED` registration from before the current session's `Open_Rule`, and `Final_Status` must clear cleanly on cycle rollover (regression covered in `tests/unit/late_cancellation.test.js`).
- **Cache-Miss Bypass on New Profiles:** When a player is not found in the cached `Profiles` map (`PROFILE_NOT_FOUND`), bypass `CacheService` and re-read `Profiles` directly so players who just submitted the Google Form can sign up immediately without waiting for cache TTL expiry.
- **39 -> 40 -> 39 Threshold Flip (`AT-52`):** Crossing `Team_Count_Threshold` (`40`) and dropping back to `39` must preserve the original `First_Submitted_At` waitlist ordering without shuffling queue priority.
- **10 PIN-Gated Admin Endpoints (`AT-46`):** `src/app/Code.gs` exposes `10` PIN-gated endpoints (`getAdminData` + `9` `admin*` functions, including `adminChangePin`). When auditing or adding tests, verify all `10`, not a subset.
- **Live `onProfileFormSubmit` Trigger OAuth:** In each environment (`DEV`, `QA`, `UAT`, `PROD`), the spreadsheet owner must run `Profile Admin -> Setup Profiles Tab & Form Sync Trigger` once inside `Player Database Master` to grant OAuth consent for live Form-to-`Profiles` auto-sync.

---

## 2. Node 22 Testing & V8 Coverage Gotchas
- **Explicit LCOV Destination Flag:** Always generate LCOV with `--test-reporter=lcov --test-reporter-destination=<path>` instead of redirecting stdout, so test log output never contaminates the `.lcov` file.
- **Strict Production Scope:** Always pass `--test-coverage-exclude="tests/**"` when reporting production `.gs` coverage. Never merge `tests/mocks/gasMocks.js` or `tests/fixtures/syntheticFixtures.js` into production coverage, and always disclose that `Index.html` and `Admin.html` are excluded from Node V8 coverage.
- **V8 JIT Branch Count Variance:** Node 22 V8 lazy-JIT compilation can cause minor branch denominator fluctuations (~10 branches across runs), while line (`LF`/`LH`) and function (`FNF`/`FNH`) counts remain 100% deterministic.

---

## 3. Live Playwright E2E (`QA`) Gotchas
- **Nested Apps Script Iframes:** Google Apps Script Web Apps render inside nested `sandboxFrame` -> `userHtmlFrame` iframes; Playwright locators in `tests/e2e/qa_e2e.spec.js` must target the inner frame.
- **Mutation Mode & Cleanup:** Read-only E2E runs `J1`–`J3`, `J5`; full mutation runs (`E2E_ADMIN_PIN=<qa-pin> E2E_RUN_MUTATIONS=1 npm run test:e2e`) run `J1`–`J8` against `QA` only and must disable/clean up temporary test rules (`E2E_CLOSED`, `E2E_VACANCY`) before exiting.
- **Local Mocks vs. Live Cloud Evidence:** Local `gasMocks.js` proves deterministic logic only—real `ScriptLock` concurrency (`AT-14`, `AT-36`, `AT-54`) and real Sheets `Range.protect()` (`AT-33`) can only be proven in live `QA` E2E.

---

## 4. CI/CD & Multi-Agent Review Workflow
- **Branch Deployment Policy (`.github/workflows/deploy.yml`, commit `c9899f1`):** Feature branches may deploy to `dev`, `qa`, or `uat` for testing, but **`prod` strictly requires deployment from `main`**.
- **Two-Agent Sign-Off Culture:** Stage deliverables are frequently cross-audited by an external reviewer (e.g., GPT). Keep stage reports self-contained, cite exact commit SHAs, raw log paths, and GitHub Actions run URLs, distinguish `FULL` vs. `PARTIAL` honestly, and clearly state working-tree cleanliness (`git status --short`).
