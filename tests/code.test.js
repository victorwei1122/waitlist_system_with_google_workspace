const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

/**
 * Loads `Code.gs` inside an isolated VM context with configurable Apps Script mocks.
 */
function loadCodeGs(overrides = {}) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

  const propsStore = { ...(overrides.initialProps || {}) };
  let lockCount = 0;
  let flushCount = 0;
  const triggerLog = [];
  const deletedTriggers = [];

  const mockForm = {
    title: '',
    description: '',
    publishedUrl: 'https://docs.google.com/forms/d/e/test-form-id/viewform',
    setTitle(t) {
      this.title = t;
    },
    setDescription(d) {
      this.description = d;
    },
    getPublishedUrl() {
      return this.publishedUrl;
    },
  };

  function createMockSheet(name, initialGrid = {}) {
    const grid = { ...initialGrid };
    const formulas = {};
    const formats = {};

    function parseA1(a1) {
      const m = /^([A-Z]+)(\d+)$/i.exec(a1);
      if (!m) return null;
      const colStr = m[1].toUpperCase();
      let col = 0;
      for (let i = 0; i < colStr.length; i++) {
        col = col * 26 + (colStr.charCodeAt(i) - 64);
      }
      return { row: Number(m[2]), col };
    }

    function key(r, c) {
      return `${r}:${c}`;
    }

    function getCell(r, c) {
      return grid[key(r, c)] !== undefined ? grid[key(r, c)] : '';
    }

    function setCell(r, c, val) {
      grid[key(r, c)] = val;
    }

    function makeRange(r1, c1, numRows, numCols) {
      return {
        getRow: () => r1,
        getLastRow: () => r1 + numRows - 1,
        getColumn: () => c1,
        getLastColumn: () => c1 + numCols - 1,
        getSheet: () => sheetApi,
        getValue: () => getCell(r1, c1),
        getDisplayValue: () => {
          const v = getCell(r1, c1);
          return v === undefined || v === null ? '' : String(v);
        },
        setValue(val) {
          setCell(r1, c1, val);
          return this;
        },
        getValues() {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const row = [];
            for (let c = 0; c < numCols; c++) {
              row.push(getCell(r1 + r, c1 + c));
            }
            out.push(row);
          }
          return out;
        },
        setValues(vals) {
          for (let r = 0; r < vals.length; r++) {
            for (let c = 0; c < vals[r].length; c++) {
              setCell(r1 + r, c1 + c, vals[r][c]);
            }
          }
          return this;
        },
        getFormulas() {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const row = [];
            for (let c = 0; c < numCols; c++) {
              row.push(formulas[key(r1 + r, c1 + c)] || '');
            }
            out.push(row);
          }
          return out;
        },
        setFormulas(vals) {
          for (let r = 0; r < vals.length; r++) {
            for (let c = 0; c < vals[r].length; c++) {
              formulas[key(r1 + r, c1 + c)] = vals[r][c];
            }
          }
          return this;
        },
        clearContent() {
          for (let r = 0; r < numRows; r++) {
            for (let c = 0; c < numCols; c++) {
              delete grid[key(r1 + r, c1 + c)];
            }
          }
          return this;
        },
        merge() {
          return this;
        },
        setBackground() { return this; },
        setFontColor() { return this; },
        setFontWeight() { return this; },
        setFontSize() { return this; },
        setFontStyle() { return this; },
        setFontFamily() { return this; },
        setVerticalAlignment() { return this; },
        setWrapStrategy() { return this; },
        setDataValidation() { return this; },
        setNumberFormat(fmt) {
          for (let r = 0; r < numRows; r++) {
            for (let c = 0; c < numCols; c++) {
              formats[key(r1 + r, c1 + c)] = fmt;
            }
          }
          return this;
        },
        _formats: formats,
      };
    }

    const sheetApi = {
      _grid: grid,
      _formulas: formulas,
      _formats: formats,
      getName: () => name,
      getFormUrl: () => (name === 'Form Responses 1' ? 'https://docs.google.com/forms/d/test/edit' : null),
      getLastRow() {
        let maxR = 0;
        for (const k of Object.keys(grid)) {
          if (grid[k] === '' || grid[k] === undefined) continue;
          const r = Number(k.split(':')[0]);
          if (r > maxR) maxR = r;
        }
        return maxR;
      },
      getLastColumn() {
        let maxC = 0;
        for (const k of Object.keys(grid)) {
          if (grid[k] === '' || grid[k] === undefined) continue;
          const c = Number(k.split(':')[1]);
          if (c > maxC) maxC = c;
        }
        return maxC;
      },
      getRange(a, b, c, d) {
        if (typeof a === 'string') {
          if (a === 'E:E') return makeRange(1, 5, 100, 1);
          const parts = a.split(':');
          const start = parseA1(parts[0]);
          const end = parts[1] ? parseA1(parts[1]) : start;
          return makeRange(
            start.row,
            start.col,
            end.row - start.row + 1,
            end.col - start.col + 1
          );
        }
        return makeRange(a, b, c || 1, d || 1);
      },
      setColumnWidth() {},
      setFrozenRows() {},
    };

    return sheetApi;
  }

  const sheetsMap = {};
  if (overrides.sheets) {
    for (const [name, sheet] of Object.entries(overrides.sheets)) {
      sheetsMap[name] = sheet;
    }
  }

  const mockSpreadsheet = {
    getSheetByName: (name) => sheetsMap[name] || null,
    getSheets: () => Object.values(sheetsMap),
    insertSheet: (name) => {
      const s = createMockSheet(name);
      sheetsMap[name] = s;
      return s;
    },
    getFormUrl: () =>
      overrides.linkedFormUrl !== undefined
        ? overrides.linkedFormUrl
        : 'https://docs.google.com/forms/d/test/edit',
    getSpreadsheetTimeZone: () => 'America/Toronto',
    toast() {},
  };

  const existingTriggers = (overrides.existingTriggers || []).map((fnName, idx) => ({
    id: idx + 1,
    getHandlerFunction: () => fnName,
  }));

  const FakeDate = overrides.fixedDate
    ? class extends Date {
        constructor(...args) {
          if (args.length === 0) {
            super(overrides.fixedDate.getTime());
          } else {
            super(...args);
          }
        }
        static now() {
          return overrides.fixedDate.getTime();
        }
      }
    : Date;

  const sandbox = {
    module: { exports: {} },
    Date: FakeDate,
    Map,
    Array,
    Number,
    String,
    Boolean,
    Math,
    isFinite,
    Logger: { log: () => {} },
    Session: { getScriptTimeZone: () => 'America/Toronto' },
    Utilities: {
      formatDate(date, tz, fmt) {
        const d = new Date(date.getTime());
        const pad = (n) => String(n).padStart(2, '0');
        const datePart = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        if (fmt === 'yyyy-MM-dd') return datePart;
        return (
          `${datePart} ` +
          `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
        );
      },
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {
          lockCount++;
        },
        releaseLock: () => {},
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in propsStore ? propsStore[k] : null),
        setProperty: (k, v) => {
          propsStore[k] = String(v);
        },
      }),
    },
    SpreadsheetApp: {
      WrapStrategy: { WRAP: 'WRAP' },
      getActiveSpreadsheet: () => mockSpreadsheet,
      flush: () => {
        flushCount++;
      },
      newDataValidation: () => {
        const builder = {
          requireNumberGreaterThanOrEqualTo: () => builder,
          requireValueInList: () => builder,
          requireNumberBetween: () => builder,
          setAllowInvalid: () => builder,
          setHelpText: () => builder,
          build: () => ({}),
        };
        return builder;
      },
      getUi: () => {
        throw new Error('No UI in unit test');
      },
    },
    FormApp: {
      openByUrl: (url) => {
        if (!url) throw new Error('Invalid URL');
        return mockForm;
      },
    },
    ScriptApp: {
      WeekDay: {
        SUNDAY: 'SUNDAY',
        MONDAY: 'MONDAY',
        TUESDAY: 'TUESDAY',
        WEDNESDAY: 'WEDNESDAY',
        THURSDAY: 'THURSDAY',
        FRIDAY: 'FRIDAY',
        SATURDAY: 'SATURDAY',
      },
      getProjectTriggers: () => existingTriggers,
      deleteTrigger: (t) => deletedTriggers.push(t.getHandlerFunction()),
      newTrigger: (handler) => {
        const entry = { handler, type: null, hour: null, day: null };
        const builder = {
          forSpreadsheet() {
            entry.type = 'spreadsheet';
            return builder;
          },
          onFormSubmit() {
            entry.event = 'onFormSubmit';
            return builder;
          },
          onEdit() {
            entry.event = 'onEdit';
            return builder;
          },
          timeBased() {
            entry.type = 'timeBased';
            return builder;
          },
          onWeekDay(d) {
            entry.day = d;
            return builder;
          },
          atHour(h) {
            entry.hour = h;
            return builder;
          },
          create() {
            triggerLog.push(entry);
            return entry;
          },
        };
        return builder;
      },
    },
    createMockSheet,
  };

  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  return {
    exports: sandbox.module.exports,
    mockForm,
    mockSpreadsheet,
    sheetsMap,
    propsStore,
    triggerLog,
    deletedTriggers,
    getStats: () => ({ lockCount, flushCount }),
    createMockSheet,
  };
}

describe('Phone Normalization & Privacy Masking', () => {
  it('strips non-digits and takes trailing 10 digits', () => {
    const { exports } = loadCodeGs();
    assert.equal(exports.normalizePhone('+1 (416) 555-1234'), '4165551234');
    assert.equal(exports.normalizePhone('416.555.1234'), '4165551234');
    assert.equal(exports.normalizePhone(9051234567), '9051234567');
    assert.equal(exports.normalizePhone('   '), '');
    assert.equal(exports.normalizePhone(null), '');
  });

  it('masks participant name using last 4 digits only', () => {
    const { exports } = loadCodeGs();
    assert.equal(exports.formatMaskedName('  Alice  ', '4165551234'), 'Alice (***-1234)');
    assert.equal(exports.formatMaskedName('', '4165559876'), 'Participant (***-9876)');
  });
});

describe('FIFO Queue, Deduplication, Cancellation & Waitlist Promotion', () => {
  const header = ['Timestamp', 'Name / Nickname', 'Phone Number', 'Action'];

  it('promotes #1 waitlist when a confirmed player cancels and preserves rank on duplicate signup', () => {
    const { exports } = loadCodeGs();
    const rows = [
      header,
      [new Date('2026-12-01T10:00:00Z'), 'Alice', '416-555-1111', 'Sign Up'],
      [new Date('2026-12-01T10:05:00Z'), 'Bob', '(416) 555-2222', 'Sign Up'],
      [new Date('2026-12-01T10:10:00Z'), 'Charlie', '+1 416 555 3333', 'Sign Up'],
      // Alice re-submits Sign Up with updated nickname -> updates name, keeps rank #1 timestamp
      [new Date('2026-12-01T10:12:00Z'), 'Alice C.', '14165551111', 'Sign Up'],
      // Bob cancels -> Charlie should promote to #2 Confirmed
      [new Date('2026-12-01T10:15:00Z'), 'Bob', '4165552222', 'Cancel'],
      // Dana signs up -> goes to Waitlist #1
      [new Date('2026-12-01T10:20:00Z'), 'Dana', '905-555-4444', 'Sign Up'],
      // Unknown person cancels -> safe no-op
      [new Date('2026-12-01T10:25:00Z'), 'Ghost', '905-555-9999', 'Cancel'],
    ];

    const colMap = exports.resolveResponseColumns(header);
    const roster = exports.buildRosterFromResponses(rows, colMap, 0, 2);

    assert.equal(roster.confirmed.length, 2);
    assert.deepEqual(
      JSON.parse(JSON.stringify(roster.confirmed.map((x) => [x.rank, x.name, x.phone]))),
      [
        [1, 'Alice C.', '4165551111'],
        [2, 'Charlie', '4165553333'],
      ]
    );

    assert.equal(roster.waitlist.length, 1);
    assert.deepEqual(
      JSON.parse(JSON.stringify(roster.waitlist.map((x) => [x.position, x.name, x.phone]))),
      [[1, 'Dana', '9055554444']]
    );
  });

  it('places a cancelled user who re-signs-up at the back of the FIFO queue', () => {
    const { exports } = loadCodeGs();
    const rows = [
      header,
      [new Date('2026-12-01T10:00:00Z'), 'Alice', '4165551111', 'Sign Up'],
      [new Date('2026-12-01T10:05:00Z'), 'Bob', '4165552222', 'Sign Up'],
      [new Date('2026-12-01T10:10:00Z'), 'Alice', '4165551111', 'Cancel'],
      [new Date('2026-12-01T10:15:00Z'), 'Alice', '4165551111', 'Sign Up'],
    ];

    const roster = exports.buildRosterFromResponses(rows, exports.resolveResponseColumns(header), 0, 1);
    assert.equal(roster.confirmed[0].name, 'Bob');
    assert.equal(roster.waitlist[0].name, 'Alice');
  });

  it('isolates rounds using Round Start Timestamp', () => {
    const { exports } = loadCodeGs();
    const roundStart = new Date('2026-12-02T12:00:00Z').getTime();
    const rows = [
      header,
      [new Date('2026-12-01T10:00:00Z'), 'Old Player', '4165550000', 'Sign Up'],
      [new Date('2026-12-02T12:00:00Z'), 'New Player', '4165551234', 'Sign Up'],
    ];

    const roster = exports.buildRosterFromResponses(
      rows,
      exports.resolveResponseColumns(header),
      roundStart,
      14
    );
    assert.equal(roster.confirmed.length, 1);
    assert.equal(roster.confirmed[0].name, 'New Player');
  });
});

describe('End-to-End Script Handlers (Form Submit, Settings Edit, Archive & Triggers)', () => {
  function setupEnvironment(options = {}) {
    const env = loadCodeGs(options);
    env.exports.initializeWorkbookLayout();

    const respSheet = env.createMockSheet('Form Responses 1');
    respSheet.getRange('A1:D1').setValues([
      ['Timestamp', 'Name / Nickname', 'Phone Number', 'Action'],
    ]);
    env.sheetsMap['Form Responses 1'] = respSheet;

    return env;
  }

  it('handleFormSubmit updates Live Roster and WhatsApp announcement without leaking full phones', () => {
    const env = setupEnvironment();
    const settings = env.sheetsMap['Settings'];
    settings.getRange('B5').setValue(1); // Capacity = 1

    const responses = env.sheetsMap['Form Responses 1'];
    responses.getRange('A2:D3').setValues([
      [new Date('2026-12-03T10:00:00Z'), 'Alice', '4165551234', 'Sign Up'],
      [new Date('2026-12-03T10:05:00Z'), 'Bob', '9055559876', 'Sign Up'],
    ]);

    const beforeStats = env.getStats();
    env.exports.handleFormSubmit({});
    const afterStats = env.getStats();

    const live = env.sheetsMap['Live Roster'];
    assert.equal(live.getRange('A10').getValue(), 1);
    assert.equal(live.getRange('B10').getValue(), 'Alice (***-1234)');
    assert.equal(live.getRange('E10').getValue(), 1);
    assert.equal(live.getRange('F10').getValue(), 'Bob (***-9876)');
    assert.equal(live.getRange('B6').getValue(), 'Full — Waitlist Active (1 waiting)');

    const announcement = live.getRange('E2').getValue();
    assert.match(announcement, /Alice \(\*\*\*-1234\)/);
    assert.match(announcement, /Bob \(\*\*\*-9876\)/);
    assert.doesNotMatch(announcement, /4165551234/);
    assert.doesNotMatch(announcement, /9055559876/);
    assert.equal(afterStats.lockCount - beforeStats.lockCount, 1);
    assert.equal(afterStats.flushCount - beforeStats.flushCount, 1);
  });

  it('handleSettingsEdit ignores edits on other tabs and syncs Form + Capacity changes on Settings tab', () => {
    const env = setupEnvironment();
    const settings = env.sheetsMap['Settings'];
    const live = env.sheetsMap['Live Roster'];
    const responses = env.sheetsMap['Form Responses 1'];

    responses.getRange('A2:D3').setValues([
      [new Date('2026-12-03T10:00:00Z'), 'Alice', '4165551234', 'Sign Up'],
      [new Date('2026-12-03T10:05:00Z'), 'Bob', '9055559876', 'Sign Up'],
    ]);

    // Edit on Live Roster should be completely ignored
    env.exports.handleSettingsEdit({ range: live.getRange('B2') });
    assert.equal(env.mockForm.title, '');

    // Edit Settings!B2 (Event Name) and B5 (Capacity = 2)
    settings.getRange('B2').setValue('Wednesday Futsal');
    settings.getRange('B3').setValue('2026-12-09 07:00 PM');
    settings.getRange('B4').setValue('Community Gym');
    settings.getRange('B5').setValue(2);

    env.exports.handleSettingsEdit({ range: settings.getRange('B5') });

    assert.equal(env.mockForm.title, 'Wednesday Futsal | 2026-12-09 07:00 PM');
    assert.match(env.mockForm.description, /Community Gym/);
    assert.match(env.mockForm.description, /Capacity: 2 spots/);
    assert.equal(live.getRange('B10').getValue(), 'Alice (***-1234)');
    assert.equal(live.getRange('B11').getValue(), 'Bob (***-9876)');
    assert.equal(live.getRange('E10').getValue(), '');

    // Reduce capacity back to 1 -> Bob is demoted back to Waitlist #1
    settings.getRange('B5').setValue(1);
    env.exports.handleSettingsEdit({ range: settings.getRange('B5') });
    assert.equal(live.getRange('B10').getValue(), 'Alice (***-1234)');
    assert.equal(live.getRange('B11').getValue(), '');
    assert.equal(live.getRange('F10').getValue(), 'Bob (***-9876)');
    assert.equal(live.getRange('B6').getValue(), 'Full — Waitlist Active (1 waiting)');
  });

  it('runWeeklyArchiveAndReset only executes on Sunday, archives full 10-digit phones, updates Round Start Timestamp, and clears Live Roster', () => {
    // Non-Sunday (Wednesday 2026-12-02)
    const wednesdayEnv = setupEnvironment({
      fixedDate: new Date('2026-12-02T17:30:00Z'), // Wednesday
    });
    wednesdayEnv.sheetsMap['Form Responses 1'].getRange('A2:D2').setValues([
      [new Date('2026-12-01T10:00:00Z'), 'Alice', '4165551234', 'Sign Up'],
    ]);
    wednesdayEnv.exports.handleFormSubmit({});
    wednesdayEnv.exports.runWeeklyArchiveAndReset();
    assert.equal(wednesdayEnv.sheetsMap['Attendance Archive'].getLastRow(), 1); // Only header

    // Sunday 2026-12-06 12:15 PM EST (17:15 UTC)
    const sundayDate = new Date('2026-12-06T12:15:00-05:00');
    const sundayEnv = setupEnvironment({ fixedDate: sundayDate });
    sundayEnv.sheetsMap['Settings'].getRange('B5').setValue(1);
    sundayEnv.sheetsMap['Form Responses 1'].getRange('A2:D3').setValues([
      [new Date('2026-12-05T10:00:00Z'), 'Alice', '012-345-6789', 'Sign Up'],
      [new Date('2026-12-05T10:05:00Z'), 'Bob', '905-555-9876', 'Sign Up'],
    ]);
    sundayEnv.exports.handleFormSubmit({});

    sundayEnv.exports.runWeeklyArchiveAndReset();

    const archive = sundayEnv.sheetsMap['Attendance Archive'];
    assert.equal(archive.getLastRow(), 2);
    assert.equal(archive.getRange('D2').getValue(), 'Alice');
    assert.equal(archive.getRange('E2').getValue(), '0123456789'); // Unmasked full 10-digit preserved
    assert.equal(archive._formats['2:5'], '@');

    const summary = sundayEnv.sheetsMap['Session Summary'];
    assert.equal(summary.getLastRow(), 2);
    assert.equal(summary.getRange('B2').getValue(), 'Sunday');
    assert.equal(summary.getRange('E2').getValue(), 1); // Confirmed Count
    assert.equal(summary.getRange('F2').getValue(), 1); // Waitlist Count
    assert.equal(summary.getRange('G2').getValue(), 1); // Max Capacity
    assert.equal(summary.getRange('H2').getValue(), '100%'); // Fill Rate

    const settings = sundayEnv.sheetsMap['Settings'];
    assert.equal(settings.getRange('B10').getValue(), sundayDate.getTime());
    assert.equal(
      sundayEnv.propsStore['ROUND_START_TIMESTAMP'],
      String(sundayDate.getTime())
    );
    // Date & Time auto-advances to next Sunday (2026-12-13 08:30 AM) and updates Form title
    assert.equal(settings.getRange('B3').getValue(), '2026-12-13 08:30 AM');
    assert.equal(sundayEnv.mockForm.title, 'Sunday Morning Soccer | 2026-12-13 08:30 AM');

    const live = sundayEnv.sheetsMap['Live Roster'];
    assert.equal(live.getRange('B10').getValue(), '');
    assert.equal(live.getRange('F10').getValue(), '');
    assert.equal(live.getRange('B6').getValue(), 'Round closed & archived. Ready for next event.');

    // Admin updates Settings for next week's event -> banner opens up again
    settings.getRange('B4').setValue('Oakville Field #3');
    sundayEnv.exports.handleSettingsEdit({ range: settings.getRange('B4') });
    assert.equal(live.getRange('B6').getValue(), 'Open — 1 spot remaining');
  });

  it('supports standalone Wednesday instance: skips on Sunday, archives & advances +7 days on Wednesday night', () => {
    const wedNight = new Date('2026-12-02T23:15:00-05:00');
    const env = setupEnvironment({ fixedDate: wedNight });
    const settings = env.sheetsMap['Settings'];
    settings.getRange('B2').setValue('Wednesday Evening Soccer');
    settings.getRange('B3').setValue('2026-12-02 07:30 PM');
    settings.getRange('B6').setValue('Wednesday');
    settings.getRange('B7').setValue('07:30 PM');
    settings.getRange('B8').setValue(23);

    env.sheetsMap['Form Responses 1'].getRange('A2:D2').setValues([
      [new Date('2026-12-01T15:00:00Z'), 'Sam', '4165558888', 'Sign Up'],
    ]);
    env.exports.handleFormSubmit({});
    env.exports.runWeeklyArchiveAndReset();

    assert.equal(env.sheetsMap['Attendance Archive'].getLastRow(), 2);
    assert.equal(settings.getRange('B3').getValue(), '2026-12-09 07:30 PM');
    assert.equal(env.mockForm.title, 'Wednesday Evening Soccer | 2026-12-09 07:30 PM');
    assert.equal(env.sheetsMap['Live Roster'].getRange('B10').getValue(), '');
  });

  it('setupTriggers installs weekly trigger matching configured Event Day and Cleanup Hour', () => {
    const env = setupEnvironment({
      existingTriggers: ['handleFormSubmit', 'onEdit', 'unrelatedTrigger'],
    });
    env.sheetsMap['Settings'].getRange('B6').setValue('Saturday');
    env.sheetsMap['Settings'].getRange('B8').setValue(22);

    env.exports.setupTriggers();

    assert.deepEqual(env.deletedTriggers, ['handleFormSubmit', 'onEdit']);
    assert.equal(env.triggerLog.length, 3);
    assert.deepEqual(
      env.triggerLog.map((t) => t.handler),
      ['handleFormSubmit', 'handleSettingsEdit', 'runWeeklyArchiveAndReset']
    );
    assert.equal(env.triggerLog[2].day, 'SATURDAY');
    assert.equal(env.triggerLog[2].hour, 22);
  });

  it('handleSettingsEdit auto-computes upcoming Date & Time and realigns trigger when Event Day changes', () => {
    // Fixed date: Monday 2026-11-30
    const env = setupEnvironment({
      fixedDate: new Date('2026-11-30T19:00:00-05:00'),
    });
    const settings = env.sheetsMap['Settings'];
    settings.getRange('B2').setValue('Saturday Morning Soccer');
    settings.getRange('B6').setValue('Saturday');
    settings.getRange('B7').setValue('09:00 AM');
    settings.getRange('B8').setValue(23);

    env.exports.handleSettingsEdit({ range: settings.getRange('B6') });

    assert.equal(settings.getRange('B3').getValue(), '2026-12-05 09:00 AM');
    assert.equal(env.mockForm.title, 'Saturday Morning Soccer | 2026-12-05 09:00 AM');
    assert.equal(env.triggerLog[0].day, 'SATURDAY');
    assert.equal(env.triggerLog[0].hour, 23);
  });
});
