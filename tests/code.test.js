const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ============================================================================
// IN-MEMORY GOOGLE APPS SCRIPT MOCKS FOR END-TO-END HANDLER TESTS
// ============================================================================

class MockRange {
  constructor(sheet, row, col, numRows, numCols) {
    this.sheet = sheet;
    this.row = row;
    this.col = col;
    this.numRows = numRows;
    this.numCols = numCols;
  }

  getValue() {
    this.sheet._ensureSize(this.row, this.col);
    const v = this.sheet.grid[this.row - 1][this.col - 1];
    return v === undefined ? '' : v;
  }

  getValues() {
    this.sheet._ensureSize(this.row + this.numRows - 1, this.col + this.numCols - 1);
    const out = [];
    for (let r = 0; r < this.numRows; r++) {
      const rowArr = [];
      for (let c = 0; c < this.numCols; c++) {
        const v = this.sheet.grid[this.row - 1 + r][this.col - 1 + c];
        rowArr.push(v === undefined ? '' : v);
      }
      out.push(rowArr);
    }
    return out;
  }

  setValue(val) {
    this.sheet._ensureSize(this.row, this.col);
    this.sheet.grid[this.row - 1][this.col - 1] = val;
    return this;
  }

  setValues(values) {
    this.sheet._ensureSize(this.row + values.length - 1, this.col + values[0].length - 1);
    for (let r = 0; r < values.length; r++) {
      for (let c = 0; c < values[r].length; c++) {
        this.sheet.grid[this.row - 1 + r][this.col - 1 + c] = values[r][c];
      }
    }
    return this;
  }

  clearContent() {
    this.sheet._ensureSize(this.row + this.numRows - 1, this.col + this.numCols - 1);
    for (let r = 0; r < this.numRows; r++) {
      for (let c = 0; c < this.numCols; c++) {
        this.sheet.grid[this.row - 1 + r][this.col - 1 + c] = '';
      }
    }
    return this;
  }

  setBackground() { return this; }
  setFontColor() { return this; }
  setFontWeight() { return this; }
  setNumberFormat() { return this; }
}

function parseA1(a1) {
  const parts = String(a1).split(':');
  const parseCell = (s) => {
    const m = s.match(/^([A-Z]+)(\d+)$/i);
    let col = 0;
    const letters = m[1].toUpperCase();
    for (let i = 0; i < letters.length; i++) {
      col = col * 26 + (letters.charCodeAt(i) - 64);
    }
    return { col, row: parseInt(m[2], 10) };
  };
  const start = parseCell(parts[0]);
  const end = parts[1] ? parseCell(parts[1]) : start;
  return {
    row: start.row,
    col: start.col,
    numRows: end.row - start.row + 1,
    numCols: end.col - start.col + 1,
  };
}

class MockSheet {
  constructor(name, initialRows = []) {
    this.name = name;
    this.grid = initialRows.map((r) => r.slice());
  }

  _ensureSize(maxRow, maxCol) {
    while (this.grid.length < maxRow) {
      this.grid.push([]);
    }
    for (let r = 0; r < maxRow; r++) {
      while (this.grid[r].length < maxCol) {
        this.grid[r].push('');
      }
    }
  }

  getName() { return this.name; }

  getLastRow() {
    for (let r = this.grid.length - 1; r >= 0; r--) {
      if (this.grid[r].some((cell) => cell !== '' && cell !== undefined && cell !== null)) {
        return r + 1;
      }
    }
    return 0;
  }

  getLastColumn() {
    let maxC = 0;
    for (let r = 0; r < this.grid.length; r++) {
      for (let c = this.grid[r].length - 1; c >= 0; c--) {
        if (this.grid[r][c] !== '' && this.grid[r][c] !== undefined && this.grid[r][c] !== null) {
          if (c + 1 > maxC) maxC = c + 1;
          break;
        }
      }
    }
    return maxC;
  }

  getRange(rowOrA1, col, numRows = 1, numCols = 1) {
    if (typeof rowOrA1 === 'string') {
      const p = parseA1(rowOrA1);
      return new MockRange(this, p.row, p.col, p.numRows, p.numCols);
    }
    return new MockRange(this, rowOrA1, col, numRows, numCols);
  }

