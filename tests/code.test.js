const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ============================================================================
// IN-MEMORY GOOGLE APPS SCRIPT MOCKS (TDD V1.6.7 ACCEPTANCE SUITE)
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
    this.sheet._ensure(this.row, this.col);
    const v = this.sheet.grid[this.row - 1][this.col - 1];
    return v === undefined ? '' : v;
  }
  getValues() {
    this.sheet._ensure(this.row + this.numRows - 1, this.col + this.numCols - 1);
    const out = [];
    for (let r = 0; r < this.numRows; r++) {
      const arr = [];
      for (let c = 0; c < this.numCols; c++) {
        const v = this.sheet.grid[this.row - 1 + r][this.col - 1 + c];
        arr.push(v === undefined ? '' : v);
      }
      out.push(arr);
    }
    return out;
  }
  setValue(val) {
    if (this.sheet._throwOnWrite) throw new Error('Simulated Team_Board write failure');
    this.sheet._ensure(this.row, this.col);
    this.sheet.grid[this.row - 1][this.col - 1] = val;
    return this;
  }
  setValues(vals) {
    if (this.sheet._throwOnWrite) throw new Error('Simulated write failure');
    this.sheet._ensure(this.row + vals.length - 1, this.col + vals[0].length - 1);
    for (let r = 0; r < vals.length; r++) {
      for (let c = 0; c < vals[r].length; c++) {
        this.sheet.grid[this.row - 1 + r][this.col - 1 + c] = vals[r][c];
      }
    }
    return this;
  }
  setBackground() { return this; }
  setFontColor() { return this; }
  setFontWeight() { return this; }
  setNumberFormat() { return this; }
  setWrap() { return this; }
  setVerticalAlignment() { return this; }
  insertCheckboxes() { return this; }
  protect() {
    return {
      setDescription() { return this; },
      addEditor() { return this; },
      getEditors() { return []; },
      removeEditors() { return this; },
      addEditors() { return this; },
      canDomainEdit() { return false; },
    };
  }
}

class MockSheet {
  constructor(name, rows = []) {
    this.name = name;
    this.grid = rows.map((r) => r.slice());
    this._throwOnWrite = false;
  }
  _ensure(r, c) {
    while (this.grid.length < r) this.grid.push([]);
    for (let i = 0; i < r; i++) while (this.grid[i].length < c) this.grid[i].push('');
  }
  getName() { return this.name; }
  setName(n) { this.name = n; }
  getMaxRows() { return Math.max(this.grid.length, 100); }
  getLastRow() {
    for (let r = this.grid.length - 1; r >= 0; r--) {
      if (this.grid[r].some((v) => v !== '' && v !== undefined && v !== null)) return r + 1;
    }
    return 0;
  }
  getLastColumn() {
    let m = 0;
    for (let r = 0; r < this.grid.length; r++) {
      for (let c = this.grid[r].length - 1; c >= 0; c--) {
        if (this.grid[r][c] !== '' && this.grid[r][c] !== undefined && this.grid[r][c] !== null) {
          if (c + 1 > m) m = c + 1;
          break;
        }
      }
    }
    return m;
  }
  getRange(r, c, nr = 1, nc = 1) {
    if (typeof r === 'string') {
      const m = r.match(/^([A-Z]+)(\d+)?(?::([A-Z]+)(\d+)?)?$/i);
      const colNum = (s) => s.toUpperCase().split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0);
      const c1 = colNum(m[1]), r1 = m[2] ? +m[2] : 1;
      const c2 = m[3] ? colNum(m[3]) : c1, r2 = m[4] ? +m[4] : r1;
      return new MockRange(this, r1, c1, r2 - r1 + 1, c2 - c1 + 1);
    }
    return new MockRange(this, r, c, nr, nc);
  }
  setFrozenRows() { return this; }
  setColumnWidth() { return this; }
  getProtections() { return []; }
}

