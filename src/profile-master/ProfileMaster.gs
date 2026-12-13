/**
 * Profile_Master Helper Script (install in `Player Database Master` Google Sheet)
 * Implements TDD V1.6.7 §6.1–§6.6 & §13.2 with single-batch Sheet I/O:
 *   - Maintains clean `Profiles` tab with permanent UUID `Player_ID`
 *   - Upserts in memory by normalized Email (`trim().toLowerCase()`) and writes in 1 batch RPC
 *   - Reuses existing `Player_ID` on profile updates (never creates duplicate rows)
 *   - Preserves admin-maintained `Skill_Level_Audit` when player re-submits form
 */

const PROFILE_HEADERS = [
  'Player_ID',
  'Email',
  'Preferred_Name',
  'Age_Group',
  'Skill_Level_Self',
  'Skill_Level_Audit',
  'Preferred_Position',
  'Timestamp',
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Profile Admin')
    .addItem('Setup Profiles Tab & Form Sync Trigger', 'setupProfileMaster')
    .addItem('Sync All Form Responses to Profiles Now', 'syncAllFormResponsesToProfiles')
    .addToUi();
}

function setupProfileMaster() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    ensureProfilesSheet_(ss);
    syncAllFormResponsesToProfilesInternal_(ss);

    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === 'onProfileFormSubmit') ScriptApp.deleteTrigger(t);
    });
    ScriptApp.newTrigger('onProfileFormSubmit').forSpreadsheet(ss).onFormSubmit().create();
    if (typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  try {
    SpreadsheetApp.getUi().alert('Profiles tab initialized and Form Submit sync trigger installed.');
  } catch (_) {}
}

