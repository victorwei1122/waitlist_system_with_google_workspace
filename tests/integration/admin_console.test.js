const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L2/L3 Admin Console — PIN Auth, Manual Teams Editor & Schedule_Rules Management', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('Player Index.html contains no Admin tab or team-split section and doGet() routes Player vs Admin templates (AT-45)', () => {
    const html = fs.readFileSync(path.join(__dirname, '../../src/app/Index.html'), 'utf8');
    assert.equal(html.includes('tabAdmin'), false);
    assert.equal(html.includes('sAdminTeams'), false);
    assert.equal(html.includes('sRoster'), true);

    const adminHtml = fs.readFileSync(path.join(__dirname, '../../src/app/Admin.html'), 'utf8');
    assert.equal(adminHtml.includes('Waiting List — Last-Minute Replacement Order'), true);

    // Direct local doGet() routing verification (AT-45)
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const playerOut = app.doGet();
    assert.equal(playerOut._templateName, 'Index');
    assert.ok(playerOut.getTitle().includes('MGSA Pickup Soccer'));
    assert.ok(playerOut._templateVars.initialPayloadJson, 'Player doGet() should hydrate initialPayloadJson');

    const adminOut = app.doGet({ parameter: { page: 'admin', session: 'SAT_AM' } });
    assert.equal(adminOut._templateName, 'Admin');
    assert.ok(adminOut.getTitle().includes('MGSA Admin Console'));
    assert.ok(adminOut._templateVars.adminBootJson.includes('"SAT_AM"'));
  });

  it('enforces ADMIN_PIN on all 10 admin endpoints, rejects uninitialized PIN (P0), and allows rotation (AT-46)', () => {
    // P0: Uninitialized ADMIN_PIN must fail closed with ADMIN_PIN_NOT_INITIALIZED (no hardcoded default PIN)
    env = createTestEnv(app, { profileCount: 5, envName: 'qa', adminPin: '' });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    assert.equal(app.getAdminData('any-uninitialized-pin', 'SAT_AM', tOpen).code, 'ADMIN_PIN_NOT_INITIALIZED');
    assert.equal(app.adminSaveManualTeams('any-uninitialized-pin', 'SAT_AM', '', tOpen).code, 'ADMIN_PIN_NOT_INITIALIZED');
    assert.equal(app.adminChangePin('any-uninitialized-pin', 'newpin99').code, 'ADMIN_PIN_NOT_INITIALIZED');
    env.teardown();

    // Initialized ADMIN_PIN: all 10/10 PIN-gated endpoints must reject wrong PIN with UNAUTHORIZED
    env = createTestEnv(app, { profileCount: 5, envName: 'qa', adminPin: 'synth-test-pin-0000' });
    assert.equal(app.getAdminData('wrong', 'SAT_AM', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminSaveManualTeams('wrong', 'SAT_AM', '', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminFinalizeTeams('wrong', 'SAT_AM', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminRebuildTeams('wrong', 'SAT_AM', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminSaveScheduleRule('wrong', {}, tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminChangePin('wrong', 'soccer99').code, 'UNAUTHORIZED');
    assert.equal(app.adminDropPlayer('wrong', 'SAT_AM', 'synth.player1@example.test', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminLateCancelReplace('wrong', 'SAT_AM', ['synth.player1@example.test'], [], tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminUpdateSkillAudit('wrong', 'synth.player1@example.test', 4, tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.adminRecordNoShow('wrong', 'SAT_AM', 'synth.player1@example.test', 'note', tOpen).code, 'UNAUTHORIZED');

    // Valid passcode works, then rotate to custom PIN
    assert.equal(app.getAdminData('synth-test-pin-0000', 'SAT_AM', tOpen).ok, true);
    assert.equal(app.adminChangePin('synth-test-pin-0000', 'soccer99').ok, true);
    assert.equal(app.getAdminData('synth-test-pin-0000', 'SAT_AM', tOpen).code, 'UNAUTHORIZED');
    assert.equal(app.getAdminData('soccer99', 'SAT_AM', tOpen).ok, true);
  });

  it('fails closed without PROD fallback when environment is unconfigured (P0)', () => {
    const { MockSpreadsheet, createGasGlobals } = require('../mocks/gasMocks');
    const unknownSs = new MockSpreadsheet('UNCONFIGURED-LOCAL-SHEET-999');
    const openedSheetIds = [];
    env = { teardown: () => require('../mocks/gasMocks').clearGasGlobals() };
    createGasGlobals({ mainSs: unknownSs, initialProps: {} });
    const origOpenById = global.SpreadsheetApp.openById;
    global.SpreadsheetApp.openById = (id) => {
      openedSheetIds.push(id);
      return origOpenById(id);
    };

    app.resetProfileCacheForTests_();
    assert.equal(app.getEnvName_(), 'unconfigured');
    assert.equal(app.getProfileSheetId_(), '');
    assert.equal(app.getProfileFormUrl_(), '');

    const res = app.checkProfile('synth.player1@example.test');
    assert.equal(res.ok, false);
    assert.equal(openedSheetIds.length, 0, 'Unconfigured environment must never attempt to open a PROD sheet');
  });

  it('auto-detects dev/qa/uat/prod Profile DB and Form URL from bound MGSA Pickup Master Sheet ID with zero manual ScriptProperties', () => {
    const { MockSpreadsheet, createGasGlobals } = require('../mocks/gasMocks');
    const qaMaster = new MockSpreadsheet('1jq_08WE3XJN0Lq9wmdxLdD7bVq_FqOjiDvhTpvCxK88'); // QA Pickup Master Sheet ID
    env = { teardown: () => require('../mocks/gasMocks').clearGasGlobals() };
    createGasGlobals({ mainSs: qaMaster, initialProps: {} }); // Empty ScriptProperties!

    assert.equal(app.getEnvName_(), 'qa');
    assert.equal(app.getProfileSheetId_(), '115qXFj69qrKgzi1nRwQ8g0e_Hrl0jvSndX7-2GdwKJE');
    assert.match(app.getProfileFormUrl_(), /1FAIpQLSeQcr_RcHmpGxh7Vjolc1U4DAre5-jOGwDBMvKzBB9WqyPE4g/);
  });

  it('saves and clears Manual_Teams via adminSaveManualTeams while keeping auto-rebuild protection', () => {
    env = createTestEnv(app, { profileCount: 12, envName: 'qa' });
    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    for (let i = 1; i <= 10; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 100));
    }

    const manualText = [
      'Team A:',
      'SynthPlayer1 | synth.player1@example.test',
      'SynthPlayer2 | synth.player2@example.test',
      'SynthPlayer3 | synth.player3@example.test',
      'SynthPlayer4 | synth.player4@example.test',
      'SynthPlayer5 | synth.player5@example.test',
      '',
      'Team B:',
      'SynthPlayer6 | synth.player6@example.test',
      'SynthPlayer7 | synth.player7@example.test',
      'SynthPlayer8 | synth.player8@example.test',
      'SynthPlayer9 | synth.player9@example.test',
      'SynthPlayer10 | synth.player10@example.test',
    ].join('\n');

    const saved = app.adminSaveManualTeams('synth-test-pin-0000', 'SAT_AM', manualText, tPhaseB);
    assert.equal(saved.ok, true);
    assert.equal(saved.pageData.manualTeams.status, 'VALID');
    assert.equal(saved.rawManualTeams, manualText);

    // Subsequent player sign-up never overwrites saved Manual_Teams
    app.submitRegistration('SAT_AM', 'synth.player11@example.test', new Date(tPhaseB.getTime() + 5000));
    const afterSub = app.getAdminData('synth-test-pin-0000', 'SAT_AM', tPhaseB);
    assert.equal(afterSub.rawManualTeams, manualText);
    assert.equal(afterSub.pageData.manualTeams.status, 'NEEDS_REVIEW');

    // Admin clears Manual_Teams override
    const cleared = app.adminSaveManualTeams('synth-test-pin-0000', 'SAT_AM', '', tPhaseB);
    assert.equal(cleared.ok, true);
    assert.equal(cleared.pageData.manualTeams.status, 'EMPTY');
  });

  it('updates existing Schedule_Rules and creates new ad-hoc sessions without opening Google Sheets', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const now = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    // Reject invalid rule syntax before touching sheet
    const bad = app.adminSaveScheduleRule('synth-test-pin-0000', {
      sessionCode: 'SAT_AM',
      sessionTitle: 'Saturday Pickup',
      enabled: true,
      location: 'Mattamy Field 1',
      openRule: 'INVALID_DATE_FORMAT',
      closeRule: 'Sat 06:30',
      eventRule: 'Sat 07:30',
      clearRule: 'Sat 09:30',
      minTeamPlayers: 10,
      playersPerTeam: 12,
      teamCountThreshold: 40,
      defaultTeamCount: 2,
      teamGenerationDelayMinutes: 120,
    }, now);
    assert.equal(bad.ok, false);
    assert.equal(bad.code, 'SCHEDULE_CONFIG_ERROR');

    // Update SAT_AM location & Players_Per_Team
    const updated = app.adminSaveScheduleRule('synth-test-pin-0000', {
      sessionCode: 'SAT_AM',
      sessionTitle: 'Saturday Morning Pickup',
      enabled: true,
      location: 'Mattamy Sports Park — Field 2',
      openRule: 'Wed 19:30',
      closeRule: 'Sat 06:30',
      eventRule: 'Sat 07:30',
      clearRule: 'Sat 09:30',
      minTeamPlayers: 10,
      playersPerTeam: 11,
      teamCountThreshold: 40,
      defaultTeamCount: 2,
      teamGenerationDelayMinutes: 90,
    }, now);
    assert.equal(updated.ok, true);
    assert.equal(updated.pageData.sessionMeta.location, 'Mattamy Sports Park — Field 2');
    assert.equal(updated.pageData.rosterStats.playersPerTeam, 11);

    // Create brand-new one-time Friday ad-hoc session
    const created = app.adminSaveScheduleRule('synth-test-pin-0000', {
      sessionCode: 'FRI_SPECIAL',
      sessionTitle: 'Friday Night Lights',
      enabled: true,
      location: 'Paramount Fine Foods Centre',
      openRule: '2026-12-03 09:00',
      closeRule: '2026-12-04 19:00',
      eventRule: '2026-12-04 20:00',
      clearRule: '2026-12-03 09:00',
      minTeamPlayers: 10,
      playersPerTeam: 10,
      teamCountThreshold: 36,
      defaultTeamCount: 2,
      teamGenerationDelayMinutes: 60,
    }, now);
    assert.equal(created.ok, true);
    assert.equal(created.scheduleRules.some((r) => r.sessionCode === 'FRI_SPECIAL'), true);
    assert.equal(created.pageData.sessionMeta.sessionCode, 'FRI_SPECIAL');
  });

  it('adminDropPlayer removes ACTIVE player and auto-promotes W1 FIFO, and adminUpdateSkillAudit updates Profiles', () => {
    env = createTestEnv(app, { profileCount: 12, envName: 'qa' });
    const sched = env.mainSs.getSheetByName('Schedule_Rules');
    sched.getRange(3, 10).setValue(5); // Players_Per_Team = 5 -> 2 teams = 10 capacity

    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    for (let i = 1; i <= 11; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 100));
    }
    assert.equal(app.checkProfile('synth.player11@example.test', 'SAT_AM', tPhaseB).regStatus, 'WAITLIST');

    // Drop player 1 -> W1 (player 11) auto-promoted to ACTIVE
    const dropped = app.adminDropPlayer('synth-test-pin-0000', 'SAT_AM', 'synth.player1@example.test', new Date(tPhaseB.getTime() + 5000));
    assert.equal(dropped.ok, true);
    assert.equal(app.checkProfile('synth.player1@example.test', 'SAT_AM', tPhaseB).regStatus, 'CANCELLED');
    assert.equal(app.checkProfile('synth.player11@example.test', 'SAT_AM', tPhaseB).regStatus, 'ACTIVE');

    // Inline Skill_Level_Audit update on player 2 -> reflects in Profiles and adminData
    const audited = app.adminUpdateSkillAudit('synth-test-pin-0000', 'synth.player2@example.test', 5, new Date(tPhaseB.getTime() + 6000));
    assert.equal(audited.ok, true);
    const p2 = audited.activePlayers.find((p) => p.email === 'synth.player2@example.test');
    assert.equal(p2.skill, 5);
  });

  it('generateSnakeDraftTeams distributes Goalkeepers 1-per-team first and balances positions/age groups', () => {
    const players = [
      { email: 'gk1@example.test', name: 'GK1', skill: 5, firstMs: 1, position: 'GOALKEEPER', ageGroup: '30_39' },
      { email: 'gk2@example.test', name: 'GK2', skill: 4, firstMs: 2, position: 'GOALKEEPER', ageGroup: '40_PLUS' },
      { email: 'd1@example.test', name: 'D1', skill: 3, firstMs: 3, position: 'DEFENSE', ageGroup: '40_PLUS' },
      { email: 'd2@example.test', name: 'D2', skill: 3, firstMs: 4, position: 'DEFENSE', ageGroup: 'UNDER_30' },
      { email: 'f1@example.test', name: 'F1', skill: 3, firstMs: 5, position: 'FORWARD_STRIKER', ageGroup: 'UNDER_30' },
      { email: 'f2@example.test', name: 'F2', skill: 3, firstMs: 6, position: 'FORWARD_STRIKER', ageGroup: '30_39' },
    ];
    const res = app.generateSnakeDraftTeams(players, 2);
    assert.equal(res.teams.length, 2);
    assert.equal(res.teams[0].count, 3);
    assert.equal(res.teams[1].count, 3);
    // Exactly 1 GK on each team
    assert.equal(res.teams[0].players.filter((p) => p.position === 'GOALKEEPER').length, 1);
    assert.equal(res.teams[1].players.filter((p) => p.position === 'GOALKEEPER').length, 1);
    // Exactly 1 DEFENSE on each team
    assert.equal(res.teams[0].players.filter((p) => p.position === 'DEFENSE').length, 1);
    assert.equal(res.teams[1].players.filter((p) => p.position === 'DEFENSE').length, 1);
  });

  it('calls SpreadsheetApp.flush() on mutations, preserves 39->40->39 waitlist anchor, and minimizes OAuth scopes', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/app/appsscript.json'), 'utf8'));
    assert.equal(manifest.oauthScopes.includes('https://www.googleapis.com/auth/forms'), false);
    assert.equal(manifest.oauthScopes.includes('https://www.googleapis.com/auth/spreadsheets'), true);

    env = createTestEnv(app, { profileCount: 45, envName: 'qa' });
    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const flushesBefore = env.getFlushCount();

    // Register 40 players in reverse-alphabetical-safe order so First_Submitted_At governs priority
    for (let i = 1; i <= 40; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 1000));
    }
    assert.ok(env.getFlushCount() > flushesBefore);

    // Cancel player 40 -> drops 40 -> 39 (2 teams, 24 ACTIVE, 15 WAITLIST: players 25..39 in exact signup order)
    env.clearCallEvents();
    const afterDrop = app.cancelRegistration('SAT_AM', 'synth.player40@example.test', new Date(tPhaseB.getTime() + 50000));
    assert.equal(afterDrop.payload.rosterStats.teamCount, 2);
    assert.equal(afterDrop.payload.allPlayers.waitlist[0].name, 'SynthPlayer25');
    assert.equal(afterDrop.payload.allPlayers.waitlist[14].name, 'SynthPlayer39');

    // AT-52: Explicit call-order assertion verifying flush() executes BEFORE releaseLock()
    const evs = env.getCallEvents();
    const lockIdx = evs.indexOf('tryLock:ok');
    const flushIdx = evs.lastIndexOf('flush');
    const releaseIdx = evs.lastIndexOf('releaseLock');
    assert.ok(
      lockIdx >= 0 && flushIdx > lockIdx && releaseIdx > flushIdx,
      `Expected tryLock:ok < flush < releaseLock, got: ${JSON.stringify(evs)}`
    );
  });
});
