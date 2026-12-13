const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const pm = require('../../src/profile-master/ProfileMaster.gs');
const { MockSheet, MockSpreadsheet, createGasGlobals, clearGasGlobals } = require('../mocks/gasMocks');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L2 Integration — ProfileMaster.gs Form Sync, UUID Reuse & Child Profiles (AT-08, AT-09)', () => {
  afterEach(() => {
    clearGasGlobals();
  });

  it('AT-08 / AT-09: generates independent UUIDs for parent & child, reuses Player_ID on form update, and preserves Skill_Level_Audit', () => {
    const profileBook = new MockSpreadsheet('QA-PROFILE-MASTER');
    const formHeaders = [
      'Timestamp',
      'Email Address',
      'Preferred Name / WhatsApp Name',
      'Age Group',
      'Skill Level (1-5)',
      'Preferred Position(s)',
    ];
    const respSheet = new MockSheet('Form Responses 1', [
      formHeaders,
      [new Date('2026-12-01T10:00:00Z'), 'parent@example.test', 'Parent One', '40+', 3, 'Defense'],
      // Parent creates child profile with child's email -> independent UUID (AT-09)
      [new Date('2026-12-01T10:05:00Z'), 'child@example.test', 'Child One', 'Under 30', 2, 'Forward / Striker'],
    ]);
    profileBook.sheets.push(respSheet);

    createGasGlobals({ mainSs: profileBook });
    pm.setupProfileMaster();

    const profilesSheet = profileBook.getSheetByName('Profiles');
    assert.equal(profilesSheet.getLastRow(), 3); // header + parent + child

    const initialRows = profilesSheet.getRange(2, 1, 2, 8).getValues();
    const parentPid = initialRows[0][0];
    const childPid = initialRows[1][0];
    assert.ok(parentPid.length > 10);
    assert.ok(childPid.length > 10);
    assert.notEqual(parentPid, childPid); // Independent Player_IDs (AT-09)

    // Admin sets Skill_Level_Audit = 5 on parent in Profiles col 6
    profilesSheet.getRange(2, 6).setValue(5);

    // Parent re-submits form with updated WhatsApp name and self-skill 4 (case-insensitive email) (AT-08)
    respSheet.getRange(4, 1, 1, 6).setValues([
      [new Date('2026-12-02T12:00:00Z'), '  PARENT@Example.TEST ', 'Parent Updated', '40+', 4, 'Midfield'],
    ]);
    pm.onProfileFormSubmit();

    assert.equal(profilesSheet.getLastRow(), 3); // Still 2 logical players (no duplicate row!)
    const updatedParent = profilesSheet.getRange(2, 1, 1, 8).getValues()[0];
    assert.equal(updatedParent[0], parentPid); // Existing Player_ID retained (AT-08)
    assert.equal(updatedParent[2], 'Parent Updated');
    assert.equal(updatedParent[4], 4); // Skill_Level_Self updated
    assert.equal(updatedParent[5], 5); // Admin Skill_Level_Audit preserved!
    assert.equal(updatedParent[6], 'MIDFIELD');

    // AT-56: Verify Profile_Audit_Log records PROFILE_CREATED (parent + child) and PROFILE_UPDATED (parent)
    const auditSheet = profileBook.getSheetByName('Profile_Audit_Log');
    assert.ok(auditSheet, 'Profile_Audit_Log sheet must be created');
    const auditRows = auditSheet.getRange(2, 1, auditSheet.getLastRow() - 1, 6).getValues();
    const createdEvents = auditRows.filter((r) => r[1] === 'PROFILE_CREATED');
    const updatedEvents = auditRows.filter((r) => r[1] === 'PROFILE_UPDATED');
    assert.equal(createdEvents.length, 2, 'Expected 2 PROFILE_CREATED events (parent + child)');
    assert.equal(updatedEvents.length, 1, 'Expected 1 PROFILE_UPDATED event for parent update');
    assert.equal(updatedEvents[0][2], parentPid);
    assert.equal(updatedEvents[0][3], 'parent@example.test');

    // F-09: Re-syncing unchanged historical Form Responses must emit 0 phantom PROFILE_UPDATED rows
    pm.syncAllFormResponsesToProfiles();
    const auditRowsAfterResync = auditSheet.getRange(2, 1, auditSheet.getLastRow() - 1, 6).getValues();
    assert.equal(
      auditRowsAfterResync.filter((r) => r[1] === 'PROFILE_UPDATED').length,
      1,
      'Unchanged re-sync must not emit phantom PROFILE_UPDATED rows'
    );

    // P1: Verify Profile_Audit_Log write failures are surfaced (never silently swallowed)
    const origAuditGetRange = auditSheet.getRange.bind(auditSheet);
    auditSheet.getRange = (...args) => {
      const r = origAuditGetRange(...args);
      r.setValues = () => { throw new Error('Simulated Profile_Audit_Log write failure'); };
      return r;
    };
    respSheet.getRange(5, 1, 1, 6).setValues([
      [new Date('2026-12-03T10:00:00Z'), 'third@example.test', 'Third Player', 'Under 30', 3, 'Midfield'],
    ]);
    assert.throws(
      () => pm.onProfileFormSubmit(),
      /PROFILE_AUDIT_WRITE_FAILED/,
      'Profile_Audit_Log write failures must be surfaced'
    );
  });
});

describe('L2 Integration — Environment Configuration & Lock Timeout Safety (AT-35)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('configureEnvironment updates PropertiesService and falls back cleanly when unset', () => {
    env = createTestEnv(app, { profileCount: 3, envName: 'dev' });
    assert.equal(app.getEnvName_(), 'dev');

    app.configureEnvironment('uat', 'UAT-SHEET-ID', 'https://example.test/uat-form');
    assert.equal(app.getEnvName_(), 'uat');
    assert.equal(app.getProfileSheetId_(), 'UAT-SHEET-ID');
    assert.equal(app.getProfileFormUrl_(), 'https://example.test/uat-form');
  });

  it('AT-35: cancelRegistration and rebuildTeams return LOCK_TIMEOUT without mutating sheets when lock unavailable', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const sub = app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    assert.equal(sub.regStatus, 'ACTIVE');

    env.setLockAvailable(false);
    const can = app.cancelRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    assert.equal(can.ok, false);
    assert.equal(can.code, 'LOCK_TIMEOUT');

    const reb = app.rebuildTeams('SAT_AM', sub.payload.sessionMeta.cycleKey, tOpen);
    assert.equal(reb.ok, false);
    assert.equal(reb.code, 'LOCK_TIMEOUT');

    // Player 1 remains ACTIVE (zero mutation occurred during lock timeout)
    env.setLockAvailable(true);
    assert.equal(app.checkProfile('synth.player1@example.test', 'SAT_AM', tOpen).regStatus, 'ACTIVE');
  });
});