function onProfileFormSubmit() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    syncAllFormResponsesToProfilesInternal_(SpreadsheetApp.getActiveSpreadsheet());
    if (typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function syncAllFormResponsesToProfiles() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    syncAllFormResponsesToProfilesInternal_(SpreadsheetApp.getActiveSpreadsheet());
    if (typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

/** Computes the deduplicated `Profiles` table in memory and writes in 1 batch `setValues`. */
function syncAllFormResponsesToProfilesInternal_(ss) {
  const profilesSheet = ensureProfilesSheet_(ss);
  const respSheets = getFormResponseSheets_(ss);
  if (!respSheets.length) return;

  const order = [];
  const byEmail = {};
  const initialByEmail = {};
  const sourceByEmail = {};
  const auditEvents = [];

  const pLast = profilesSheet.getLastRow();
  if (pLast >= 2) {
    const pVals = profilesSheet.getRange(2, 1, pLast - 1, PROFILE_HEADERS.length).getValues();
    pVals.forEach(function (row) {
      const em = String(row[1] || '').trim().toLowerCase();
      if (!em) return;
      if (!byEmail[em]) order.push(em);
      const snapshot = [
        String(row[0] || '') || Utilities.getUuid(),
        em,
        String(row[2] || '').trim(),
        row[3],
        row[4],
        row[5], // Admin-maintained Skill_Level_Audit preserved!
        row[6],
        row[7],
      ];
      byEmail[em] = snapshot.slice();
      initialByEmail[em] = snapshot.slice();
    });
  }

  respSheets.forEach(function (respSheet) {
    if (!respSheet || respSheet.getLastRow() < 2) return;
    const rVals = respSheet.getRange(1, 1, respSheet.getLastRow(), respSheet.getLastColumn()).getValues();
    const headers = rVals[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
    const findCol = function (pred) {
      for (let i = 0; i < headers.length; i++) if (pred(headers[i])) return i;
      return -1;
    };
    const cTs = findCol(function (h) { return h.indexOf('timestamp') !== -1; });
    const cEmail = findCol(function (h) { return h.indexOf('email') !== -1; });
    const cName = findCol(function (h) {
      return (h.indexOf('name') !== -1 || h.indexOf('whatsapp') !== -1) && h.indexOf('position') === -1;
    });
    const cAge = findCol(function (h) { return h.indexOf('age') !== -1; });
    const cSkill = findCol(function (h) { return h.indexOf('skill') !== -1; });
    const cPos = findCol(function (h) { return h.indexOf('position') !== -1; });
    if (cEmail === -1) return;

    const sheetName = respSheet.getName ? respSheet.getName() : 'Form Responses';
    for (let r = 1; r < rVals.length; r++) {
      const row = rVals[r];
      const em = String(row[cEmail] || '').trim().toLowerCase();
      if (!em) continue;

      const name = cName !== -1 ? String(row[cName] || '').trim() : '';
      const age = cAge !== -1 ? normalizeAgeEnum_(row[cAge]) : '';
      const skillSelf = cSkill !== -1 ? Number(row[cSkill]) || '' : '';
      const pos = cPos !== -1 ? normalizePosEnum_(row[cPos]) : '';
      const ts = cTs !== -1 && row[cTs] ? row[cTs] : new Date();

      sourceByEmail[em] = sheetName;
      if (byEmail[em]) {
        const cur = byEmail[em];
        byEmail[em] = [cur[0] || Utilities.getUuid(), em, name || cur[2], age || cur[3], skillSelf || cur[4], cur[5], pos || cur[6], ts];
      } else {
        const newId = Utilities.getUuid();
        order.push(em);
        byEmail[em] = [newId, em, name, age, skillSelf, '', pos, ts];
      }
    }
  });

  // Diff initial persisted Profiles state against final merged state once per email (avoids phantom historical audit rows)
  order.forEach(function (em) {
    const finalRow = byEmail[em];
    const initRow = initialByEmail[em];
    const srcName = sourceByEmail[em] || 'Form Responses';
    if (!initRow) {
      auditEvents.push([new Date(), 'PROFILE_CREATED', finalRow[0], em, finalRow[2], 'Created from ' + srcName]);
    } else if (
      String(initRow[2]) !== String(finalRow[2]) ||
      String(initRow[3]) !== String(finalRow[3]) ||
      String(initRow[4]) !== String(finalRow[4]) ||
      String(initRow[6]) !== String(finalRow[6])
    ) {
      auditEvents.push([new Date(), 'PROFILE_UPDATED', finalRow[0], em, finalRow[2], 'Updated from ' + srcName]);
    }
  });

  const outRows = order.map(function (em) { return byEmail[em]; });
  if (pLast > outRows.length + 1) {
    profilesSheet.getRange(outRows.length + 2, 1, pLast - outRows.length - 1, PROFILE_HEADERS.length).clearContent();
  }
  if (outRows.length > 0) {
    profilesSheet.getRange(2, 1, outRows.length, PROFILE_HEADERS.length).setValues(outRows);
  }
  if (auditEvents.length > 0) {
    appendProfileAuditEvents_(ss, auditEvents);
  }
}

function getFormResponseSheets_(ss) {
  if (typeof ss.getSheets === 'function') {
    const matched = ss.getSheets().filter(function (sh) {
      return /^Form Responses/i.test(String(sh.getName ? sh.getName() : ''));
    });
    if (matched.length) {
      matched.sort(function (a, b) {
        const na = String(a.getName ? a.getName() : '');
        const nb = String(b.getName ? b.getName() : '');
        return na < nb ? -1 : na > nb ? 1 : 0;
      });
      return matched;
    }
  }
  const fallback = ss.getSheetByName('Form Responses 1');
  return fallback ? [fallback] : [];
}

function appendProfileAuditEvents_(ss, events) {
  const headers = ['Timestamp', 'Event_Type', 'Player_ID', 'Email', 'Preferred_Name', 'Details'];
  try {
    let sheet = ss.getSheetByName('Profile_Audit_Log');
    if (!sheet && typeof ss.insertSheet === 'function') {
      sheet = ss.insertSheet('Profile_Audit_Log');
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
    if (!sheet) {
      throw new Error('Profile_Audit_Log sheet unavailable.');
    }
    const startRow = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(startRow, 1, events.length, headers.length).setValues(events);
    return { ok: true, count: events.length };
  } catch (e) {
    const msg = (e && e.message) ? String(e.message) : String(e);
    try { console.error('[Profile_Audit_Log] WRITE_FAILED:', msg); } catch (_) {}
    throw new Error('PROFILE_AUDIT_WRITE_FAILED: ' + msg);
  }
}

function ensureProfilesSheet_(ss) {
  let sheet = ss.getSheetByName('Profiles');
  if (!sheet) sheet = ss.insertSheet('Profiles', 0);
  if (sheet.getRange('A1').getValue() === '') {
    sheet.getRange(1, 1, 1, PROFILE_HEADERS.length).setValues([PROFILE_HEADERS]);
    sheet.getRange(1, 1, 1, PROFILE_HEADERS.length).setBackground('#1f2937').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function normalizeAgeEnum_(raw) {
  const s = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (/UNDER30|UNDER_30/.test(s)) return 'UNDER_30';
  if (/30[-–—_]39/.test(s)) return '30_39';
  if (/40\+|40_PLUS/.test(s)) return '40_PLUS';
  return String(raw || '').trim();
}

function normalizePosEnum_(raw) {
  const map = {
    FORWARDSTRIKER: 'FORWARD_STRIKER', MIDFIELD: 'MIDFIELD',
    DEFENSE: 'DEFENSE', GOALKEEPER: 'GOALKEEPER', ANYFLEXIBLE: 'ANY_FLEXIBLE',
  };
  return String(raw || '')
    .split(',')
    .map(function (t) {
      const k = t.trim().toUpperCase().replace(/[^A-Z]/g, '');
      return map[k] || t.trim();
    })
    .filter(Boolean)
    .join(', ');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PROFILE_HEADERS,
    setupProfileMaster,
    onProfileFormSubmit,
    syncAllFormResponsesToProfiles,
    syncAllFormResponsesToProfilesInternal_,
    ensureProfilesSheet_,
    normalizeAgeEnum_,
    normalizePosEnum_,
  };
}
