/**
 * Deterministic synthetic fixtures and environment setup/teardown helpers.
 * All data is synthetic; never use real participant emails or production IDs.
 */

const {
  MockSheet,
  MockSpreadsheet,
  createGasGlobals,
  clearGasGlobals,
} = require('../mocks/gasMocks');

const PROFILE_HEADERS = [
  'Player_ID',
  'Email',
  'Preferred_Name',
  'Age_Group',
  'Skill_Level_Self',
  'Skill_Level_Audit',
  'Preferred_Position',
  'Timestamp',
];

function buildSyntheticProfiles(count = 15) {
  const rows = [PROFILE_HEADERS];
  for (let i = 1; i <= count; i++) {
    rows.push([
      `SYNTH-PID-${i}`,
      `synth.player${i}@example.test`,
      `SynthPlayer${i}`,
      i % 2 === 0 ? '40_PLUS' : 'UNDER_30',
      ((i - 1) % 5) + 1,
      '',
      'MIDFIELD',
      new Date('2026-12-01T10:00:00Z'),
    ]);
  }
  return rows;
}

const SYNTH_ADMIN_PIN = 'synth-test-pin-0000';

function createTestEnv(app, { profileCount = 15, envName = 'qa', adminPin = SYNTH_ADMIN_PIN } = {}) {
  app.resetProfileCacheForTests_();
  const mainSs = new MockSpreadsheet('SYNTH-MAIN');
  const profileSs = new MockSpreadsheet('SYNTH-PROFILES');
  const profileSheetId = 'SYNTH-PROFILE-SHEET-ID';

  profileSs.sheets.push(new MockSheet('Profiles', buildSyntheticProfiles(profileCount)));

  const initialProps = {
    ENV_NAME: envName,
    PROFILE_SHEET_ID: profileSheetId,
    PROFILE_FORM_URL: 'https://example.test/synthetic-form',
  };
  if (adminPin) {
    initialProps.ADMIN_PIN = adminPin;
  }

  const controls = createGasGlobals({
    mainSs,
    profileSs,
    profileSheetId,
    initialProps,
  });

  app.setupSystem();

  return {
    mainSs,
    profileSs,
    ...controls,
    teardown: () => clearGasGlobals(),
  };
}

module.exports = {
  PROFILE_HEADERS,
  SYNTH_ADMIN_PIN,
  buildSyntheticProfiles,
  createTestEnv,
};
