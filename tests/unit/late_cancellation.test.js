const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L1/L2 Audit_Log, Roster Freeze Rule & Finalized Vacancy Claiming (V1.6.8)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('classifies OPEN, CLOSED_DRAFTING, VACANCY_OPEN, and FROZEN phases accurately', () => {
    const tEvent = app.zonedWallClockToEpochMs(2026, 12, 5, 7, 30, 'America/Toronto');
    const tFreeze = tEvent - 60 * 60000; // 06:30 (1h before kickoff)
    const rule = { rosterFreezeHours: 1 };
    const winOpen = { ok: true, state: 'OPEN', tEvent, tFreeze };
    const winClosed = { ok: true, state: 'CLOSED', tEvent, tFreeze };

    assert.equal(app.getRosterPhase(winOpen, rule, '', tEvent - 12 * 3600000), 'OPEN');
    assert.equal(app.getRosterPhase(winClosed, rule, '', tEvent - 10 * 3600000), 'CLOSED_DRAFTING');
    assert.equal(app.getRosterPhase(winClosed, rule, 'FINALIZED', tEvent - 10 * 3600000), 'VACANCY_OPEN');
    // Freeze overrides EVERYTHING at Kickoff - Roster_Freeze_Hours
    assert.equal(app.getRosterPhase(winClosed, rule, 'FINALIZED', tFreeze), 'FROZEN');
    assert.equal(app.getRosterPhase(winClosed, rule, '', tFreeze + 5 * 60000), 'FROZEN');
    assert.equal(app.getRosterPhase(winOpen, rule, '', tFreeze + 1000), 'FROZEN');
  });

  it('assignLateReplacements preserves all existing players on 4 teams, restores missing GK, and optimizes skill spread', () => {
    const currentTeams = [
      {
        name: 'Team A',
        players: [
          { email: 'a1@example.test', name: 'A1', skill: 4, position: 'GOALKEEPER', ageGroup: '30_39' },
          { email: 'a2@example.test', name: 'A2', skill: 4, position: 'MIDFIELD', ageGroup: 'UNDER_30' },
          { email: 'a3@example.test', name: 'A3', skill: 3, position: 'DEFENSE', ageGroup: '40_PLUS' },
        ],
      },
      {
        name: 'Team B',
        players: [
          { email: 'b1@example.test', name: 'B1', skill: 3, position: 'GOALKEEPER', ageGroup: '30_39' },
          { email: 'b2@example.test', name: 'B2', skill: 4, position: 'FORWARD_STRIKER', ageGroup: 'UNDER_30' },
          { email: 'b3@example.test', name: 'B3', skill: 4, position: 'MIDFIELD', ageGroup: '30_39' },
        ],
      },
      {
        name: 'Team C',
        players: [
          { email: 'c1@example.test', name: 'C1-GK', skill: 3, position: 'GOALKEEPER', ageGroup: '30_39' },
          { email: 'c2@example.test', name: 'C2', skill: 4, position: 'DEFENSE', ageGroup: '40_PLUS' },
          { email: 'c3@example.test', name: 'C3', skill: 4, position: 'MIDFIELD', ageGroup: 'UNDER_30' },
        ],
      },
      {
        name: 'Team D',
        players: [
          { email: 'd1@example.test', name: 'D1', skill: 3, position: 'GOALKEEPER', ageGroup: '30_39' },
          { email: 'd2@example.test', name: 'D2', skill: 2, position: 'DEFENSE', ageGroup: '40_PLUS' },
          { email: 'd3@example.test', name: 'D3', skill: 5, position: 'FORWARD_STRIKER', ageGroup: 'UNDER_30' },
        ],
      },
    ];

    const dropped = ['a3@example.test', 'c1@example.test', 'd3@example.test'];
    const claimants = [
      { email: 'w1@example.test', name: 'W1-Low', skill: 2, position: 'MIDFIELD', ageGroup: '30_39', waitlistOrder: 1 },
      { email: 'w2@example.test', name: 'W2-GK', skill: 3, position: 'GOALKEEPER', ageGroup: '30_39', waitlistOrder: 2 },
      { email: 'w3@example.test', name: 'W3-High', skill: 5, position: 'FORWARD_STRIKER', ageGroup: 'UNDER_30', waitlistOrder: 3 },
    ];

    const res = app.assignLateReplacements(currentTeams, dropped, claimants);
    assert.equal(res.movedExistingPlayers, 0);
    assert.equal(res.unfilledSlots, 0);
    const byTeam = Object.fromEntries(res.teams.map((t) => [t.name, t.players.map((p) => p.email)]));

    assert.equal(byTeam['Team C'].includes('w2@example.test'), true);
    assert.equal(byTeam['Team D'].includes('w3@example.test'), true);
    assert.equal(byTeam['Team A'].includes('w1@example.test'), true);
  });

  it('end-to-end: Finalize -> Self-Cancel opens [VACANT] -> Waitlist FCFS Claim -> SLOT_ALREADY_TAKEN -> Hard ROSTER_FROZEN & Audit_Log', () => {
    // 27 profiles -> 24 ACTIVE + 2 WAITLIST (W1, W2) + 1 non-registered outsider
    env = createTestEnv(app, { profileCount: 27, envName: 'qa' });

    // Configure SAT_AM to close night before (Fri 19:00) with Roster_Freeze_Hours = 1 (Sat 06:30 freeze for 07:30 kickoff)
    const sched = env.mainSs.getSheetByName('Schedule_Rules');
    sched.getRange(3, 7).setValue('Fri 19:00');
    sched.getRange(3, 14).setValue(1);

    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 12, 0, 'America/Toronto'));
    for (let i = 1; i <= 26; i++) {
      const r = app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tOpen.getTime() + i * 1000));
      assert.equal(r.ok, true);
    }

    // 1. Fri 20:00 (after Close 19:00, before Finalize) -> CLOSED_DRAFTING, player actions rejected with REGISTRATION_CLOSED
    const tDrafting = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 20, 0, 'America/Toronto'));
    assert.equal(app.submitRegistration('SAT_AM', 'synth.player27@example.test', tDrafting).code, 'REGISTRATION_CLOSED');
    assert.equal(app.cancelRegistration('SAT_AM', 'synth.player1@example.test', tDrafting).code, 'REGISTRATION_CLOSED');

    // 2. Fri 21:00 -> Admin finalizes teams (FINALIZED -> VACANCY_OPEN)
    const tFinalize = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 21, 0, 'America/Toronto'));
    const fin = app.adminFinalizeTeams('synth-test-pin-0000', 'SAT_AM', tFinalize);
    assert.equal(fin.ok, true);
    assert.equal(fin.finalStatus, 'FINALIZED');
    assert.equal(fin.rosterPhase, 'VACANCY_OPEN');

    const w1Email = fin.waitlistPlayers[0].email;
    const w2Email = fin.waitlistPlayers[1].email;
    const activeBeforeTeamA = fin.pageData.manualTeams.teams[0].players.slice();
    const droppedEmail = fin.activePlayers[0].email;

    // 3. Fri 22:00 (VACANCY_OPEN) -> ACTIVE player self-cancels -> opens 1 [VACANT] slot without moving anyone
    const tVac = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 22, 0, 'America/Toronto'));
    const cancelRes = app.cancelRegistration('SAT_AM', droppedEmail, tVac);
    assert.equal(cancelRes.ok, true);
    assert.equal(cancelRes.vacancyOpened, true);
    assert.equal(cancelRes.payload.sessionMeta.vacantSlots, 1);
    assert.equal(cancelRes.payload.manualTeams.status, 'VALID');
    assert.equal(cancelRes.payload.manualTeams.totalVacantSlots, 1);

    // 4. Non-waitlisted player cannot claim vacancy
    const outsiderRes = app.claimVacancy('SAT_AM', 'synth.player27@example.test', new Date(tVac.getTime() + 1000));
    assert.equal(outsiderRes.ok, false);
    assert.equal(outsiderRes.code, 'NOT_ON_WAITLIST');

    // 5. W2 claims the [VACANT] spot FIRST (FCFS!) -> succeeds; W1 tries second -> SLOT_ALREADY_TAKEN
    const claimW2 = app.claimVacancy('SAT_AM', w2Email, new Date(tVac.getTime() + 2000));
    assert.equal(claimW2.ok, true);
    assert.equal(claimW2.regStatus, 'ACTIVE');
    assert.equal(claimW2.payload.sessionMeta.vacantSlots, 0);
    assert.deepEqual(claimW2.payload.manualTeams.teams.map((t) => t.count), [12, 12]);

    const claimW1Late = app.claimVacancy('SAT_AM', w1Email, new Date(tVac.getTime() + 3000));
    assert.equal(claimW1Late.ok, false);
    assert.equal(claimW1Late.code, 'SLOT_ALREADY_TAKEN');

    // 6. W2 cancels again before freeze -> re-opens [VACANT], then W1 claims it!
    const reCancel = app.cancelRegistration('SAT_AM', w2Email, new Date(tVac.getTime() + 4000));
    assert.equal(reCancel.ok, true);
    assert.equal(reCancel.payload.sessionMeta.vacantSlots, 1);

    const claimW1 = app.claimVacancy('SAT_AM', w1Email, new Date(tVac.getTime() + 5000));
    assert.equal(claimW1.ok, true);
    assert.equal(claimW1.regStatus, 'ACTIVE');
    assert.equal(claimW1.payload.sessionMeta.vacantSlots, 0);
    assert.equal(activeBeforeTeamA.length, 12);

    // 7. Sat 06:35 (FROZEN: within Roster_Freeze_Hours = 1h of 07:30 kickoff) -> ALL mutating player & admin endpoints rejected with ROSTER_FROZEN
    const tFrozen = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 6, 35, 'America/Toronto'));
    assert.equal(app.submitRegistration('SAT_AM', 'synth.player27@example.test', tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.cancelRegistration('SAT_AM', w1Email, tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.claimVacancy('SAT_AM', w2Email, tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminDropPlayer('synth-test-pin-0000', 'SAT_AM', w1Email, tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminSaveManualTeams('synth-test-pin-0000', 'SAT_AM', '', tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminFinalizeTeams('synth-test-pin-0000', 'SAT_AM', tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminRebuildTeams('synth-test-pin-0000', 'SAT_AM', tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminLateCancelReplace('synth-test-pin-0000', 'SAT_AM', [w1Email], [w2Email], tFrozen).code, 'ROSTER_FROZEN');
    assert.equal(app.adminUpdateSkillAudit('synth-test-pin-0000', w1Email, 4, tFrozen).code, 'ROSTER_FROZEN');

    // Read-only views still succeed when FROZEN
    const readPage = app.getPageData('SAT_AM', tFrozen);
    assert.equal(readPage.ok, true);
    assert.equal(readPage.sessionMeta.rosterPhase, 'FROZEN');
    assert.equal(readPage.sessionMeta.isFrozen, true);

    // 8. Verify Audit_Log recorded the full lifecycle
    const auditSheet = env.mainSs.getSheetByName('Audit_Log');
    assert.ok(auditSheet, 'Audit_Log sheet must exist');
    const auditRows = auditSheet.getRange(2, 1, auditSheet.getLastRow() - 1, app.APP.AUDIT_HEADERS.length).getValues();
    const eventTypes = new Set(auditRows.map((row) => row[3]));
    assert.equal(eventTypes.has('REGISTRATION_CONFIRMED'), true);
    assert.equal(eventTypes.has('WAITLIST_ADDED'), true);
    assert.equal(eventTypes.has('TEAMS_FINALIZED'), true);
    assert.equal(eventTypes.has('REGISTRATION_CANCELLED'), true);
    assert.equal(eventTypes.has('VACANCY_OPENED'), true);
    assert.equal(eventTypes.has('VACANCY_CLAIMED'), true);
    assert.equal(eventTypes.has('VACANCY_CLAIM_REJECTED'), true);
    assert.equal(eventTypes.has('ROSTER_FROZEN_REJECTED'), true);
  });

  it('checkProfile does not carry over a stale CANCELLED status from before the current session Open_Rule', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const regSheet = env.mainSs.getSheetByName('Registrations');
    // Simulate a stale CANCELLED row recorded on Dec 3 (3 days before WED_PM opened on Sun Dec 6 09:30)
    const staleDate = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    regSheet.getRange(2, 1, 1, app.APP.REG_HEADERS.length).setValues([[
      '20261202-WED_PM', 'WED_PM', 'SYNTH-PID-1', 'synth.player1@example.test',
      'Synth Player 1', '30_39', 3, 'ANY_FLEXIBLE', 'CANCELLED', staleDate, '', staleDate,
    ]]);

    // On Sun Dec 6 16:00 (after Sun 09:30 Open_Rule), checkProfile must show NONE, not stale CANCELLED
    const tOpenSun = new Date(app.zonedWallClockToEpochMs(2026, 12, 6, 16, 0, 'America/Toronto'));
    const check = app.checkProfile('synth.player1@example.test', 'WED_PM', tOpenSun);
    assert.equal(check.ok, true);
    assert.equal(check.regStatus, 'NONE');

    // Re-submitting after a stale pre-open CANCELLED row must reset First_Submitted_At to now (not Dec 3)
    const p2Sub = app.submitRegistration('WED_PM', 'synth.player2@example.test', new Date(tOpenSun.getTime() - 60000));
    assert.equal(p2Sub.ok, true);
    const p1Sub = app.submitRegistration('WED_PM', 'synth.player1@example.test', tOpenSun);
    assert.equal(p1Sub.ok, true);
    const roster = p1Sub.payload.allPlayers.active.map((p) => p.name);
    assert.equal(roster[0], 'SynthPlayer2');
    assert.equal(roster[1], 'SynthPlayer1');

    // Clearing Manual_Teams override also clears Final_Status so session never stays orphaned as FINALIZED
    const tOpenSat = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 12, 0, 'America/Toronto'));
    const sched = env.mainSs.getSheetByName('Schedule_Rules');
    sched.getRange(3, 9).setValue(2); // Min_Team_Players = 2 so 2 players form teams
    app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpenSat);
    app.submitRegistration('SAT_AM', 'synth.player2@example.test', new Date(tOpenSat.getTime() + 1000));
    const fin = app.adminFinalizeTeams('synth-test-pin-0000', 'SAT_AM', new Date(tOpenSat.getTime() + 180 * 60000));
    assert.equal(fin.finalStatus, 'FINALIZED');
    const cleared = app.adminSaveManualTeams('synth-test-pin-0000', 'SAT_AM', '', new Date(tOpenSat.getTime() + 181 * 60000));
    assert.equal(cleared.ok, true);
    assert.equal(cleared.finalStatus, '');

    // Admin can record No-Show even after kickoff/freeze, and it appears in getAdminData().auditLog & noShowEmails
    const tKickoff = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 45, 'America/Toronto'));
    const nsRes = app.adminRecordNoShow('synth-test-pin-0000', 'SAT_AM', 'synth.player1@example.test', 'Did not show up', tKickoff);
    assert.equal(nsRes.ok, true);
    assert.equal(nsRes.noShowEmails.includes('synth.player1@example.test'), true);
    assert.equal(nsRes.auditLog.some((ev) => ev.eventType === 'NO_SHOW_RECORDED' && ev.email === 'synth.player1@example.test'), true);
  });

  it('AT-55: assignLateReplacements optimizes 2-team multi-slot fill (GK priority + skill-spread minimization, 0 existing moved)', () => {
    const teamA = [
      { playerId: 'A1', name: 'A1', email: 'a1@example.test', skill: 5, position: 'MIDFIELD' },
      { playerId: 'A2', name: 'A2', email: 'a2@example.test', skill: 5, position: 'DEFENSE' },
      { playerId: 'A3', name: 'A3', email: 'a3@example.test', skill: 4, position: 'FORWARD_STRIKER' },
      { playerId: 'A4', name: 'A4-Drop', email: 'a4.drop@example.test', skill: 3, position: 'GOALKEEPER' },
    ];
    const teamB = [
      { playerId: 'B1', name: 'B1', email: 'b1@example.test', skill: 3, position: 'GOALKEEPER' },
      { playerId: 'B2', name: 'B2', email: 'b2@example.test', skill: 3, position: 'MIDFIELD' },
      { playerId: 'B3', name: 'B3', email: 'b3@example.test', skill: 2, position: 'DEFENSE' },
      { playerId: 'B4', name: 'B4-Drop', email: 'b4.drop@example.test', skill: 4, position: 'FORWARD_STRIKER' },
    ];
    const lockedTeams = [
      { name: 'Team A', players: teamA },
      { name: 'Team B', players: teamB },
    ];
    const droppedEmails = ['a4.drop@example.test', 'b4.drop@example.test'];
    const replacements = [
      { playerId: 'R-GK', name: 'RepGK', email: 'rgk@example.test', skill: 2, position: 'GOALKEEPER' },
      { playerId: 'R-HI', name: 'RepHigh', email: 'rhi@example.test', skill: 5, position: 'FORWARD_STRIKER' },
    ];

    const res = app.assignLateReplacements(lockedTeams, droppedEmails, replacements);
    assert.equal(res.movedExistingPlayers, 0);
    assert.deepEqual(res.teams[0].players.slice(0, 3).map((p) => p.playerId), ['A1', 'A2', 'A3']);
    assert.deepEqual(res.teams[1].players.slice(0, 3).map((p) => p.playerId), ['B1', 'B2', 'B3']);
    assert.equal(res.teams[0].players[3].playerId, 'R-GK');
    assert.equal(res.teams[1].players[3].playerId, 'R-HI');
    const sumA = res.teams[0].players.reduce((s, p) => s + p.skill, 0);
    const sumB = res.teams[1].players.reduce((s, p) => s + p.skill, 0);
    assert.equal(sumA, 16);
    assert.equal(sumB, 13);
    assert.equal(Math.abs(sumA - sumB), 3);
  });

  it('P0/P1 Hardening: private maintenance RPCs, server-clock public wrappers, THU_SPECIAL skill audit, fail-closed profiles & adminLateCancelReplace audit', () => {
    env = createTestEnv(app, { profileCount: 26, envName: 'qa' });

    // F-01: configureEnvironment_ never leaks plaintext ADMIN_PIN
    const curProfileId = global.PropertiesService.getScriptProperties().getProperty('PROFILE_SHEET_ID');
    const cfgRes = app.configureEnvironment_('qa', curProfileId, 'https://example.test/form', 'synth-test-pin-0000');
    assert.equal(cfgRes.ok, true);
    assert.equal(cfgRes.adminPinConfigured, true);
    assert.equal('ADMIN_PIN' in cfgRes, false);

    // F-04: disabled past THU_SPECIAL must NOT brick adminUpdateSkillAudit on dates after 2026-12-10
    const tAfterThuSpecial = new Date(app.zonedWallClockToEpochMs(2026, 12, 16, 18, 0, 'America/Toronto')); // Wed 18:00 (SAT_AM OPEN, not frozen)
    const skillOk = app.adminUpdateSkillAudit('synth-test-pin-0000', 'synth.player1@example.test', 4, tAfterThuSpecial);
    assert.equal(skillOk.ok, true);
    assert.equal(skillOk.auditLog.some((ev) => ev.eventType === 'SKILL_AUDIT_UPDATED' && ev.email === 'synth.player1@example.test'), true);

    // F-08 / F-17: adminLateCancelReplace runs end-to-end before freeze and logs LATE_REPLACEMENT_APPLIED
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 18, 0, 'America/Toronto'));
    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const tClosedPreFreeze = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 5, 30, 'America/Toronto'));
    for (let i = 1; i <= 26; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tOpen.getTime() + i * 1000));
    }
    const repRes = app.adminLateCancelReplace(
      'synth-test-pin-0000',
      'SAT_AM',
      ['synth.player1@example.test'],
      ['synth.player25@example.test'],
      tClosedPreFreeze
    );
    assert.equal(repRes.ok, true, repRes.error || '');
    assert.equal(repRes.lateReplaceResult.movedExistingPlayers, 0);
    assert.equal(repRes.auditLog.some((ev) => ev.eventType === 'LATE_REPLACEMENT_APPLIED'), true);

    // F-02: public wrappers ignore forged client optNow (verify arity = 2)
    assert.equal(app.submitRegistrationPublic.length, 2);
    assert.equal(app.cancelRegistrationPublic.length, 2);
    assert.equal(app.claimVacancyPublic.length, 2);

    // F-06: lookupProfile_ & getProfileDirectory preserve ENV_NOT_CONFIGURED when unconfigured
    const origProps = global.PropertiesService.getScriptProperties().getProperties();
    global.PropertiesService.getScriptProperties().setProperties({ PROFILE_SHEET_ID: '' });
    app.resetProfileCacheForTests_();
    global.CacheService.getScriptCache().remove('MGSA_PROFILES_V168');
    assert.equal(app.getProfileDirectory(true).code, 'ENV_NOT_CONFIGURED');
    assert.equal(app.checkProfile('synth.player1@example.test', 'SAT_AM', tPhaseB).code, 'ENV_NOT_CONFIGURED');
    global.PropertiesService.getScriptProperties().setProperties(origProps);
  });

  it('P1: adminRecordNoShow enforces ScriptLock and surfaces Audit_Log write failures without silent loss', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const tKickoff = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 35, 'America/Toronto'));

    env.setLockAvailable(false);
    const busy = app.adminRecordNoShow('synth-test-pin-0000', 'SAT_AM', 'synth.player1@example.test', 'Late', tKickoff);
    assert.equal(busy.ok, false);
    assert.equal(busy.code, 'LOCK_TIMEOUT');

    env.setLockAvailable(true);
    app.resetLastAuditError_();
    const auditSheet = env.mainSs.getSheetByName('Audit_Log');
    const origGetRange = auditSheet.getRange.bind(auditSheet);
    auditSheet.getRange = (...args) => {
      const r = origGetRange(...args);
      r.setValues = () => { throw new Error('Simulated Audit_Log disk failure'); };
      return r;
    };

    const failRes = app.adminRecordNoShow('synth-test-pin-0000', 'SAT_AM', 'synth.player1@example.test', 'No show', tKickoff);
    assert.equal(failRes.ok, false);
    assert.equal(failRes.code, 'AUDIT_LOG_WRITE_FAILED');
    assert.ok(app.getLastAuditError_().error.includes('Simulated Audit_Log disk failure'));
  });
});
