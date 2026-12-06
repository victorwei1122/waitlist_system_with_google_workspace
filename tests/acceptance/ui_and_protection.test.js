const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = require('../../src/app/Code.gs');
const { createTestEnv } = require('../fixtures/syntheticFixtures');

function mountIndexHtml(initialPayload, nowDate) {
  const rawHtml = fs.readFileSync(path.join(__dirname, '../../src/app/Index.html'), 'utf8');
  const scriptMatch = rawHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Index.html must contain <script> block');

  const scriptSrc = scriptMatch[1].replace('<?!= initialPayloadJson ?>', JSON.stringify(initialPayload));

  const elements = {};
  const getEl = (id) => {
    if (!elements[id]) {
      elements[id] = {
        id,
        innerHTML: '',
        textContent: '',
        className: '',
        value: '',
        style: { display: '' },
        focus() {},
        setSelectionRange() {},
      };
    }
    return elements[id];
  };

  const storage = {};
  const googleRunFactory = () => {
    let onSuccess = () => {};
    let onFailure = () => {};
    const proxy = {
      withSuccessHandler(fn) { onSuccess = fn; return proxy; },
      withFailureHandler(fn) { onFailure = fn; return proxy; },
      getPageData(sessionCode) {
        try { onSuccess(app.getPageData(sessionCode, nowDate)); } catch (e) { onFailure(e); }
      },
      checkProfile(email, sessionCode) {
        try { onSuccess(app.checkProfile(email, sessionCode, nowDate)); } catch (e) { onFailure(e); }
      },
      getProfileDirectory(forceFresh) {
        try { onSuccess(app.getProfileDirectory(forceFresh)); } catch (e) { onFailure(e); }
      },
      submitRegistration(sessionCode, email) {
        try { onSuccess(app.submitRegistration(sessionCode, email, nowDate)); } catch (e) { onFailure(e); }
      },
      cancelRegistration(sessionCode, email) {
        try { onSuccess(app.cancelRegistration(sessionCode, email, nowDate)); } catch (e) { onFailure(e); }
      },
    };
    return proxy;
  };

  const sandbox = {
    document: {
      activeElement: null,
      getElementById: (id) => getEl(id),
    },
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
    },
    google: {
      script: {
        get run() { return googleRunFactory(); },
      },
    },
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: () => {},
    console,
  };

  vm.createContext(sandbox);
  vm.runInContext(scriptSrc, sandbox);
  return { sandbox, elements, getEl };
}

describe('L3/L4 UI & Protection Verification — CLOSED Controls, Multi-Player UI, Range Protection & Batch Submit (AT-12, AT-33, AT-36, AT-44)', () => {
  let env;

  afterEach(() => {
    if (env) env.teardown();
  });

  it('AT-44: CLOSED page disables email input, Clear button, Sign Up button, and Cancel Spot button in Index.html', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'qa' });
    const afterClose = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 0, 'America/Toronto'));
    const closedPayload = app.getPageData('SAT_AM', afterClose);
    assert.equal(closedPayload.sessionMeta.state, 'CLOSED');

    const { getEl } = mountIndexHtml(closedPayload, afterClose);

    // Environment badge displays QA in non-prod
    assert.equal(getEl('envBadge').textContent, 'qa');
    assert.equal(getEl('envBadge').style.display, 'inline-flex');

    const regHtml = getEl('s3').innerHTML;
    assert.match(regHtml, /Registration Closed/);
    assert.match(regHtml, /<input id="email"[^>]*\sdisabled/);
    assert.match(regHtml, /class="clear-btn"\s+disabled/);
    assert.match(regHtml, /class="btn btn-green"\s+disabled/);
    assert.match(regHtml, /class="btn btn-red"\s+disabled/);
  });

  it('AT-12: visitor registers multiple players sequentially through Index.html UI actions', () => {
    env = createTestEnv(app, { profileCount: 5, envName: 'prod' });
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    const openPayload = app.getPageData('SAT_AM', tOpen);
    const { sandbox, getEl } = mountIndexHtml(openPayload, tOpen);

    // Prod hides envBadge
    assert.equal(getEl('envBadge').style.display, 'none');

    // Player 1 check + submit via UI
    getEl('email').value = 'synth.player1@example.test';
    sandbox.check();
    assert.equal(sandbox.state.profile.ok, true);
    sandbox.act('submit');

    // Clear input and register Player 2 (friend/child) via UI
    sandbox.clearInput();
    getEl('email').value = 'synth.player2@example.test';
    sandbox.check();
    sandbox.act('submit');

    const rosterHtml = getEl('sRoster').innerHTML;
    assert.match(rosterHtml, /Confirmed Players \(2\)/);
    assert.match(rosterHtml, /SynthPlayer1/);
    assert.match(rosterHtml, /SynthPlayer2/);
  });

  it('AT-33 / AT-36: setupSystem protects Manual_Teams column and burst submissions produce zero lost or duplicate records', async () => {
    env = createTestEnv(app, { profileCount: 10, envName: 'qa' });
    const board = env.mainSs.getSheetByName('Team_Board');
    const protections = board.getProtections();
    assert.equal(protections.length, 1);
    assert.equal(protections[0].col, 5); // Manual_Teams is column 5
    assert.equal(protections[0].description, app.APP.MANUAL_PROTECTION_DESC);

    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 20, 0, 'America/Toronto'));
    // Burst of 8 submissions including duplicate requests for player1 and player2
    const emails = [
      'synth.player1@example.test',
      'synth.player2@example.test',
      'synth.player1@example.test',
      'synth.player3@example.test',
      'synth.player4@example.test',
      'synth.player2@example.test',
      'synth.player5@example.test',
      'synth.player6@example.test',
    ];
    const results = await Promise.all(
      emails.map((em, idx) =>
        Promise.resolve().then(() => app.submitRegistration('SAT_AM', em, new Date(tOpen.getTime() + idx * 10)))
      )
    );
    assert.equal(results.every((r) => r.ok), true);

    const regSheet = env.mainSs.getSheetByName('Registrations');
    assert.equal(regSheet.getLastRow(), 7); // header + exactly 6 unique logical records (zero lost, zero duplicates)
  });
});