  setFrozenRows() { return this; }
  setColumnWidth() { return this; }
}

class MockSpreadsheet {
  constructor(id, timeZone = 'America/Toronto') {
    this.id = id;
    this.timeZone = timeZone;
    this.sheets = [];
  }

  getSpreadsheetTimeZone() { return this.timeZone; }

  getSheetByName(name) {
    return this.sheets.find((s) => s.name === name) || null;
  }

  getSheets() { return this.sheets; }

  insertSheet(name, index) {
    const s = new MockSheet(name);
    if (typeof index === 'number') {
      this.sheets.splice(index, 0, s);
    } else {
      this.sheets.push(s);
    }
    return s;
  }
}

function installGasGlobals(activeSs, externalSpreadsheetsById = {}) {
  const triggers = [];
  global.SpreadsheetApp = {
    getActiveSpreadsheet: () => activeSs,
    openById: (id) => {
      if (!externalSpreadsheetsById[id]) {
        throw new Error('Spreadsheet not found: ' + id);
      }
      return externalSpreadsheetsById[id];
    },
    flush: () => {},
    getUi: () => {
      throw new Error('No UI in headless execution');
    },
  };
  global.LockService = {
    getScriptLock: () => ({
      waitLock: () => {},
      releaseLock: () => {},
    }),
  };
  global.ScriptApp = {
    getProjectTriggers: () => triggers.slice(),
    deleteTrigger: (t) => {
      const idx = triggers.indexOf(t);
      if (idx !== -1) triggers.splice(idx, 1);
    },
    newTrigger: (fnName) => ({
      timeBased: () => ({
        everyMinutes: (mins) => ({
          create: () => {
            const trig = { getHandlerFunction: () => fnName, mins };
            triggers.push(trig);
            return trig;
          },
        }),
      }),
    }),
    getService: () => ({
      getUrl: () => 'https://script.google.com/macros/s/MOCK_DEPLOY_ID/exec',
    }),
  };
  global.Logger = { log: () => {} };
  return { triggers };
}

const app = require('../Code.gs');

// ============================================================================
// TEST SUITES
// ============================================================================

describe('Email Validation & Profile Master Parsing (Any Email + Optional Phone)', () => {
  it('accepts any standard email domain and rejects malformed strings', () => {
    assert.equal(app.isValidEmail('  Alex.Player+1@Gmail.com '), true);
    assert.equal(app.isValidEmail('coach@outlook.com'), true);
    assert.equal(app.isValidEmail('member@utoronto.ca'), true);
    assert.equal(app.isValidEmail('missing-at-sign.com'), false);
    assert.equal(app.isValidEmail('bad@domain'), false);
    assert.equal(app.isValidEmail(''), false);
  });

  it('parses rich Google Form responses with optional phone and deduplicates latest row by email', () => {
    const rows = [
      [
        'Timestamp',
        'Email Address',
        'Full Name',
        'Preferred Name / WhatsApp Name',
        'Phone Number (Optional)',
        'Age Group',
        'Skill Level (1-5)',
        'Preferred Position(s)',
      ],
      ['2026-12-01 10:00', 'Alex@Yahoo.com', 'Alexander Li', 'Alex', '', 'Under 30', 3, 'Midfield'],
      // Updated submission by same email (different case, new skill & position)
      ['2026-12-02 11:00', 'alex@yahoo.com', 'Alexander Li', 'Alex L', '416-555-9876', '40+', 5, 'Goalkeeper'],
      ['2026-12-02 12:00', 'sam@company.org', 'Samira Patel', 'Sam', '', '30–39', 4, 'Forward / Striker'],
    ];

    const map = app.parseProfileRows(rows);
    assert.equal(Object.keys(map).length, 2);
    assert.equal(map['alex@yahoo.com'].displayName, 'Alex L');
    assert.equal(map['alex@yahoo.com'].skillLevel, 5);
    assert.equal(map['alex@yahoo.com'].phoneLast4, '9876');
    assert.equal(map['alex@yahoo.com'].ageGroup, '40+');
    assert.equal(map['alex@yahoo.com'].positions, 'Goalkeeper');

    // Optional phone left blank -> clean label without (***-XXXX)
    assert.equal(map['sam@company.org'].phoneLast4, '');
    assert.equal(app.formatPublicPlayerLabel(map['sam@company.org'].displayName, map['sam@company.org'].phoneLast4), 'Sam');
    assert.equal(app.formatPublicPlayerLabel(map['alex@yahoo.com'].displayName, map['alex@yahoo.com'].phoneLast4), 'Alex L (***-9876)');
  });
});

