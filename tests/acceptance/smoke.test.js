const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L3 Acceptance Smoke — End-to-End Mocked Registration Flow', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('submits and cancels a synthetic registration cleanly', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));

    const sub = app.submitRegistration('SAT_AM', 'synth.player1@example.test', tOpen);
    assert.equal(sub.ok, true);
    assert.equal(sub.regStatus, 'ACTIVE');

    const can = app.cancelRegistration('SAT_AM', 'synth.player1@example.test', new Date(tOpen.getTime() + 1000));
    assert.equal(can.ok, true);
    assert.equal(can.regStatus, 'CANCELLED');
  });
});