class MockSpreadsheet {
  constructor(id) {
    this.id = id;
    this.sheets = [];
  }
  setSpreadsheetTimeZone() {}
  getSheetByName(n) { return this.sheets.find((s) => s.name === n) || null; }
  getSheets() { return this.sheets; }
  insertSheet(n) {
    const s = new MockSheet(n);
    this.sheets.push(s);
    return s;
  }
  deleteSheet(s) {
    const idx = this.sheets.indexOf(s);
    if (idx !== -1) this.sheets.splice(idx, 1);
  }
}

const app = require('../src/app/Code.gs');

function makeEnv(profileCount = 15, opts = {}) {
  app.resetProfileCacheForTests_();
  const mainSs = new MockSpreadsheet('MAIN');
  const profileSs = new MockSpreadsheet('PROFILES');

  const pRows = [
    ['Player_ID', 'Email', 'Preferred_Name', 'Age_Group', 'Skill_Level_Self', 'Skill_Level_Audit', 'Preferred_Position', 'Timestamp'],
  ];
  for (let i = 1; i <= profileCount; i++) {
    pRows.push([
      'PID-' + i,
      `p${i}@example.com`,
      `Player${i}`,
      i % 2 === 0 ? '40_PLUS' : 'UNDER_30',
      ((i - 1) % 5) + 1,
      i === 1 ? 5 : '', // Player 1 has Skill_Level_Audit = 5 overriding Self = 1 (AT-07)
      'MIDFIELD',
      new Date('2026-12-01T10:00:00Z'),
    ]);
  }
  if (opts.addDuplicateEmail) {
    pRows.push(['PID-DUP', 'p2@example.com', 'Dup', 'UNDER_30', 3, '', 'MIDFIELD', new Date()]);
  }
  profileSs.sheets.push(new MockSheet('Profiles', pRows));

  let lockAvailable = true;
  const legacyProfileSheetId = 'LEGACY-TEST-PROFILES';
  const legacyProps = {
    ENV_NAME: 'qa',
    PROFILE_SHEET_ID: legacyProfileSheetId,
    PROFILE_FORM_URL: 'https://example.test/legacy-form',
  };
  global.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k) => (Object.prototype.hasOwnProperty.call(legacyProps, k) ? legacyProps[k] : null),
      getProperties: () => ({ ...legacyProps }),
      setProperties: (u) => Object.assign(legacyProps, u),
    }),
  };
  global.SpreadsheetApp = {
    getActiveSpreadsheet: () => mainSs,
    openById: (id) => {
      if (opts.profileUnavailable) throw new Error('Access denied');
      if (id === legacyProfileSheetId) return profileSs;
      throw new Error('Unknown sheet');
    },
    getUi: () => { throw new Error('headless'); },
    ProtectionType: { RANGE: 'RANGE' },
    flush: () => {},
  };
  global.LockService = {
    getScriptLock: () => ({
      tryLock: () => lockAvailable,
      releaseLock: () => {},
    }),
  };
  global.ScriptApp = {
    getProjectTriggers: () => [],
    deleteTrigger: () => {},
  };
  global.Session = { getEffectiveUser: () => 'admin@example.com' };

  app.setupSystem();
  return {
    mainSs,
    profileSs,
    setLockAvailable: (v) => { lockAvailable = v; },
  };
}

// ============================================================================
// ACCEPTANCE TESTS (TDD V1.6.7 §23)
// ============================================================================

describe('TDD V1.6.7 — Profile Lookup, Audit Skill & Duplicates (AT-05..AT-07)', () => {
  it('prioritizes Skill_Level_Audit over Skill_Level_Self and returns permanent Player_ID', () => {
    makeEnv(5);
    const res = app.checkProfile('P1@EXAMPLE.COM', 'SAT_AM');
    assert.equal(res.ok, true);
    assert.equal(res.playerId, 'PID-1');
    assert.equal(res.profile.skillLevel, 5); // Audit 5 overrides Self 1
  });

  it('returns PROFILE_NOT_FOUND and PROFILE_DUPLICATE without picking arbitrarily', () => {
    makeEnv(5, { addDuplicateEmail: true });
    assert.equal(app.checkProfile('unknown@example.com', 'SAT_AM').code, 'PROFILE_NOT_FOUND');
    assert.equal(app.checkProfile('p2@example.com', 'SAT_AM').code, 'PROFILE_DUPLICATE');

    // Autocomplete directory & search exclude duplicates, match name/email, and return empty when no user matches
    const dir = app.getProfileDirectory(false);
    assert.equal(dir.ok, true);
    assert.equal(dir.profiles.some((p) => p.email === 'p2@example.com'), false);
    assert.equal(app.searchProfiles('player3').matches.length, 1);
    assert.equal(app.searchProfiles('p4@example').matches[0].name, 'Player4');
    assert.equal(app.searchProfiles('nonexistent_person').matches.length, 0);
  });
});

