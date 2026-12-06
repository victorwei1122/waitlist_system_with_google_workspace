const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L3 Acceptance — Registration Idempotency, Reuse & Open Community (AT-02, AT-04, AT-10, AT-11, AT-13, AT-21, AT-42, AT-43)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('AT-02: repeated submit for ACTIVE player is idempotent and creates no duplicate row', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    const first = app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    assert.equal(first.ok, true);
    assert.equal(first.regStatus, 'ACTIVE');

    const regSheet = env.mainSs.getSheetByName('Registrations');
    const rowsAfterFirst = regSheet.getLastRow();

    const second = app.submitRegistration('SAT_AM', 'synth.player1@example.test', new Date(tOpen.getTime() + 1000));
    assert.equal(second.ok, true);
    assert.equal(second.regStatus, 'ACTIVE');
    assert.equal(regSheet.getLastRow(), rowsAfterFirst);
  });

  it('AT-04 / AT-21: re-registering a CANCELLED player reuses the existing row and preserves First_Submitted_At', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    const regSheet = env.mainSs.getSheetByName('Registrations');
    const rowsAfterSubmit = regSheet.getLastRow();
    const originalFirstSubmitted = regSheet.getRange(rowsAfterSubmit, 10).getValue();

    app.cancelRegistration('SAT_AM', 'synth.player1@example.test', new Date(tOpen.getTime() + 1000));
    const reReg = app.submitRegistration('SAT_AM', 'synth.player1@example.test', new Date(tOpen.getTime() + 2000));

    assert.equal(reReg.ok, true);
    assert.equal(reReg.regStatus, 'ACTIVE');
    assert.equal(regSheet.getLastRow(), rowsAfterSubmit);
    assert.equal(regSheet.getRange(rowsAfterSubmit, 10).getValue(), originalFirstSubmitted);
  });

  it('AT-10 / AT-11 / AT-13 / AT-42 / AT-43: open community registration & cancellation stores target Player_ID with no operator fields', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    // Visitor registers child/friend (synth.player2) and another player (synth.player3)
    const r2 = app.submitRegistration('SAT_AM', 'synth.player2@example.test', tOpen);
    const r3 = app.submitRegistration('SAT_AM', 'synth.player3@example.test', new Date(tOpen.getTime() + 1000));
    assert.equal(r2.ok, true);
    assert.equal(r3.ok, true);

    // Verify target Player_ID stored and no operator/proxy fields exist in Registrations headers (AT-43)
    const regSheet = env.mainSs.getSheetByName('Registrations');
    const headers = regSheet.getRange(1, 1, 1, regSheet.getLastColumn()).getValues()[0];
    assert.equal(headers.some((h) => /operator|proxy|submitted_by/i.test(h)), false);
    assert.equal(regSheet.getRange(2, 3).getValue(), 'SYNTH-PID-2');

    // Another visitor cancels synth.player2 without ownership checks (AT-13, AT-42)
    const c2 = app.cancelRegistration('SAT_AM', 'synth.player2@example.test', new Date(tOpen.getTime() + 2000));
    assert.equal(c2.ok, true);
    assert.equal(c2.regStatus, 'CANCELLED');
  });
});