describe('Metadata Schedule Rule Engine & Cycle State Transitions', () => {
  const wedRule = {
    sessionCode: 'WED_PM',
    enabled: true,
    clearRule: 'Wed 19:30',
    openRule: 'Wed 19:30',
    closeRule: 'Wed 16:30',
    eventRule: 'Wed 17:30',
  };

  it('maintains T_clear <= T_open < T_close <= T_event and transitions OPEN -> CLOSED -> Next Cycle OPEN', () => {
    const tz = 'America/Toronto';

    // 1) Thursday Dec 3, 2026 12:00 EST -> should be OPEN for 2026-12-09_WED_PM
    const thuNoon = app.zonedWallClockToEpochMs(2026, 12, 3, 12, 0, tz);
    const w1 = app.computeCycleWindow(wedRule, thuNoon, tz);
    assert.equal(w1.cycleKey, '2026-12-09_WED_PM');
    assert.equal(w1.state, 'OPEN');
    assert.ok(w1.tClear <= w1.tOpen && w1.tOpen < w1.tClose && w1.tClose <= w1.tEvent);

    // 2) Wednesday Dec 9, 2026 17:00 EST (after 16:30 close, during game before 19:30 clear) -> CLOSED, same cycle!
    const wedGameTime = app.zonedWallClockToEpochMs(2026, 12, 9, 17, 0, tz);
    const w2 = app.computeCycleWindow(wedRule, wedGameTime, tz);
    assert.equal(w2.cycleKey, '2026-12-09_WED_PM');
    assert.equal(w2.state, 'CLOSED');

    // 3) Wednesday Dec 9, 2026 19:31 EST (1 min after 19:30 Clear_Rule) -> rolls over to 2026-12-16_WED_PM OPEN!
    const wedAfterClear = app.zonedWallClockToEpochMs(2026, 12, 9, 19, 31, tz);
    const w3 = app.computeCycleWindow(wedRule, wedAfterClear, tz);
    assert.equal(w3.cycleKey, '2026-12-16_WED_PM');
    assert.equal(w3.state, 'OPEN');
  });

  it('supports delayed Open_Rule (PENDING state) and "Next" prefix rules', () => {
    const tz = 'America/Toronto';
    const delayedRule = {
      sessionCode: 'WED_PM',
      enabled: true,
      clearRule: 'Wed 20:00',
      openRule: 'Sun 12:00',
      closeRule: 'Wed 16:00',
      eventRule: 'Next Wed 17:30',
    };
    const friMorning = app.zonedWallClockToEpochMs(2026, 12, 4, 9, 0, tz);
    const w = app.computeCycleWindow(delayedRule, friMorning, tz);
    assert.equal(w.cycleKey, '2026-12-09_WED_PM');
    assert.equal(w.state, 'PENDING');
  });
});