describe('TDD V1.6.7 — Schedule, Cycle_Key, DST & Ad-Hoc One-Time Sessions (AT-37..AT-40)', () => {
  it('handles Toronto DST transition cleanly and enforces CLOSED deadline', () => {
    const rule = {
      sessionCode: 'SUN_AM',
      enabled: true,
      clearRule: 'Sun 09:30',
      openRule: 'Sun 09:30',
      closeRule: 'Sun 06:30',
      eventRule: 'Sun 07:30',
      minTeamPlayers: 10,
      playersPerTeam: 12,
      teamCountThreshold: 40,
      defaultTeamCount: 2,
      teamGenerationDelayMinutes: 120,
    };
    // Spring-forward DST weekend in Toronto: Sunday March 8, 2026
    const satBeforeDst = app.zonedWallClockToEpochMs(2026, 3, 7, 15, 0, 'America/Toronto');
    const w = app.computeCycleWindow(rule, satBeforeDst, 'America/Toronto');
    assert.equal(w.ok, true);
    assert.equal(w.state, 'OPEN');
    const evParts = app.getZonedParts_(w.tEvent, 'America/Toronto');
    assert.equal(evParts.hour, 7);
    assert.equal(evParts.minute, 30);

    // One-time ad-hoc Thursday session
    const adhoc = {
      sessionCode: 'THU_ADHOC',
      enabled: true,
      clearRule: '2026-12-07 09:00',
      openRule: '2026-12-07 09:00',
      closeRule: '2026-12-10 17:00',
      eventRule: '2026-12-10 18:00',
      minTeamPlayers: 10,
      playersPerTeam: 12,
      teamCountThreshold: 40,
      defaultTeamCount: 2,
      teamGenerationDelayMinutes: 60,
    };
    const wed = app.zonedWallClockToEpochMs(2026, 12, 9, 12, 0, 'America/Toronto');
    const wa = app.computeCycleWindow(adhoc, wed, 'America/Toronto');
    assert.equal(wa.ok, true);
    assert.equal(wa.oneTime, true);
    assert.equal(wa.state, 'OPEN');
    assert.equal(wa.cycleKey, '20261207-THU_ADHOC');
  });

  it('opens only the next upcoming weekly session (on Thu night: SAT_AM is OPEN, SUN_AM & WED_PM are PENDING)', () => {
    const { mainSs } = makeEnv(5);
    const thuNight = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 22, 17, 'America/Toronto'));
    const satPage = app.getPageData('SAT_AM', thuNight);
    const sunPage = app.getPageData('SUN_AM', thuNight);
    const wedPage = app.getPageData('WED_PM', thuNight);
    assert.equal(satPage.sessionMeta.state, 'OPEN');
    assert.equal(sunPage.sessionMeta.state, 'PENDING');
    assert.equal(wedPage.sessionMeta.state, 'PENDING');
    // Default session (no sessionCode) picks SAT_AM
    assert.equal(app.getPageData('', thuNight).sessionMeta.sessionCode, 'SAT_AM');
  });
});

