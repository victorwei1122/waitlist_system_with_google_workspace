#!/usr/bin/env node
/**
 * Generates src/app/EnvConfig.gs from config/env/<env>.json (single source of truth)
 * before `clasp push` / `clasp deploy` runs in local npm or GitHub Actions.
 */
const fs = require('node:fs');
const path = require('node:path');

const envName = process.argv[2];
if (!envName || !/^(dev|qa|uat|prod)$/.test(envName)) {
  console.error('Usage: node scripts/generate-env-config.js <dev|qa|uat|prod>');
  process.exit(1);
}

const envDir = path.join(__dirname, '..', 'config', 'env');
const targetFile = path.join(envDir, `${envName}.json`);
if (!fs.existsSync(targetFile)) {
  console.error(`Missing environment config: ${targetFile}`);
  process.exit(1);
}

const targetCfg = JSON.parse(fs.readFileSync(targetFile, 'utf8'));
const byMasterSheetId = {};
for (const file of fs.readdirSync(envDir)) {
  if (!file.endsWith('.json')) continue;
  const cfg = JSON.parse(fs.readFileSync(path.join(envDir, file), 'utf8'));
  if (cfg.pickupMasterSheetId) {
    byMasterSheetId[cfg.pickupMasterSheetId] = {
      env: cfg.env,
      profileSheetId: cfg.profileSheetId,
      profileFormUrl: cfg.profileFormUrl,
    };
  }
}

const payload = {
  ENV_NAME: targetCfg.env,
  PROFILE_SHEET_ID: targetCfg.profileSheetId,
  PROFILE_FORM_URL: targetCfg.profileFormUrl,
  ENV_BY_MASTER_SHEET_ID: byMasterSheetId,
};

const outPath = path.join(__dirname, '..', 'src', 'app', 'EnvConfig.gs');
const banner = '// Auto-generated from config/env/*.json by scripts/generate-env-config.js. Do not edit manually.\n';
fs.writeFileSync(outPath, `${banner}const GENERATED_ENV_CONFIG = ${JSON.stringify(payload, null, 2)};\n`, 'utf8');
console.log(`Generated ${path.relative(process.cwd(), outPath)} for env="${envName}".`);
