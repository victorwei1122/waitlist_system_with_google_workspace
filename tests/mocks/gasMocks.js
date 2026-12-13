/**
 * Deterministic local Google Apps Script service mocks for L1–L3 tests.
 *
 * LIMITATIONS (T1 / Execution Plan V1.2 §8):
 *   - LockService mock only models single-threaded boolean lock availability;
 *     it is NOT proof of real Google Apps Script ScriptLock concurrency.
 *   - Range.protect() is a no-op stub; real Google Sheets Range Protection
 *     must be verified in the isolated QA/DEV environment (T4).
 *   - SpreadsheetApp / CacheService / PropertiesService are in-memory only.
 */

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
    if (this.sheet._throwOnWrite) throw new Error('Simulated sheet write failure');
    this.sheet._ensure(this.row, this.col);
    this.sheet.grid[this.row - 1][this.col - 1] = val;
    return this;
  }

  setValues(vals) {
    if (this.sheet._throwOnWrite) throw new Error('Simulated sheet write failure');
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

  clearContent() {
    this.sheet._ensure(this.row + this.numRows - 1, this.col + this.numCols - 1);
    for (let r = 0; r < this.numRows; r++) {
      for (let c = 0; c < this.numCols; c++) {
        this.sheet.grid[this.row - 1 + r][this.col - 1 + c] = '';
      }
    }
    return this;
  }

  protect() {
    const sheet = this.sheet;
    const rec = {
      row: this.row,
      col: this.col,
      numRows: this.numRows,
      numCols: this.numCols,
      description: '',
      editors: [],
      domainEdit: false,
      setDescription(d) { this.description = d; return this; },
      getDescription() { return this.description; },
      addEditor(e) { this.editors.push(e); return this; },
      getEditors() { return this.editors.slice(); },
      removeEditors(list) {
        this.editors = this.editors.filter((x) => !list.includes(x));
        return this;
      },
      addEditors(list) { this.editors.push(...list); return this; },
      canDomainEdit() { return this.domainEdit; },
      setDomainEdit(v) { this.domainEdit = Boolean(v); return this; },
      remove() {
        const idx = sheet._protections.indexOf(rec);
        if (idx !== -1) sheet._protections.splice(idx, 1);
      },
    };
    sheet._protections.push(rec);
    return rec;
  }
}

class MockSheet {
  constructor(name, rows = []) {
    this.name = name;
    this.grid = rows.map((r) => r.slice());
    this._throwOnWrite = false;
    this._protections = [];
  }

  _ensure(r, c) {
    while (this.grid.length < r) this.grid.push([]);
    for (let i = 0; i < r; i++) {
      while (this.grid[i].length < c) this.grid[i].push('');
    }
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
      const c1 = colNum(m[1]);
      const r1 = m[2] ? +m[2] : 1;
      const c2 = m[3] ? colNum(m[3]) : c1;
      const r2 = m[4] ? +m[4] : r1;
      return new MockRange(this, r1, c1, r2 - r1 + 1, c2 - c1 + 1);
    }
    return new MockRange(this, r, c, nr, nc);
  }

  setFrozenRows() { return this; }
  setColumnWidth() { return this; }
  getProtections() { return this._protections.slice(); }
}

class MockSpreadsheet {
  constructor(id) {
    this.id = id;
    this.sheets = [];
  }

  getId() { return this.id; }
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

function createGasGlobals({
  mainSs,
  profileSs,
  profileSheetId,
  initialProps = {},
  initialLockAvailable = true,
} = {}) {
  let lockAvailable = initialLockAvailable;
  const propsStore = { ...initialProps };
  const cacheStore = {};
  let uuidCounter = 0;
  let flushCount = 0;
  const callEvents = [];

  global.SpreadsheetApp = {
    getActiveSpreadsheet: () => mainSs,
    openById: (id) => {
      if (id === profileSheetId) return profileSs;
      throw new Error(`Unknown sheet id: ${id}`);
    },
    getUi: () => { throw new Error('headless'); },
    ProtectionType: { RANGE: 'RANGE' },
    flush: () => {
      flushCount++;
      callEvents.push('flush');
    },
  };

  global.LockService = {
    getScriptLock: () => ({
      tryLock: () => {
        callEvents.push(lockAvailable ? 'tryLock:ok' : 'tryLock:fail');
        return lockAvailable;
      },
      releaseLock: () => {
        callEvents.push('releaseLock');
      },
    }),
  };

  global.HtmlService = {
    createTemplateFromFile: (templateName) => {
      const tpl = {
        _templateName: templateName,
        evaluate() {
          const out = {
            _templateName: templateName,
            _templateVars: { ...tpl },
            _title: '',
            _metaTags: [],
            setTitle(title) {
              this._title = title;
              return this;
            },
            addMetaTag(name, content) {
              this._metaTags.push({ name, content });
              return this;
            },
            getTitle() {
              return this._title;
            },
          };
          return out;
        },
      };
      return tpl;
    },
  };

  global.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k) => (Object.prototype.hasOwnProperty.call(propsStore, k) ? propsStore[k] : null),
      getProperties: () => ({ ...propsStore }),
      setProperties: (updates) => Object.assign(propsStore, updates),
    }),
  };

  global.CacheService = {
    getScriptCache: () => ({
      get: (k) => (Object.prototype.hasOwnProperty.call(cacheStore, k) ? cacheStore[k] : null),
      put: (k, v) => { cacheStore[k] = String(v); },
      remove: (k) => { delete cacheStore[k]; },
    }),
  };

  global.ScriptApp = {
    getProjectTriggers: () => [],
    deleteTrigger: () => {},
    newTrigger: () => ({
      forSpreadsheet: () => ({
        onFormSubmit: () => ({
          create: () => {},
        }),
      }),
    }),
  };

  global.Session = {
    getEffectiveUser: () => 'qa-admin@example.com',
  };

  global.Utilities = {
    getUuid: () => `00000000-0000-4000-8000-${String(++uuidCounter).padStart(12, '0')}`,
  };

  return {
    setLockAvailable: (v) => { lockAvailable = Boolean(v); },
    getFlushCount: () => flushCount,
    getCallEvents: () => callEvents.slice(),
    clearCallEvents: () => { callEvents.length = 0; },
    propsStore,
    cacheStore,
  };
}

function clearGasGlobals() {
  delete global.SpreadsheetApp;
  delete global.LockService;
  delete global.PropertiesService;
  delete global.CacheService;
  delete global.ScriptApp;
  delete global.Session;
  delete global.Utilities;
  delete global.HtmlService;
}

module.exports = {
  MockRange,
  MockSheet,
  MockSpreadsheet,
  createGasGlobals,
  clearGasGlobals,
};
