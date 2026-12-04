/**
 * Profile_Master Helper Script (install in `Player Database Master` Google Sheet)
 * Implements TDD V1.6.7 §6.1–§6.6 & §13.2:
 *   - Maintains clean `Profiles` tab with permanent UUID `Player_ID`
 *   - Upserts by normalized Email (`trim().toLowerCase()`)
 *   - Reuses existing `Player_ID` on profile updates (no duplicate rows)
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
  ensureProfilesSheet_(ss);
  syncAllFormResponsesToProfiles();

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onProfileFormSubmit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onProfileFormSubmit').forSpreadsheet(ss).onFormSubmit().create();
  SpreadsheetApp.getUi().alert('Profiles tab initialized and Form Submit sync trigger installed.');
}

function onProfileFormSubmit() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    syncAllFormResponsesToProfiles();
  } finally {
    lock.releaseLock();
  }
}

function syncAllFormResponsesToProfiles() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const profilesSheet = ensureProfilesSheet_(ss);
  const respSheet = ss.getSheetByName('Form Responses 1');
  if (!respSheet || respSheet.getLastRow() < 2) return;

  const existingByEmail = {};
  const pLast = profilesSheet.getLastRow();
  if (pLast >= 2) {
    const pVals = profilesSheet.getRange(2, 1, pLast - 1, PROFILE_HEADERS.length).getValues();
    pVals.forEach(function (row, idx) {
      const em = String(row[1] || '').trim().toLowerCase();
      if (em) existingByEmail[em] = { rowNum: idx + 2, playerId: String(row[0] || ''), audit: row[5] };
    });
  }

  const rVals = respSheet.getRange(1, 1, respSheet.getLastRow(), respSheet.getLastColumn()).getValues();
  const headers = rVals[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
  const findCol = function (pred) {
    for (let i = 0; i < headers.length; i++) if (pred(headers[i])) return i;
    return -1;
  };
  const cTs = findCol(function (h) { return h.indexOf('timestamp') !== -1; });
  const cEmail = findCol(function (h) { return h.indexOf('email') !== -1; });
  const cName = findCol(function (h) { return h.indexOf('preferred') !== -1 || h.indexOf('whatsapp') !== -1; });
  const cAge = findCol(function (h) { return h.indexOf('age') !== -1; });
  const cSkill = findCol(function (h) { return h.indexOf('skill') !== -1; });
  const cPos = findCol(function (h) { return h.indexOf('position') !== -1; });
  if (cEmail === -1) return;

  for (let r = 1; r < rVals.length; r++) {
    const row = rVals[r];
    const em = String(row[cEmail] || '').trim().toLowerCase();
    if (!em) continue;

    const name = cName !== -1 ? String(row[cName] || '').trim() : '';
    const age = cAge !== -1 ? normalizeAgeEnum_(row[cAge]) : '';
    const skillSelf = cSkill !== -1 ? Number(row[cSkill]) || '' : '';
    const pos = cPos !== -1 ? normalizePosEnum_(row[cPos]) : '';
    const ts = cTs !== -1 && row[cTs] ? row[cTs] : new Date();

    const cur = existingByEmail[em];
    if (cur) {
      // Reuse permanent Player_ID and preserve Skill_Level_Audit (§6.2, §6.6).
      profilesSheet
        .getRange(cur.rowNum, 1, 1, PROFILE_HEADERS.length)
        .setValues([[cur.playerId || Utilities.getUuid(), em, name, age, skillSelf, cur.audit, pos, ts]]);
    } else {
      const newId = Utilities.getUuid();
      const targetRow = Math.max(profilesSheet.getLastRow() + 1, 2);
      profilesSheet
        .getRange(targetRow, 1, 1, PROFILE_HEADERS.length)
        .setValues([[newId, em, name, age, skillSelf, '', pos, ts]]);
      existingByEmail[em] = { rowNum: targetRow, playerId: newId, audit: '' };
    }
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
