---
name: mgsa-release-guard
description: >-
  Environment safety, CI/CD, and clasp deployment guard for MGSA Pickup Soccer.
  Use before running any live E2E test, GitHub push, or Google Apps Script
  deployment across DEV, QA, UAT, or PROD.
---

# MGSA Release & Environment Guard Skill

## Environment Isolation Rules
| Environment | Config File | Purpose | Automated Test Allowed? |
| :--- | :--- | :--- | :---: |
| `DEV` | `config/env/dev.json` | Developer sandbox | Manual / dev checks |
| `QA` | `config/env/qa.json` | Live Playwright E2E (`npm run test:e2e`) | **YES (Synthetic data only)** |
| `UAT` | `config/env/uat.json` | Organizer / pre-release acceptance | Manual UAT only |
| `PROD` | `config/env/prod.json` | Live MGSA community pickup soccer | **NEVER** |

## Branch & Deployment Policy (`.github/workflows/deploy.yml`)
- **Non-Prod (`dev`, `qa`, `uat`):** Deployable from feature branches or `main` for testing.
- **`PROD`:** Strictly restricted to deployments from `main` only (enforced in workflow since commit `c9899f1`).

## Pre-Commit & Pre-Push Checklist
1. Inspect `git status --short` and `git diff --cached --stat`.
2. Run `git diff --cached --check` to catch whitespace/conflict issues in edited source/doc files.
3. Confirm no secrets, `.clasprc.json`, real player PII, or unintended files are staged.
4. Confirm `npm test` exits `0` locally before pushing.
5. Never push, merge, deploy via `clasp` or `.github/workflows/deploy.yml`, or alter `PROD` config without explicit user authorization.

## Live QA E2E (`npm run test:e2e`) Rules
- Verify `config/env/qa.json` is the target (never `PROD`).
- Use only synthetic emails (`*@example.test`) and clean up temporary rules (e.g., disable `E2E_CLOSED`) after execution.
- Note known operational prerequisite: `onProfileFormSubmit` triggers in `DEV`/`QA`/`UAT` require one-time owner OAuth consent inside each `Player Database Master` Apps Script editor.
