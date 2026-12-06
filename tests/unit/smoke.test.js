const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../src/app/Code.gs');

describe('L1 Unit Smoke — Email & Helper Functions', () => {
  it('normalizes and validates synthetic email addresses', () => {
    assert.equal(app.normalizeEmail('  Player1@Example.TEST '), 'player1@example.test');
    assert.equal(app.isValidEmail('player1@example.test'), true);
    assert.equal(app.isValidEmail('not-an-email'), false);
  });
});