describe('Multi-Factor Balanced Team Optimizer (2 vs 4 Teams, Skill, GK, 40+)', () => {
  it('splits 12 players into 2 equal teams balancing GKs, Skill, and 40+ veterans', () => {
    const players = [
      { name: 'GK1', skillLevel: 4, ageGroup: '40+', positions: 'Goalkeeper', submittedAtMs: 1 },
      { name: 'GK2', skillLevel: 4, ageGroup: 'Under 30', positions: 'Goalkeeper', submittedAtMs: 2 },
      { name: 'P3', skillLevel: 5, ageGroup: '40+', positions: 'Forward', submittedAtMs: 3 },
      { name: 'P4', skillLevel: 5, ageGroup: 'Under 30', positions: 'Midfield', submittedAtMs: 4 },
      { name: 'P5', skillLevel: 4, ageGroup: '40+', positions: 'Defense', submittedAtMs: 5 },
      { name: 'P6', skillLevel: 4, ageGroup: '40+', positions: 'Defense', submittedAtMs: 6 },
      { name: 'P7', skillLevel: 3, ageGroup: '30–39', positions: 'Midfield', submittedAtMs: 7 },
      { name: 'P8', skillLevel: 3, ageGroup: '30–39', positions: 'Forward', submittedAtMs: 8 },
      { name: 'P9', skillLevel: 2, ageGroup: 'Under 30', positions: 'Defense', submittedAtMs: 9 },
      { name: 'P10', skillLevel: 2, ageGroup: 'Under 30', positions: 'Midfield', submittedAtMs: 10 },
      { name: 'P11', skillLevel: 1, ageGroup: '40+', positions: 'Any', submittedAtMs: 11 },
      { name: 'P12', skillLevel: 1, ageGroup: '40+', positions: 'Any', submittedAtMs: 12 },
    ];

    const res = app.generateBalancedTeams(players, 'AUTO');
    assert.equal(res.teamCount, 2);
    assert.equal(res.teams[0].count, 6);
    assert.equal(res.teams[1].count, 6);
    // GKs split 1 and 1
    assert.equal(res.teams[0].gkCount, 1);
    assert.equal(res.teams[1].gkCount, 1);
    // Total skill 38 -> 19 vs 19!
    assert.equal(res.teams[0].totalSkill, 19);
    assert.equal(res.teams[1].totalSkill, 19);
    // 6 veterans (40+) -> 3 vs 3!
    assert.equal(res.teams[0].count40Plus, 3);
    assert.equal(res.teams[1].count40Plus, 3);
  });

  it('automatically switches to 4 balanced teams when headcount >= 28 (e.g. 45 players -> 12,11,11,11)', () => {
    const players = [];
    for (let i = 1; i <= 45; i++) {
      players.push({
        name: 'Player' + i,
        skillLevel: ((i - 1) % 5) + 1,
        ageGroup: i % 3 === 0 ? '40+' : 'Under 30',
        positions: i <= 4 ? 'Goalkeeper' : 'Midfield',
        submittedAtMs: i * 1000,
      });
    }
    const res = app.generateBalancedTeams(players, 'AUTO');
    assert.equal(res.teamCount, 4);
    const counts = res.teams.map((t) => t.count);
    assert.equal(Math.max(...counts) - Math.min(...counts) <= 1, true);
    // 4 GKs distributed 1 per team
    assert.deepEqual(res.teams.map((t) => t.gkCount), [1, 1, 1, 1]);
  });
});