describe('L3 Acceptance — Phase Transitions, Capacity, Waitlist Cancel & Team Totals (AT-14, AT-17, AT-20, AT-24, AT-25, AT-28)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('AT-17 / AT-41: generation delay elapsed with < Min_Team_Players shows INSUFFICIENT_OPEN, and INSUFFICIENT_CLOSED after close', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    app.submitRegistration('SAT_AM', 'synth.player1@example.test', tPhaseB);

    const openPage = app.getPageData('SAT_AM', tPhaseB);
    assert.equal(openPage.autoTeams.status, 'INSUFFICIENT_OPEN');

    const afterClose = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 0, 'America/Toronto'));
    const closedPage = app.getPageData('SAT_AM', afterClose);
    assert.equal(closedPage.sessionMeta.state, 'CLOSED');
    assert.equal(closedPage.autoTeams.status, 'INSUFFICIENT_CLOSED');
  });

  it('AT-20 / AT-24 / AT-25 / AT-14 / AT-28: WAITLIST cancel triggers no promotion, capacity increase/decrease reconciles FIFO, and skillTotal is exact', () => {
    env = createTestEnv(app, { profileCount: 16 });
    const sched = env.mainSs.getSheetByName('Schedule_Rules');
    // SAT_AM row 3: Players_Per_Team = 5 -> 2 teams = 10 capacity
    sched.getRange(3, 10).setValue(5);

    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    for (let i = 1; i <= 12; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 1000));
    }

    // Players 11 and 12 are on WAITLIST; cancelling player 11 must not promote player 12 (AT-20)
    const cancelWait = app.cancelRegistration('SAT_AM', 'synth.player11@example.test', new Date(tPhaseB.getTime() + 20000));
    assert.equal(cancelWait.ok, true);
    assert.equal(cancelWait.regStatus, 'CANCELLED');
    assert.equal(app.checkProfile('synth.player12@example.test', 'SAT_AM', tPhaseB).regStatus, 'WAITLIST');

    // Increase Players_Per_Team to 6 (capacity 12) + rebuildTeams -> player 12 promoted FIFO (AT-24)
    const cycleKey = cancelWait.payload.sessionMeta.cycleKey;
    sched.getRange(3, 10).setValue(6);
    const up = app.rebuildTeams('SAT_AM', cycleKey, new Date(tPhaseB.getTime() + 30000));
    assert.equal(up.ok, true);
    assert.equal(app.checkProfile('synth.player12@example.test', 'SAT_AM', tPhaseB).regStatus, 'ACTIVE');

    // Decrease Players_Per_Team back to 5 (capacity 10) + rebuildTeams -> player 12 moved back to WAITLIST (AT-25)
    sched.getRange(3, 10).setValue(5);
    const down = app.rebuildTeams('SAT_AM', cycleKey, new Date(tPhaseB.getTime() + 40000));
    assert.equal(down.ok, true);
    assert.equal(app.checkProfile('synth.player12@example.test', 'SAT_AM', tPhaseB).regStatus, 'WAITLIST');

    // Verify Snake Draft skillTotal equals sum of ACTIVE players' effective skills (AT-28)
    // SynthPlayer1..10 have skills 1..5 repeated => total = 30, split evenly 15 + 15
    const pageAfterRebuild = app.getPageData('SAT_AM', new Date(tPhaseB.getTime() + 40000));
    const teams = pageAfterRebuild.autoTeams.teams;
    assert.equal(teams.length, 2);
    assert.equal(teams[0].skillTotal, 15);
    assert.equal(teams[1].skillTotal, 15);
    assert.equal(teams[0].skillTotal + teams[1].skillTotal, 30);

    // Sequential conflicting Submit then Cancel leaves deterministic CANCELLED state (AT-14)
    app.submitRegistration('SAT_AM', 'synth.player13@example.test', new Date(tPhaseB.getTime() + 50000));
    const finalCancel = app.cancelRegistration('SAT_AM', 'synth.player13@example.test', new Date(tPhaseB.getTime() + 51000));
    assert.equal(finalCancel.regStatus, 'CANCELLED');
  });
});

describe('L3 Acceptance — Manual_Teams Empty/Valid, Lock Timeout No-Write & Cycle Rollover (AT-29, AT-30, AT-35, AT-39)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('AT-29 / AT-30: empty Manual_Teams reports EMPTY and valid Manual_Teams reports exact skillTotal', () => {
    env = createTestEnv(app, { profileCount: 10 });
    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    for (let i = 1; i <= 10; i++) {
      app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 1000));
    }

    const emptyPage = app.getPageData('SAT_AM', tPhaseB);
    assert.equal(emptyPage.manualTeams.status, 'EMPTY');

    const board = env.mainSs.getSheetByName('Team_Board');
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
    board.getRange(2, 5).setValue(manualText);

    const validPage = app.getPageData('SAT_AM', tPhaseB);
    assert.equal(validPage.manualTeams.status, 'VALID');
    assert.equal(validPage.manualTeams.teams.length, 2);
    // SynthPlayer1..5 skills are 1,2,3,4,5 => sum = 15; SynthPlayer6..10 skills are 1,2,3,4,5 => sum = 15
    assert.equal(validPage.manualTeams.teams[0].skillTotal, 15);
    assert.equal(validPage.manualTeams.teams[1].skillTotal, 15);
  });

  it('AT-35: LOCK_TIMEOUT performs zero writes to Registrations', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const regSheet = env.mainSs.getSheetByName('Registrations');
    const rowsBefore = regSheet.getLastRow();

    env.setLockAvailable(false);
    const res = app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    assert.equal(res.ok, false);
    assert.equal(res.code, 'LOCK_TIMEOUT');
    assert.equal(regSheet.getLastRow(), rowsBefore);
  });

  it('AT-39: cycle rollover creates a new Cycle_Key while retaining historical Registrations rows', () => {
    env = createTestEnv(app, { profileCount: 5 });
    const cycle1Time = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const r1 = app.submitRegistration('SAT_AM', 'synth.player1@example.test', cycle1Time);
    assert.equal(r1.ok, true);
    const cycle1Key = r1.payload.sessionMeta.cycleKey;

    const cycle2Time = new Date(app.zonedWallClockToEpochMs(2026, 12, 10, 20, 0, 'America/Toronto'));
    const r2 = app.submitRegistration('SAT_AM', 'synth.player1@example.test', cycle2Time);
    assert.equal(r2.ok, true);
    const cycle2Key = r2.payload.sessionMeta.cycleKey;

    assert.notEqual(cycle1Key, cycle2Key);
    const regSheet = env.mainSs.getSheetByName('Registrations');
    assert.equal(regSheet.getLastRow(), 3); // header + cycle1 row + cycle2 row
  });
});