describe('TDD V1.6.7 — Phase A/B, Capacity, FIFO Waitlist, 2 vs 4 Teams & Snake Draft (AT-01..AT-28)', () => {
  it('keeps all ACTIVE in Phase A, enforces capacity + FIFO promotion in Phase B, and switches 2 <-> 4 teams at threshold', () => {
    const { mainSs } = makeEnv(45);
    // Set SAT_AM Players_Per_Team = 6, Team_Count_Threshold = 14 for crisp testing
    const sched = mainSs.getSheetByName('Schedule_Rules');
    // SAT_AM is row 3: col 9 Min=10, col 10 Players_Per_Team=6, col 11 Threshold=14, col 13 Delay=120
    sched.getRange(3, 10).setValue(6);  // 2 teams = 12 capacity, 4 teams = 24 capacity
    sched.getRange(3, 11).setValue(14); // >= 14 eligible switches to 4 teams

    // Phase A: 30 min after Wed 19:30 open (delay 120m not elapsed yet)
    const phaseATime = new Date(app.zonedWallClockToEpochMs(2026, 12, 2, 20, 0, 'America/Toronto'));
    for (let i = 1; i <= 11; i++) {
      const r = app.submitRegistration('SAT_AM', `p${i}@example.com`, new Date(phaseATime.getTime() + i * 1000));
      assert.equal(r.ok, true);
      assert.equal(r.regStatus, 'ACTIVE'); // Phase A: all ACTIVE, no waitlist
    }
    const pageA = app.getPageData('SAT_AM', phaseATime);
    assert.equal(pageA.autoTeams.status, 'BEFORE_GENERATION_TIME');

    // Phase B: 3 hours after open (delay elapsed, 11 >= Min 10, capacity = 2 * 6 = 12)
    const phaseBTime = new Date(app.zonedWallClockToEpochMs(2026, 12, 2, 22, 30, 'America/Toronto'));
    // Player 12 joins -> fills capacity 12 (ACTIVE), triggers 2-team Snake Draft
    const r12 = app.submitRegistration('SAT_AM', 'p12@example.com', phaseBTime);
    assert.equal(r12.ok, true);
    assert.equal(r12.regStatus, 'ACTIVE');
    assert.equal(r12.payload.rosterStats.teamCount, 2);
    assert.equal(r12.payload.rosterStats.capacity, 12);
    assert.equal(r12.payload.autoTeams.status, 'GROUPED');
    assert.equal(r12.payload.autoTeams.teams.length, 2);

    // Player 13 joins -> exceeds 12 capacity -> WAITLIST (AT-18)
    const r13 = app.submitRegistration('SAT_AM', 'p13@example.com', new Date(phaseBTime.getTime() + 1000));
    assert.equal(r13.regStatus, 'WAITLIST');
    assert.equal(r13.payload.rosterStats.activeCount, 12);
    assert.equal(r13.payload.rosterStats.waitlistCount, 1);

    // ACTIVE Player 2 cancels -> Player 13 promoted FIFO to ACTIVE (AT-19)
    const c2 = app.cancelRegistration('SAT_AM', 'p2@example.com', new Date(phaseBTime.getTime() + 2000));
    assert.equal(c2.ok, true);
    assert.equal(app.checkProfile('p13@example.com', 'SAT_AM', phaseBTime).regStatus, 'ACTIVE');

    // Player 2 re-registers -> original row reused (no duplicate) -> WAITLIST (AT-04, AT-21)
    const r2Again = app.submitRegistration('SAT_AM', 'p2@example.com', new Date(phaseBTime.getTime() + 3000));
    assert.equal(r2Again.regStatus, 'WAITLIST');

    // Player 14 joins -> eligibleCount hits 14 (Threshold!) -> switches to 4 teams, capacity 24, everyone promoted! (AT-22)
    const r14 = app.submitRegistration('SAT_AM', 'p14@example.com', new Date(phaseBTime.getTime() + 4000));
    assert.equal(r14.payload.rosterStats.teamCount, 4);
    assert.equal(r14.payload.rosterStats.capacity, 24);
    assert.equal(r14.payload.rosterStats.activeCount, 14);
    assert.equal(r14.payload.rosterStats.waitlistCount, 0);
    assert.equal(r14.payload.autoTeams.teams.length, 4);

    // Player 14 cancels -> eligibleCount drops to 13 (< 14) -> returns to 2 teams, capacity 12, 1 moved to WAITLIST (AT-23, AT-25)
    const c14 = app.cancelRegistration('SAT_AM', 'p14@example.com', new Date(phaseBTime.getTime() + 5000));
    assert.equal(c14.payload.rosterStats.teamCount, 2);
    assert.equal(c14.payload.rosterStats.activeCount, 12);
    assert.equal(c14.payload.rosterStats.waitlistCount, 1);
  });

  it('produces exact Snake Draft sequences for 2 teams (A,B,B,A) and 4 teams (A,B,C,D,D,C,B,A) (AT-26, AT-27)', () => {
    const players = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      email: `p${i}@example.com`,
      name: `P${i}`,
      skill: 10 - i, // strictly descending 9,8,7,6,5,4,3,2
      firstMs: i,
    }));
    const two = app.generateSnakeDraftTeams(players.slice(0, 4), 2);
    assert.deepEqual(two.teams[0].players.map((p) => p.name), ['P1', 'P4']); // A, _, _, A
    assert.deepEqual(two.teams[1].players.map((p) => p.name), ['P2', 'P3']); // _, B, B, _

    const four = app.generateSnakeDraftTeams(players, 4);
    assert.deepEqual(four.teams[0].players.map((p) => p.name), ['P1', 'P8']); // A, ..., A
    assert.deepEqual(four.teams[1].players.map((p) => p.name), ['P2', 'P7']); // B, ..., B
    assert.deepEqual(four.teams[2].players.map((p) => p.name), ['P3', 'P6']); // C, ..., C
    assert.deepEqual(four.teams[3].players.map((p) => p.name), ['P4', 'P5']); // D, D
  });
});

