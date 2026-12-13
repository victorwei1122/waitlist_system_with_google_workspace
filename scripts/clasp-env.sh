#!/usr/bin/env bash
set -euo pipefail

ENV_NAME="${1:-}"
ACTION="${2:-push}"

case "$ENV_NAME" in
  dev|qa|uat|prod) ;;
  *)
    echo "Usage: $0 <dev|qa|uat|prod> [push|deploy|open]" >&2
    exit 1
    ;;
esac

if [[ "$ENV_NAME" == "prod" && ( "$ACTION" == "push" || "$ACTION" == "deploy" ) ]]; then
  CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
  if [[ "$CURRENT_BRANCH" != "main" ]]; then
    echo "Error: PROD push/deploy is restricted to the 'main' branch (current: ${CURRENT_BRANCH})." >&2
    exit 1
  fi
fi

CLASP_FILE="config/clasp/${ENV_NAME}.json"
if [[ ! -f "$CLASP_FILE" ]]; then
  echo "Missing $CLASP_FILE" >&2
  exit 1
fi

if grep -q "REPLACE_WITH_" "$CLASP_FILE"; then
  echo "Error: $CLASP_FILE still has a placeholder scriptId." >&2
  echo "Open the ${ENV_NAME} MGSA Pickup Master sheet -> Extensions -> Apps Script -> Project Settings," >&2
  echo "copy its Script ID into $CLASP_FILE (and config/env/${ENV_NAME}.json), then re-run." >&2
  exit 1
fi

cp "$CLASP_FILE" .clasp.json
cleanup() {
  rm -f .clasp.json src/app/EnvConfig.gs
}
trap cleanup EXIT

node scripts/generate-env-config.js "$ENV_NAME"

if command -v clasp >/dev/null 2>&1; then
  CLASP_CMD="clasp"
else
  CLASP_CMD="npx --yes @google/clasp"
fi

case "$ACTION" in
  push)
    $CLASP_CMD push -f
    ;;
  deploy)
    $CLASP_CMD push -f
    DEPLOYMENT_ID=$(node -e "
      const fs = require('fs');
      const p = 'config/env/${ENV_NAME}.json';
      if (!fs.existsSync(p)) process.exit(0);
      const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (cfg.deploymentId) { process.stdout.write(cfg.deploymentId); process.exit(0); }
      const m = String(cfg.webAppUrl || '').match(/\/macros\/s\/([^/]+)\/exec/);
      if (m) process.stdout.write(m[1]);
    ")
    if [[ -n "$DEPLOYMENT_ID" ]]; then
      $CLASP_CMD deploy -i "$DEPLOYMENT_ID" --description "${ENV_NAME} $(date +%Y-%m-%d_%H:%M)"
    else
      $CLASP_CMD deploy --description "${ENV_NAME} $(date +%Y-%m-%d_%H:%M)"
    fi
    ;;
  open)
    $CLASP_CMD open
    ;;
  *)
    echo "Unknown action: $ACTION (expected push, deploy, or open)" >&2
    exit 1
    ;;
esac

if [[ "$ACTION" == "push" || "$ACTION" == "deploy" ]]; then
  PROFILE_SCRIPT_ID=$(node -e "
    const fs = require('fs');
    const p = 'config/env/${ENV_NAME}.json';
    if (!fs.existsSync(p)) process.exit(0);
    const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
    const id = String(cfg.profileScriptId || '').trim();
    if (id && !id.startsWith('REPLACE_WITH_')) process.stdout.write(id);
  ")
  if [[ -n "$PROFILE_SCRIPT_ID" ]]; then
    echo "Pushing src/profile-master/ to ${ENV_NAME} Profile Script (${PROFILE_SCRIPT_ID})..."
    printf '{"scriptId":"%s","rootDir":"src/profile-master"}\n' "$PROFILE_SCRIPT_ID" > .clasp.json
    $CLASP_CMD push -f
  else
    echo "Skipping ProfileMaster.gs push for ${ENV_NAME} (profileScriptId not set in config/env/${ENV_NAME}.json)."
  fi
fi