describe('L3 Acceptance — Team Threshold Workflow (AT-22, AT-23)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('AT-22 / AT-23: default un-overridden Team_Count_Threshold=40 (Players_Per_Team=12) switches 39->2 teams, 40->4 teams, 41->4 teams, and 40->39->2 teams', () => {
    env = createTestEnv(app, { profileCount: 45 });
    const sched = env.mainSs.getSheetByName('Schedule_Rules');
    // Confirm default Schedule_Rules values are NOT overridden (Players_Per_Team = 12, Team_Count_Threshold = 40)
    assert.equal(sched.getRange(3, 10).getValue(), 12);
    assert.equal(sched.getRange(3, 11).getValue(), 40);

    const tPhaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    let res39;
    for (let i = 1; i <= 39; i++) {
      res39 = app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tPhaseB.getTime() + i * 100));
      assert.equal(res39.ok, true);
    }
    // 39 eligible players -> 2 teams (capacity 24: 24 ACTIVE + 15 WAITLIST)
    assert.equal(res39.payload.rosterStats.eligibleCount, 39);
    assert.equal(res39.payload.rosterStats.teamCount, 2);
    assert.equal(res39.payload.rosterStats.capacity, 24);
    assert.equal(res39.payload.rosterStats.activeCount, 24);
    assert.equal(res39.payload.rosterStats.waitlistCount, 15);
    assert.equal(res39.payload.autoTeams.teams.length, 2);

    // 40th player joins -> reaches default threshold 40 -> 4 teams (capacity 48: 40 ACTIVE + 0 WAITLIST)
    const res40 = app.submitRegistration('SAT_AM', 'synth.player40@example.test', new Date(tPhaseB.getTime() + 4000));
    assert.equal(res40.ok, true);
    assert.equal(res40.payload.rosterStats.eligibleCount, 40);
    assert.equal(res40.payload.rosterStats.teamCount, 4);
    assert.equal(res40.payload.rosterStats.capacity, 48);
    assert.equal(res40.payload.rosterStats.activeCount, 40);
    assert.equal(res40.payload.rosterStats.waitlistCount, 0);
    assert.equal(res40.payload.autoTeams.teams.length, 4);

    // 41st player joins -> stays 4 teams (41 ACTIVE + 0 WAITLIST)
    const res41 = app.submitRegistration('SAT_AM', 'synth.player41@example.test', new Date(tPhaseB.getTime() + 4100));
    assert.equal(res41.ok, true);
    assert.equal(res41.payload.rosterStats.eligibleCount, 41);
    assert.equal(res41.payload.rosterStats.teamCount, 4);
    assert.equal(res41.payload.rosterStats.activeCount, 41);
    assert.equal(res41.payload.rosterStats.waitlistCount, 0);
    assert.equal(res41.payload.autoTeams.teams.length, 4);

    // Decrease from 41 -> 40 (still 4 teams), then 40 -> 39 -> returns to 2 teams (24 ACTIVE + 15 WAITLIST)
    const can41 = app.cancelRegistration('SAT_AM', 'synth.player41@example.test', new Date(tPhaseB.getTime() + 4200));
    assert.equal(can41.payload.rosterStats.teamCount, 4);

    const can40 = app.cancelRegistration('SAT_AM', 'synth.player40@example.test', new Date(tPhaseB.getTime() + 4300));
    assert.equal(can40.ok, true);
    assert.equal(can40.payload.rosterStats.eligibleCount, 39);
    assert.equal(can40.payload.rosterStats.teamCount, 2);
    assert.equal(can40.payload.rosterStats.capacity, 24);
    assert.equal(can40.payload.rosterStats.activeCount, 24);
    assert.equal(can40.payload.rosterStats.waitlistCount, 15);
    assert.equal(can40.payload.autoTeams.teams.length, 2);
  });
});