describe('TDD V1.6.7 — Manual_Teams Protection, Lock Timeout, Write Failure & Closed Deadline (AT-29..AT-38)', () => {
  it('never overwrites Manual_Teams during automatic rebuilds, preserves registration on Team_Board error, and rejects CLOSED/LOCK_TIMEOUT', () => {
    const { mainSs, setLockAvailable } = makeEnv(12);
    const tOpen = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 13, 0, 'America/Toronto'));

    for (let i = 1; i <= 10; i++) {
      app.submitRegistration('SAT_AM', `p${i}@example.com`, new Date(tOpen.getTime() + i * 1000));
    }

    // Admin manually writes Manual_Teams in Team_Board
    const board = mainSs.getSheetByName('Team_Board');
    const manualOriginal = [
      'Team A:',
      'Player1 | p1@example.com', 'Player2 | p2@example.com', 'Player3 | p3@example.com',
      'Player4 | p4@example.com', 'Player5 | p5@example.com',
      '',
      'Team B:',
      'Player6 | p6@example.com', 'Player7 | p7@example.com', 'Player8 | p8@example.com',
      'Player9 | p9@example.com', 'Player10 | p10@example.com',
    ].join('\n');
    board.getRange(2, 5).setValue(manualOriginal);

    // Valid manual teams display counts & Skill Totals (AT-30)
    let page = app.getPageData('SAT_AM', tOpen);
    assert.equal(page.manualTeams.status, 'VALID');
    assert.equal(page.manualTeams.teams.length, 2);

    // Player 11 signs up -> Auto_Teams rebuilds, Manual_Teams is untouched byte-for-byte & shows NEEDS_REVIEW (AT-31..AT-33)
    const r11 = app.submitRegistration('SAT_AM', 'p11@example.com', new Date(tOpen.getTime() + 20000));
    assert.equal(board.getRange(2, 5).getValue(), manualOriginal);
    assert.equal(r11.payload.manualTeams.status, 'NEEDS_REVIEW');

    // Lock timeout -> no write performed (AT-35)
    setLockAvailable(false);
    const lockRes = app.submitRegistration('SAT_AM', 'p12@example.com', tOpen);
    assert.equal(lockRes.ok, false);
    assert.equal(lockRes.code, 'LOCK_TIMEOUT');
    setLockAvailable(true);

    // Team_Board write failure -> Registration still succeeds, returns REBUILD_REQUIRED (AT-34)
    board._throwOnWrite = true;
    const failBoardRes = app.submitRegistration('SAT_AM', 'p12@example.com', new Date(tOpen.getTime() + 30000));
    assert.equal(failBoardRes.ok, true);
    assert.equal(failBoardRes.registrationStatus, 'SUCCESS');
    assert.equal(failBoardRes.teamStatus, 'REBUILD_REQUIRED');
    board._throwOnWrite = false;

    // Submit/Cancel after closing & within Roster_Freeze_Hours (1h before kickoff) -> ROSTER_FROZEN
    const afterFreeze = new Date(app.zonedWallClockToEpochMs(2026, 12, 5, 7, 0, 'America/Toronto'));
    assert.equal(app.submitRegistration('SAT_AM', 'p12@example.com', afterFreeze).code, 'ROSTER_FROZEN');
    assert.equal(app.cancelRegistration('SAT_AM', 'p1@example.com', afterFreeze).code, 'ROSTER_FROZEN');

    // Submit/Cancel after closing but BEFORE Roster_Freeze_Hours -> REGISTRATION_CLOSED (AT-37, AT-38)
    mainSs.getSheetByName('Schedule_Rules').getRange(3, 7).setValue('Fri 19:00');
    const afterCloseBeforeFreeze = new Date(app.zonedWallClockToEpochMs(2026, 12, 4, 20, 0, 'America/Toronto'));
    assert.equal(app.submitRegistration('SAT_AM', 'p12@example.com', afterCloseBeforeFreeze).code, 'REGISTRATION_CLOSED');
    assert.equal(app.cancelRegistration('SAT_AM', 'p1@example.com', afterCloseBeforeFreeze).code, 'REGISTRATION_CLOSED');
  });

  it('preserves strict FIFO priority for Phase-A excess registrants over new Phase-B arrivals and bypasses CacheService on profile miss', () => {
    const cacheStore = {};
    global.CacheService = {
      getScriptCache: () => ({
        get: (k) => cacheStore[k] || null,
        put: (k, v) => { cacheStore[k] = v; },
      }),
    };

    const { mainSs, profileSs } = makeEnv(16);
    const sched = mainSs.getSheetByName('Schedule_Rules');
    sched.getRange(3, 10).setValue(5); // Players_Per_Team = 5 -> 2 teams = 10 capacity

    // 12 players sign up in Phase A (all ACTIVE, including zack = p12)
    const phaseA = new Date(app.zonedWallClockToEpochMs(2026, 12, 2, 20, 0, 'America/Toronto'));
    for (let i = 1; i <= 12; i++) {
      assert.equal(app.submitRegistration('SAT_AM', `p${i}@example.com`, new Date(phaseA.getTime() + i * 1000)).regStatus, 'ACTIVE');
    }

    // Add a brand-new 17th player (`aaron@example.com`) directly to Profiles AFTER cache was populated
    const profSheet = profileSs.getSheetByName('Profiles');
    profSheet.getRange(profSheet.getLastRow() + 1, 1, 1, 8).setValues([
      ['PID-17', 'aaron@example.com', 'AaronNew', 'UNDER_30', 3, '', 'MIDFIELD', new Date()],
    ]);
    app.resetProfileCacheForTests_(); // Clear in-memory var so it hits CacheService first, misses `aaron`, and refreshes live!

    // Aaron signs up in Phase B (alphabetically before p11/p12, but arrived AFTER Phase A!)
    const phaseB = new Date(app.zonedWallClockToEpochMs(2026, 12, 3, 12, 0, 'America/Toronto'));
    const rAaron = app.submitRegistration('SAT_AM', 'aaron@example.com', phaseB);
    assert.equal(rAaron.ok, true);
    assert.equal(rAaron.regStatus, 'WAITLIST');

    // Waitlist order must keep p11, p12 (Phase A excess) ahead of AaronNew (Phase B arrival)!
    assert.deepEqual(
      rAaron.payload.allPlayers.waitlist.map((w) => w.name),
      ['Player11', 'Player12', 'AaronNew']
    );

    delete global.CacheService;
  });
});
