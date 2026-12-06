const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const pm = require('../../src/profile-master/ProfileMaster.gs');

describe('L1 Unit — Normalization & Schema Rules (AT-43)', () => {
  it('normalizes emails, age groups, and positions across Code.gs and ProfileMaster.gs', () => {
    assert.equal(app.normalizeEmail('  Alice.Smith@Example.TEST '), 'alice.smith@example.test');
    assert.equal(app.isValidEmail('alice.smith@example.test'), true);
    assert.equal(app.isValidEmail('missing-at.example.test'), false);
    assert.equal(app.isValidEmail(''), false);

    assert.equal(app.normalizeAgeGroup('Under 30'), 'UNDER_30');
    assert.equal(app.normalizeAgeGroup('30-39'), '30_39');
    assert.equal(app.normalizeAgeGroup('40+'), '40_PLUS');

    assert.equal(pm.normalizeAgeEnum_('Under 30'), 'UNDER_30');
    assert.equal(pm.normalizeAgeEnum_('30–39'), '30_39');
    assert.equal(pm.normalizeAgeEnum_('40+'), '40_PLUS');
    assert.equal(
      pm.normalizePosEnum_('Forward / Striker, Midfield, Any / Flexible'),
      'FORWARD_STRIKER, MIDFIELD, ANY_FLEXIBLE'
    );
  });

  it('AT-43: APP.REG_HEADERS contains no operator or proxy tracking columns', () => {
    assert.equal(
      app.APP.REG_HEADERS.some((h) => /operator|proxy|submitted_by|actor/i.test(h)),
      false
    );
  });
});

describe('L1 Unit — Capacity, Fall-Back DST, AutoTeams & ManualTeams (AT-17, AT-22, AT-23, AT-28, AT-29, AT-30, AT-31, AT-40, AT-41)', () => {
  const rule = {
    sessionCode: 'SAT_AM',
    enabled: true,
    clearRule: 'Wed 19:30',
    openRule: 'Wed 19:30',
    closeRule: 'Sat 06:30',
    eventRule: 'Sat 07:30',
    minTeamPlayers: 10,
    playersPerTeam: 12,
    teamCountThreshold: 40,
    defaultTeamCount: 2,
    teamGenerationDelayMinutes: 120,
  };

  it('AT-22 / AT-23: calculateCapacity switches strictly between 2 and 4 teams (never 3)', () => {
    const below = app.calculateCapacity(39, rule);
    assert.equal(below.teamCount, 2);
    assert.equal(below.capacity, 24);

    const atThreshold = app.calculateCapacity(40, rule);
    assert.equal(atThreshold.teamCount, 4);
    assert.equal(atThreshold.capacity, 48);
  });

  it('AT-40: preserves Toronto wall-clock 07:30 across November fall-back DST transition', () => {
    // Fall-back Sunday in Toronto: Nov 1, 2026
    const sunRule = {
      ...rule,
      sessionCode: 'SUN_AM',
      clearRule: 'Sat 09:30',
      openRule: 'Sat 09:30',
      closeRule: 'Sun 06:30',
      eventRule: 'Sun 07:30',
    };
    const satEvening = app.zonedWallClockToEpochMs(2026, 10, 31, 20, 0, 'America/Toronto');
    const w = app.computeCycleWindow(sunRule, satEvening, 'America/Toronto');
    assert.equal(w.ok, true);
    const parts = app.getZonedParts_(w.tEvent, 'America/Toronto');
    assert.equal(parts.hour, 7);
    assert.equal(parts.minute, 30);
  });

  it('AT-17 / AT-41 / AT-28: evaluateAutoTeams & generateSnakeDraftTeams compute exact states and skillTotals', () => {
    const tOpen = app.zonedWallClockToEpochMs(2026, 12, 2, 19, 30, 'America/Toronto');
    const winOpen = app.computeCycleWindow(rule, tOpen + 3 * 3600000, 'America/Toronto');
    const fourPlayers = [1, 2, 3, 4].map((i) => ({
      email: `p${i}@example.test`,
      name: `P${i}`,
      skill: i,
      firstMs: i,
    }));

    const insuffOpen = app.evaluateAutoTeams(fourPlayers, [], rule, winOpen, tOpen + 3 * 3600000);
    assert.equal(insuffOpen.status, 'INSUFFICIENT_OPEN');

    const winClosed = { ...winOpen, state: 'CLOSED' };
    const insuffClosed = app.evaluateAutoTeams(fourPlayers, [], rule, winClosed, winOpen.tClose + 1000);
    assert.equal(insuffClosed.status, 'INSUFFICIENT_CLOSED');

    const draft = app.generateSnakeDraftTeams(fourPlayers, 2);
    assert.equal(draft.teams[0].skillTotal, 5); // P4 (4) + P1 (1)
    assert.equal(draft.teams[1].skillTotal, 5); // P3 (3) + P2 (2)
  });

  it('AT-29 / AT-30 / AT-31: validateManualTeams handles EMPTY, VALID, and NEEDS_REVIEW', () => {
    const active = [1, 2, 3, 4].map((i) => ({
      email: `p${i}@example.test`,
      name: `P${i}`,
      skill: i,
    }));

    assert.equal(app.validateManualTeams('', active, 2).status, 'EMPTY');

    const validText = 'Team A:\nP1 | p1@example.test\nP4 | p4@example.test\n\nTeam B:\nP2 | p2@example.test\nP3 | p3@example.test';
    const valid = app.validateManualTeams(validText, active, 2);
    assert.equal(valid.status, 'VALID');
    assert.equal(valid.teams[0].skillTotal, 5);
    assert.equal(valid.teams[1].skillTotal, 5);

    const invalidText = 'Team A:\nP1 | p1@example.test\n\nTeam B:\nP2 | p2@example.test';
    assert.equal(app.validateManualTeams(invalidText, active, 2).status, 'NEEDS_REVIEW');
  });
});