describe('End-to-End Web App Flow: Profile Gate, Threshold Auto-Team & Auto-Cancel, Waitlist, Cycle Rollover', () => {
  it('enforces Profile Gate, forms teams at 10+, cancels teams when dropping to 9, and hides emails/skills publicly', () => {
    const mainSs = new MockSpreadsheet('MAIN_SS', 'America/Toronto');
    const profileSs = new MockSpreadsheet('PROFILE_SS', 'America/Toronto');

    const profileRows = [
      ['Timestamp', 'Email', 'Full Name', 'Preferred Name', 'Phone (Optional)', 'Age Group', 'Skill Level', 'Preferred Position'],
    ];
    for (let i = 1; i <= 12; i++) {
      profileRows.push([
        '2026-12-01',
        `p${i}@example.org`,
        `Full Player ${i}`,
        `Player${i}`,
        '',
        i % 2 === 0 ? '40+' : 'Under 30',
        ((i - 1) % 5) + 1,
        i <= 2 ? 'Goalkeeper' : 'Midfield',
      ]);
    }
    profileSs.sheets.push(new MockSheet('Form Responses 1', profileRows));

    const { triggers } = installGasGlobals(mainSs, {
      [app.APP_CONFIG.DEFAULTS.PROFILE_SHEET_ID]: profileSs,
    });

    app.setupSystem();
    assert.equal(triggers.length, 1);

    const nowOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 14, 0, 'America/Toronto'));

    // 1) Unregistered user checkProfile -> profileExists: false, no redirect, returns form URL
    const missingCheck = app.checkProfile('SAT_AM', 'stranger@outlook.com', nowOpen);
    assert.equal(missingCheck.ok, true);
    assert.equal(missingCheck.validEmail, true);
    assert.equal(missingCheck.profileExists, false);
    assert.ok(missingCheck.profileFormUrl.includes('docs.google.com/forms'));

    // Unregistered submitRegistration is blocked
    const blockedSubmit = app.submitRegistration('SAT_AM', 'stranger@outlook.com', nowOpen);
    assert.equal(blockedSubmit.ok, false);
    assert.equal(blockedSubmit.code, 'PROFILE_MISSING');

    // 2) Sign up 9 registered players -> below Min_Team_Players (10), so UNGROUPED
    for (let i = 1; i <= 9; i++) {
      const sub = app.submitRegistration('SAT_AM', `p${i}@example.org`, new Date(nowOpen.getTime() + i * 1000));
      assert.equal(sub.ok, true);
    }
    let page = app.getPageData('SAT_AM', 'p1@example.org', nowOpen);
    assert.equal(page.rosterStats.activeCount, 9);
    assert.notEqual(page.rosterStats.teamStatus, 'GROUPED');
    assert.equal(page.rosterStats.teams.length, 0);

    // 3) 10th player signs up -> hits Min_Team_Players (10), automatically forms 2 balanced teams!
    const tenth = app.submitRegistration('SAT_AM', 'p10@example.org', new Date(nowOpen.getTime() + 10000));
    assert.equal(tenth.ok, true);
    assert.equal(tenth.payload.rosterStats.activeCount, 10);
    assert.equal(tenth.payload.rosterStats.teamStatus, 'GROUPED');
    assert.equal(tenth.payload.rosterStats.teams.length, 2);
    assert.equal(tenth.payload.rosterStats.teams[0].count, 5);
    assert.equal(tenth.payload.rosterStats.teams[1].count, 5);

    // Verify public payload does NOT leak other players' emails or raw skill ratings
    const serializedPublic = JSON.stringify(tenth.payload.rosterStats);
    assert.equal(serializedPublic.includes('@example.org'), false);
    assert.equal(serializedPublic.includes('skillLevel'), false);

    // 4) Player 5 cancels -> headcount drops to 9 (< 10) -> automatically cancels teams!
    const cancelRes = app.cancelRegistration('SAT_AM', 'p5@example.org', new Date(nowOpen.getTime() + 20000));
    assert.equal(cancelRes.ok, true);
    assert.equal(cancelRes.payload.rosterStats.activeCount, 9);
    assert.equal(cancelRes.payload.rosterStats.teamStatus, 'CANCELLED_UNDER_MIN');
    assert.equal(cancelRes.payload.rosterStats.teams.length, 0);

    // 5) Closed window blocks new signups/cancellations while preserving roster display
    const satClosed = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 0, 'America/Toronto'));
    const closedAttempt = app.submitRegistration('SAT_AM', 'p11@example.org', satClosed);
    assert.equal(closedAttempt.ok, false);
    assert.equal(closedAttempt.code, 'WINDOW_CLOSED');
    assert.equal(closedAttempt.payload.rosterStats.activeCount, 9);

    // 6) Next cycle rollover after Sat 09:30 archives summary & resets cleanly to 0 active for Dec 12!
    const satAfterClear = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 9, 35, 'America/Toronto'));
    const nextCyclePage = app.getPageData('SAT_AM', 'p1@example.org', satAfterClear);
    assert.equal(nextCyclePage.sessionMeta.cycleKey, '2026-12-12_SAT_AM');
    assert.equal(nextCyclePage.sessionMeta.currentState, 'OPEN');
    assert.equal(nextCyclePage.rosterStats.activeCount, 0);

    const summarySheet = mainSs.getSheetByName('Session_Summary');
    assert.equal(summarySheet.getLastRow(), 2);
    assert.equal(summarySheet.getRange(2, 1).getValue(), '2026-12-05_SAT_AM');
    assert.equal(summarySheet.getRange(2, 6).getValue(), 9);
  });
});
