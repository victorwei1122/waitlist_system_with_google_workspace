const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

describe('L2 Integration Smoke — Environment Properties & Profile Lookup', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('reads ENV_NAME and PROFILE_SHEET_ID from mocked PropertiesService', () => {
    env = createTestEnv(app, { profileCount: 3, envName: 'qa' });
    const thuNight = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 22, 0, 'America/Toronto'));
    const page = app.getPageData('SAT_AM', thuNight);
    assert.equal(page.ok, true);
    assert.equal(page.env, 'qa');
    assert.equal(page.profileFormUrl, 'https://example.test/synthetic-form');

    const prof = app.checkProfile('synth.player1@example.test', 'SAT_AM', thuNight);
    assert.equal(prof.ok, true);
    assert.equal(prof.playerId, 'SYNTH-PID-1');
  });
});
