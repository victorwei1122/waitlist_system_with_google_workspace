const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L1/L2 Late Cancellation & Frozen-Roster In-Place Replacement (V1.6.8)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('classifies NORMAL (>1h auto-pull), LATE_CANCELLATION (<1h WhatsApp claim), and POST_KICKOFF windows accurately', () => {
    const tEvent = app.zonedWallClockToEpochMs(2026, 12, 5, 7, 30, 'America/Toronto');
    const winOpen = { ok: true, state: 'OPEN', tEvent };
    const winClosed = { ok: true, state: 'CLOSED', tEvent };

    assert.equal(app.getLateCancellationPhase(winOpen, tEvent - 90 * 60000), 'NORMAL');
    assert.equal(app.getLateCancellationPhase(winClosed, tEvent - 45 * 60000), 'LATE_CANCELLATION');
    assert.equal(app.getLateCancellationPhase(winClosed, tEvent - 5 * 60000), 'LATE_CANCELLATION');
    assert.equal(app.getLateCancellationPhase(winClosed, tEvent + 5 * 60000), 'POST_KICKOFF');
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

    // Team A loses a3 (skill 3 -> remaining 8), Team C loses c1 (its only GK -> remaining 8), Team D loses d3 (skill 5 -> remaining 5)
    const dropped = ['a3@example.test', 'c1@example.test', 'd3@example.test'];
    const whatsappClaimants = [
      { email: 'w1@example.test', name: 'W1-Low', skill: 2, position: 'MIDFIELD', ageGroup: '30_39', waitlistOrder: 1 },
      { email: 'w2@example.test', name: 'W2-GK', skill: 3, position: 'GOALKEEPER', ageGroup: '30_39', waitlistOrder: 2 },
      { email: 'w3@example.test', name: 'W3-High', skill: 5, position: 'FORWARD_STRIKER', ageGroup: 'UNDER_30', waitlistOrder: 3 },
    ];

    const res = app.assignLateReplacements(currentTeams, dropped, whatsappClaimants);
    assert.equal(res.movedExistingPlayers, 0);
    assert.equal(res.unfilledSlots, 0);
    assert.equal(res.replacements.length, 3);

    const byTeam = Object.fromEntries(res.teams.map((t) => [t.name, t.players.map((p) => p.email)]));

    // Existing non-dropped players never moved
    assert.equal(byTeam['Team A'].includes('a1@example.test') && byTeam['Team A'].includes('a2@example.test'), true);
    assert.deepEqual(byTeam['Team B'], ['b1@example.test', 'b2@example.test', 'b3@example.test']);
    assert.equal(byTeam['Team C'].includes('c2@example.test') && byTeam['Team C'].includes('c3@example.test'), true);
    assert.equal(byTeam['Team D'].includes('d1@example.test') && byTeam['Team D'].includes('d2@example.test'), true);

    // GK waitlister must fill Team C (which lost its only GK)
    assert.equal(byTeam['Team C'].includes('w2@example.test'), true);
    // High-skill waitlister (skill 5) must fill Team D (remaining skill 5) rather than Team A (remaining skill 8)
    assert.equal(byTeam['Team D'].includes('w3@example.test'), true);
    assert.equal(byTeam['Team A'].includes('w1@example.test'), true);
    assert.equal(res.summaryText.includes('Final-hour updates (existing teams unchanged):'), true);
  });

  it('integration: within 1 hour of kickoff (CLOSED), adminDropPlayer releases the spot without auto-pulling, and WhatsApp claimant fills in-place', () => {
    // 26 profiles -> 24 ACTIVE (2 teams of 12) + 2 WAITLIST (W1, W2)
    env = createTestEnv(app, { profileCount: 26, envName: 'qa' });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 12, 0, 'America/Toronto'));

    for (let i = 1; i <= 26; i++) {
      const r = app.submitRegistration('SAT_AM', `synth.player${i}@example.test`, new Date(tOpen.getTime() + i * 1000));
      assert.equal(r.ok, true);
    }

    // Move to CLOSED window: Saturday 06:45 AM (45 min before 07:30 kickoff -> LATE_CANCELLATION, auto-pull stopped)
    const tLate = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 6, 45, 'America/Toronto'));
    const beforeAdmin = app.getAdminData('mgsa2026', 'SAT_AM', tLate);
    assert.equal(beforeAdmin.ok, true);
    assert.equal(beforeAdmin.lateCancelPhase, 'LATE_CANCELLATION');
    assert.equal(beforeAdmin.activePlayers.length, 24);
    assert.equal(beforeAdmin.waitlistPlayers.length, 2);

    const w2Email = beforeAdmin.waitlistPlayers[1].email;
    const droppedEmail = beforeAdmin.activePlayers[0].email;

    // 1. Admin drops 1 player within 1h -> spot released on frozen team (23 ACTIVE), W1 NOT auto-pulled
    const afterDrop = app.adminDropPlayer('mgsa2026', 'SAT_AM', droppedEmail, tLate);
    assert.equal(afterDrop.ok, true);
    assert.equal(afterDrop.lateCancelMode, true);
    assert.equal(afterDrop.activePlayers.length, 23);
    assert.equal(afterDrop.waitlistPlayers.length, 2);
    assert.equal(afterDrop.pageData.manualTeams.status, 'VALID');

    // 2. W2 claims the open spot in WhatsApp -> Admin places W2 into the open slot without moving existing players
    const replaced = app.adminLateCancelReplace('mgsa2026', 'SAT_AM', [], [w2Email], new Date(tLate.getTime() + 120000));
    assert.equal(replaced.ok, true);
    assert.equal(replaced.activePlayers.length, 24);
    assert.equal(replaced.waitlistPlayers.length, 1);
    assert.equal(replaced.lateReplaceResult.movedExistingPlayers, 0);
    assert.equal(replaced.lateReplaceResult.replacements.length, 1);
    assert.equal(replaced.lateReplaceResult.replacements[0].addedEmail, w2Email);
    assert.equal(replaced.pageData.manualTeams.status, 'VALID');
    assert.deepEqual(
      replaced.pageData.manualTeams.teams.map((t) => t.count),
      [12, 12]
    );
  });
});
