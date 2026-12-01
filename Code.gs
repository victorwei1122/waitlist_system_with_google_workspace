/**
 * Automated Multi-Admin Event Signup & Waitlist System
 *
 * Standalone per-day Google Apps Script (V8) backend.
 * Deploy identical copies for each recurring weekly event (e.g., Wednesday,
 * Saturday, Sunday). Each instance manages its own Form, Sheet, end-of-day
 * archive/reset trigger, and automatically advances `Date & Time` to the next
 * occurrence of its configured `Event Day`.
 */

const CONFIG = {
  SHEETS: {
    SETTINGS: 'Settings',
    LIVE_ROSTER: 'Live Roster',
    FORM_RESPONSES: 'Form Responses 1',
    ARCHIVE: 'Attendance Archive',
    SUMMARY: 'Session Summary',
  },
  SETTINGS_CELLS: {
    EVENT_NAME: 'B2',
    DATE_TIME: 'B3',
    LOCATION: 'B4',
    MAX_CAPACITY: 'B5',
    EVENT_DAY: 'B6',
    EVENT_START_TIME: 'B7',
    CLEANUP_HOUR: 'B8',
    FORM_URL: 'B9',
    ROUND_START_TS: 'B10',
    ROUND_START_READABLE: 'C10',
    LAST_SYNCED: 'B11',
  },
  ROSTER_CELLS: {
    EVENT_NAME: 'B2',
    DATE_TIME: 'B3',
    LOCATION: 'B4',
    CAPACITY_SUMMARY: 'B5',
    ROUND_STATUS: 'B6',
    ANNOUNCEMENT: 'E2',
    DATA_START_ROW: 10,
  },
  PROPERTY_KEYS: {
    ROUND_START_TIMESTAMP: 'ROUND_START_TIMESTAMP',
    ROUND_CLOSED: 'ROUND_CLOSED',
  },
  STATUS_MESSAGES: {
    ROUND_CLOSED: 'Round closed & archived. Ready for next event.',
  },
  DEFAULTS: {
    EVENT_NAME: 'Sunday Morning Soccer',
    DATE_TIME: '2026-12-06 08:30 AM',
    LOCATION: 'Oakville Field #2',
    MAX_CAPACITY: 14,
    EVENT_DAY: 'Sunday',
    EVENT_START_TIME: '08:30 AM',
    CLEANUP_HOUR: 23,
  },
  WEEKDAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  LOCK_TIMEOUT_MS: 30000,
  MANAGED_TRIGGER_HANDLERS: [
    'handleFormSubmit',
    'handleSettingsEdit',
    'runWeeklyArchiveAndReset',
    'onFormSubmit',
    'onEdit',
  ],
};

// ============================================================================
// MENU & PUBLIC TRIGGER ENTRYPOINTS
// ============================================================================

/**
 * Simple trigger: creates the custom `Signup Admin` menu when the spreadsheet opens.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Signup Admin')
    .addItem('Force Sync Form Title & Roster', 'forceSyncFormAndRoster')
    .addItem('Archive & Reset Round Now', 'archiveAndResetRoundNow')
    .addItem('Install / Verify All Triggers', 'setupTriggers')
    .addSeparator()
    .addItem('Initialize / Repair Sheet Tabs', 'initializeWorkbookLayout')
    .addToUi();
}

/**
 * Installable `onFormSubmit` trigger handler.
 * Replays active round submissions in chronological FIFO order under a script lock.
 *
 * @param {GoogleAppsScript.Events.SheetsOnFormSubmit=} e
 */
function handleFormSubmit(e) {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureWorkbookTabs_(ss);
    setScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_CLOSED, 'false');
    refreshLiveRoster_(ss);
    updateLastSynced_(ss);
    SpreadsheetApp.flush();
  });
}

/**
 * Installable `onEdit` trigger handler.
 * Note: Named `handleSettingsEdit` (not `onEdit`) so Google Sheets does not
 * also execute it as an unauthorized simple trigger when calling FormApp.
 *
 * @param {GoogleAppsScript.Events.SheetsOnEdit} e
 */
function handleSettingsEdit(e) {
  if (!e || !e.range) return;

  const editedSheet = e.range.getSheet();
  if (editedSheet.getName() !== CONFIG.SHEETS.SETTINGS) {
    return;
  }

  // Only react when edits touch Settings cells B2:B10.
  const startRow = e.range.getRow();
  const endRow = e.range.getLastRow();
  const touchesControlPanel =
    e.range.getColumn() <= 2 &&
    e.range.getLastColumn() >= 2 &&
    startRow <= 10 &&
    endRow >= 2;

  if (!touchesControlPanel) {
    return;
  }

  const touchesSchedule = startRow <= 8 && endRow >= 6; // B6 (Event Day), B7 (Start Time), B8 (Cleanup Hour)
  const touchesDayOrTime = startRow <= 7 && endRow >= 6;
  const touchesEventMetadata = startRow <= 9; // B2..B9

  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureWorkbookTabs_(ss);
    setScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_CLOSED, 'false');

    // If Event Day (B6) or Event Start Time (B7) changed, auto-compute upcoming Date & Time (B3).
    if (touchesDayOrTime) {
      const preSettings = readSettings_(ss);
      const timeZone = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'UTC';
      const nextDateTime = computeUpcomingDateTime(
        new Date(),
        preSettings.eventDayIndex,
        preSettings.eventStartTime,
        timeZone,
        false
      );
      ss.getSheetByName(CONFIG.SHEETS.SETTINGS)
        .getRange(CONFIG.SETTINGS_CELLS.DATE_TIME)
        .setValue(nextDateTime);
    }

    const settings = readSettings_(ss);

    // If Event Day (B6) or Cleanup Hour (B8) changed, keep the weekly trigger aligned.
    if (touchesSchedule) {
      reinstallWeeklyTrigger_(settings.eventDayName, settings.cleanupHour);
    }

    if (touchesEventMetadata) {
      syncFormMetadata_(ss, settings);
    }

    refreshLiveRoster_(ss, readSettings_(ss));
    updateLastSynced_(ss);
    SpreadsheetApp.flush();
  });
}

/**
 * Scheduled weekly time-driven trigger handler (configured Event Day & Cleanup Hour).
 * Verifies the current weekday matches `Settings!B6` before archiving, resetting,
 * and advancing `Date & Time` to next week's occurrence.
 */
function runWeeklyArchiveAndReset() {
  withScriptLock_(function () {
    executeArchiveAndReset_({ requireTargetDay: true });
  });
}

/**
 * Menu action: forces an immediate sync of Form title/description and Live Roster.
 */
function forceSyncFormAndRoster() {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureWorkbookTabs_(ss);
    const settings = readSettings_(ss);
    const formSynced = syncFormMetadata_(ss, settings);
    const refreshedSettings = readSettings_(ss);
    refreshLiveRoster_(ss, refreshedSettings);
    updateLastSynced_(ss);
    SpreadsheetApp.flush();

    const msg = formSynced
      ? 'Form metadata and Live Roster synced successfully.'
      : 'Live Roster synced. No linked Google Form was found to update — link a Form or paste its URL in Settings!B9.';
    toastOrLog_(ss, msg, 'Signup Admin');
  });
}

/**
 * Menu action: prompts admin and manually archives Confirmed roster, resets round,
 * and advances `Date & Time` to the next upcoming occurrence of `Event Day`.
 */
function archiveAndResetRoundNow() {
  const ui = getUiSafely_();
  if (ui) {
    const response = ui.alert(
      'Archive & Reset Round',
      'This will copy all currently Confirmed players to "Attendance Archive", advance "Date & Time" to the next upcoming event date, set a new Round Start Timestamp, and clear "Live Roster". Continue?',
      ui.ButtonSet.YES_NO
    );
    if (response !== ui.Button.YES) {
      return;
    }
  }

  withScriptLock_(function () {
    const result = executeArchiveAndReset_({ requireTargetDay: false });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    toastOrLog_(
      ss,
      'Archived ' +
        result.archivedCount +
        ' confirmed player(s) and advanced next event to ' +
        result.nextDateTime +
        '.',
      'Signup Admin'
    );
  });
}

/**
 * One-click initializer: ensures sheet layout exists and installs/verifies
 * all required installable triggers (`onFormSubmit`, `onEdit`, and weekly cleanup
 * matching `Settings!B6` Event Day & `Settings!B8` Cleanup Hour).
 */
function setupTriggers() {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    initializeWorkbookLayoutInternal_(ss);

    const settings = readSettings_(ss);
    const triggers = ScriptApp.getProjectTriggers();
    for (let i = 0; i < triggers.length; i++) {
      const fnName = triggers[i].getHandlerFunction();
      if (CONFIG.MANAGED_TRIGGER_HANDLERS.indexOf(fnName) !== -1) {
        ScriptApp.deleteTrigger(triggers[i]);
      }
    }

    ScriptApp.newTrigger('handleFormSubmit')
      .forSpreadsheet(ss)
      .onFormSubmit()
      .create();

    ScriptApp.newTrigger('handleSettingsEdit')
      .forSpreadsheet(ss)
      .onEdit()
      .create();

    ScriptApp.newTrigger('runWeeklyArchiveAndReset')
      .timeBased()
      .onWeekDay(toScriptAppWeekDay_(settings.eventDayName))
      .atHour(settings.cleanupHour)
      .create();

    syncFormMetadata_(ss, settings);
    refreshLiveRoster_(ss, readSettings_(ss));
    updateLastSynced_(ss);
    SpreadsheetApp.flush();

    const summary =
      'Installed 3 triggers:\n' +
      '1. On Form Submit -> handleFormSubmit\n' +
      '2. On Edit (Settings) -> handleSettingsEdit\n' +
      '3. Weekly ' +
      settings.eventDayName +
      ' at ' +
      formatHourWindow_(settings.cleanupHour) +
      ' -> runWeeklyArchiveAndReset\n\n' +
      'Workbook tabs and Live Roster have also been verified.';
    alertOrLog_(summary, 'Triggers Installed');
  });
}

/**
 * Menu action: initializes or repairs `Settings`, `Live Roster`, and `Attendance Archive`
 * headers, formulas, and formatting without overwriting existing data.
 */
function initializeWorkbookLayout() {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    initializeWorkbookLayoutInternal_(ss);
    refreshLiveRoster_(ss);
    SpreadsheetApp.flush();
    toastOrLog_(ss, 'Workbook tabs, formulas, and formatting verified.', 'Signup Admin');
  });
}

// ============================================================================
// CORE WORKFLOWS
// ============================================================================

/**
 * Archives Confirmed participants to `Attendance Archive`, advances `Round Start Timestamp`,
 * updates `Settings!B3` (`Date & Time`) to the next occurrence of `Event Day`, syncs Form
 * title/description for the upcoming event, clears `Live Roster`, and sets the round-closed banner.
 *
 * @param {{ requireTargetDay: boolean }} options
 * @return {{ skipped: boolean, archivedCount: number, roundStartMs: number, nextDateTime: string }}
 */
function executeArchiveAndReset_(options) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureWorkbookTabs_(ss);

  const settings = readSettings_(ss);
  const now = new Date();
  if (options && options.requireTargetDay && now.getDay() !== settings.eventDayIndex) {
    Logger.log(
      'Skipping scheduled archive: current day (%s) does not match configured Event Day %s (%s).',
      now.getDay(),
      settings.eventDayName,
      settings.eventDayIndex
    );
    return { skipped: true, archivedCount: 0, roundStartMs: 0, nextDateTime: settings.dateTime };
  }

  const roster = computeActiveRoster_(ss, settings);
  const timeZone = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'UTC';
  const archivedAtStr = Utilities.formatDate(now, timeZone, 'yyyy-MM-dd HH:mm:ss');

  let archivedCount = 0;
  if (roster.confirmed.length > 0) {
    const archiveSheet = ss.getSheetByName(CONFIG.SHEETS.ARCHIVE);

    const archiveRows = roster.confirmed.map(function (entry) {
      return [
        settings.dateTime,
        settings.eventName,
        settings.location,
        entry.name,
        entry.phone,
        archivedAtStr,
      ];
    });

    const startRow = Math.max(archiveSheet.getLastRow() + 1, 2);
    const targetRange = archiveSheet.getRange(startRow, 1, archiveRows.length, 6);
    // Preserve leading zeros in Normalized Phone (column E).
    archiveSheet.getRange(startRow, 5, archiveRows.length, 1).setNumberFormat('@');
    targetRange.setValues(archiveRows);
    archivedCount = archiveRows.length;
  }

  // Append one session-level analytics row to `Session Summary` at the same time as refresh.
  const summarySheet = ss.getSheetByName(CONFIG.SHEETS.SUMMARY);
  if (summarySheet) {
    const fillRate =
      settings.maxCapacity > 0
        ? Math.round((roster.confirmed.length / settings.maxCapacity) * 100) + '%'
        : '0%';
    const summaryStartRow = Math.max(summarySheet.getLastRow() + 1, 2);
    summarySheet.getRange(summaryStartRow, 1, 1, 9).setValues([
      [
        settings.dateTime,
        settings.eventDayName,
        settings.eventName,
        settings.location,
        roster.confirmed.length,
        roster.waitlist.length,
        settings.maxCapacity,
        fillRate,
        archivedAtStr,
      ],
    ]);
  }

  const newRoundStartMs = Date.now();
  const nextDateTime = computeUpcomingDateTime(
    now,
    settings.eventDayIndex,
    settings.eventStartTime,
    timeZone,
    true
  );

  const settingsSheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  settingsSheet.getRange(CONFIG.SETTINGS_CELLS.ROUND_START_TS).setValue(newRoundStartMs);
  settingsSheet.getRange(CONFIG.SETTINGS_CELLS.DATE_TIME).setValue(nextDateTime);
  setScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_START_TIMESTAMP, String(newRoundStartMs));
  setScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_CLOSED, 'true');

  const updatedSettings = readSettings_(ss);
  syncFormMetadata_(ss, updatedSettings);
  renderLiveRoster_(ss, updatedSettings, { confirmed: [], waitlist: [] }, { roundClosed: true });
  updateLastSynced_(ss);
  SpreadsheetApp.flush();

  return {
    skipped: false,
    archivedCount: archivedCount,
    roundStartMs: newRoundStartMs,
    nextDateTime: nextDateTime,
  };
}

/**
 * Replaces only the weekly `runWeeklyArchiveAndReset` trigger when Event Day or Cleanup Hour changes.
 *
 * @param {string} eventDayName
 * @param {number} cleanupHour
 */
function reinstallWeeklyTrigger_(eventDayName, cleanupHour) {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'runWeeklyArchiveAndReset') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('runWeeklyArchiveAndReset')
    .timeBased()
    .onWeekDay(toScriptAppWeekDay_(eventDayName))
    .atHour(cleanupHour)
    .create();
}

/**
 * Updates the linked Google Form's title and description from `Settings`.
 * Populates `Settings!B9` with the Form's public responder URL if blank.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} settings
 * @return {boolean} true if Form was found and updated
 */
function syncFormMetadata_(ss, settings) {
  const form = openLinkedForm_(ss, settings.formUrl);
  if (!form) {
    return false;
  }

  const title = settings.dateTime
    ? settings.eventName + ' | ' + settings.dateTime
    : settings.eventName;

  form.setTitle(title);
  form.setDescription(buildFormDescription(settings));

  const publishedUrl = form.getPublishedUrl();
  if (publishedUrl && !settings.formUrl) {
    ss.getSheetByName(CONFIG.SHEETS.SETTINGS)
      .getRange(CONFIG.SETTINGS_CELLS.FORM_URL)
      .setValue(publishedUrl);
  }

  return true;
}

/**
 * Recomputes Confirmed & Waitlist tables from `Form Responses 1` and renders `Live Roster`.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object=} optSettings
 */
function refreshLiveRoster_(ss, optSettings) {
  const settings = optSettings || readSettings_(ss);
  const roster = computeActiveRoster_(ss, settings);
  const roundClosedFlag = getScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_CLOSED) === 'true';
  const isRoundClosed = roundClosedFlag && roster.confirmed.length === 0 && roster.waitlist.length === 0;

  renderLiveRoster_(ss, settings, roster, { roundClosed: isRoundClosed });
}

/**
 * Reads `Form Responses 1` and returns the computed Confirmed & Waitlist arrays.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} settings
 * @return {{ confirmed: Array<Object>, waitlist: Array<Object> }}
 */
function computeActiveRoster_(ss, settings) {
  const responseSheet = getFormResponsesSheet_(ss);
  if (!responseSheet) {
    return { confirmed: [], waitlist: [] };
  }

  const lastRow = responseSheet.getLastRow();
  const lastCol = responseSheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) {
    return { confirmed: [], waitlist: [] };
  }

  const values = responseSheet.getRange(1, 1, lastRow, lastCol).getValues();
  const colMap = resolveResponseColumns(values[0]);

  return buildRosterFromResponses(
    values,
    colMap,
    settings.roundStartMs,
    settings.maxCapacity
  );
}

/**
 * Writes Confirmed table, Waitlist table, Status banner, and Copy-Paste Chat Announcement
 * to `Live Roster`.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} settings
 * @param {{ confirmed: Array<Object>, waitlist: Array<Object> }} roster
 * @param {{ roundClosed?: boolean }=} options
 */
function renderLiveRoster_(ss, settings, roster, options) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LIVE_ROSTER);
  const startRow = CONFIG.ROSTER_CELLS.DATA_START_ROW;
  const timeZone = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'UTC';
  const roundClosed = Boolean(options && options.roundClosed);

  ensureRosterFormulas_(sheet);

  // Clear previous table contents in A10:C and E10:G without disturbing headers or formulas.
  const maxExistingRow = Math.max(sheet.getLastRow(), startRow);
  const clearRowCount = maxExistingRow - startRow + 1;
  if (clearRowCount > 0) {
    sheet.getRange(startRow, 1, clearRowCount, 3).clearContent();
    sheet.getRange(startRow, 5, clearRowCount, 3).clearContent();
  }

  if (roster.confirmed.length > 0) {
    const confirmedRows = roster.confirmed.map(function (entry) {
      return [
        entry.rank,
        formatMaskedName(entry.name, entry.phone),
        Utilities.formatDate(new Date(entry.timestampMs), timeZone, 'yyyy-MM-dd HH:mm:ss'),
      ];
    });
    sheet.getRange(startRow, 1, confirmedRows.length, 3).setValues(confirmedRows);
  }

  if (roster.waitlist.length > 0) {
    const waitlistRows = roster.waitlist.map(function (entry) {
      return [
        entry.position,
        formatMaskedName(entry.name, entry.phone),
        Utilities.formatDate(new Date(entry.timestampMs), timeZone, 'yyyy-MM-dd HH:mm:ss'),
      ];
    });
    sheet.getRange(startRow, 5, waitlistRows.length, 3).setValues(waitlistRows);
  }

  const statusText = computeStatusBanner(settings.maxCapacity, roster, roundClosed);
  sheet.getRange(CONFIG.ROSTER_CELLS.ROUND_STATUS).setValue(statusText);

  const announcement = buildChatAnnouncement(settings, roster, roundClosed);
  sheet.getRange(CONFIG.ROSTER_CELLS.ANNOUNCEMENT).setValue(announcement);
}

// ============================================================================
// PURE BUSINESS LOGIC (DETERMINISTIC & UNIT-TESTABLE)
// ============================================================================

/**
 * Resolves a weekday name (e.g., `Wednesday`, `Wed`, `Sunday`) to JS day index `0..6`.
 * Defaults to `0` (`Sunday`) if unrecognized.
 *
 * @param {*} rawDay
 * @return {{ index: number, name: string }}
 */
function parseWeekday(rawDay) {
  const clean = String(rawDay == null ? '' : rawDay).trim().toLowerCase();
  if (clean) {
    for (let i = 0; i < CONFIG.WEEKDAYS.length; i++) {
      const full = CONFIG.WEEKDAYS[i];
      if (full.toLowerCase() === clean || full.slice(0, 3).toLowerCase() === clean.slice(0, 3)) {
        return { index: i, name: full };
      }
    }
  }
  return { index: 0, name: CONFIG.DEFAULTS.EVENT_DAY };
}

/**
 * Computes the upcoming `YYYY-MM-DD <Start Time>` string for `targetDayIndex`.
 * When `advanceIfSameDay` is true (e.g., during end-of-day cleanup), a matching weekday
 * advances +7 days to next week's event; otherwise a matching weekday keeps today's date.
 *
 * @param {Date} fromDate
 * @param {number} targetDayIndex 0..6
 * @param {string} startTimeStr e.g. '07:30 PM'
 * @param {string} timeZone
 * @param {boolean} advanceIfSameDay
 * @return {string}
 */
function computeUpcomingDateTime(fromDate, targetDayIndex, startTimeStr, timeZone, advanceIfSameDay) {
  const currentDay = fromDate.getDay();
  let diffDays = (targetDayIndex - currentDay + 7) % 7;
  if (diffDays === 0 && advanceIfSameDay) {
    diffDays = 7;
  }

  const targetDate = new Date(fromDate.getTime() + diffDays * 86400000);
  const datePart = Utilities.formatDate(targetDate, timeZone || 'UTC', 'yyyy-MM-dd');
  const timePart = String(startTimeStr || '').trim();
  return timePart ? datePart + ' ' + timePart : datePart;
}

/**
 * Strips all non-digits and takes the trailing 10 digits as the canonical participant ID.
 * (Also supports 4-digit identifiers if a form collects last 4 digits only.)
 *
 * @param {*} rawPhone
 * @return {string}
 */
function normalizePhone(rawPhone) {
  const digits = String(rawPhone == null ? '' : rawPhone).replace(/\D/g, '');
  if (!digits) return '';
  return digits.slice(-10);
}

/**
 * Masks a normalized phone number as `***-XXXX` using its last 4 digits.
 *
 * @param {string} normalizedPhone
 * @return {string}
 */
function maskPhone(normalizedPhone) {
  const clean = String(normalizedPhone || '');
  const last4 = clean.slice(-4).padStart(4, '*');
  return '***-' + last4;
}

/**
 * Formats a participant's public display label as `Name (***-XXXX)`.
 *
 * @param {*} rawName
 * @param {string} normalizedPhone
 * @return {string}
 */
function formatMaskedName(rawName, normalizedPhone) {
  const cleanName = String(rawName == null ? '' : rawName).trim() || 'Participant';
  return cleanName + ' (' + maskPhone(normalizedPhone) + ')';
}

/**
 * Converts a Date, number, or date string into epoch milliseconds.
 * Returns NaN if invalid.
 *
 * @param {*} value
 * @return {number}
 */
function toEpochMs(value) {
  if (
    value instanceof Date ||
    (value && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Date]')
  ) {
    return value.getTime();
  }
  if (typeof value === 'number') {
    return isFinite(value) ? value : NaN;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return NaN;
    if (/^\d+$/.test(trimmed)) {
      return Number(trimmed);
    }
    return Date.parse(trimmed);
  }
  return NaN;
}

/**
 * Resolves column indices from the `Form Responses 1` header row.
 * Falls back to standard Form column positions [0, 1, 2, 3].
 *
 * @param {Array<*>} headerRow
 * @return {{ timestamp: number, name: number, phone: number, action: number }}
 */
function resolveResponseColumns(headerRow) {
  const map = { timestamp: 0, name: 1, phone: 2, action: 3 };
  if (!Array.isArray(headerRow)) return map;

  for (let i = 0; i < headerRow.length; i++) {
    const label = String(headerRow[i] || '').trim().toLowerCase();
    if (!label) continue;
    if (label.indexOf('timestamp') !== -1) map.timestamp = i;
    else if (label.indexOf('name') !== -1 || label.indexOf('nickname') !== -1) map.name = i;
    else if (label.indexOf('phone') !== -1 || label.indexOf('digit') !== -1) map.phone = i;
    else if (label.indexOf('action') !== -1) map.action = i;
  }
  return map;
}

/**
 * Replays form response rows from `roundStartMs` forward in chronological FIFO order.
 * - Duplicate active `Sign Up` updates display name while keeping original timestamp/rank.
 * - `Cancel` removes the active entry matching the normalized phone ID.
 * - First `maxCapacity` active entries become Confirmed (`1..N`); remaining become Waitlist (`1..M`).
 *
 * @param {Array<Array<*>>} values 2D sheet values including header row at index 0
 * @param {{ timestamp: number, name: number, phone: number, action: number }} colMap
 * @param {number} roundStartMs
 * @param {number} maxCapacity
 * @return {{ confirmed: Array<Object>, waitlist: Array<Object> }}
 */
function buildRosterFromResponses(values, colMap, roundStartMs, maxCapacity) {
  const cutoffMs = typeof roundStartMs === 'number' && isFinite(roundStartMs) ? roundStartMs : 0;
  const capacity = Math.max(0, Math.floor(Number(maxCapacity) || 0));

  const events = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (!row) continue;

    const timestampMs = toEpochMs(row[colMap.timestamp]);
    if (!isFinite(timestampMs) || timestampMs < cutoffMs) {
      continue;
    }

    const phone = normalizePhone(row[colMap.phone]);
    if (!phone) continue;

    const action = String(row[colMap.action] == null ? '' : row[colMap.action])
      .trim()
      .toLowerCase();
    if (action !== 'sign up' && action !== 'cancel') {
      continue;
    }

    const name = String(row[colMap.name] == null ? '' : row[colMap.name]).trim();
    events.push({
      timestampMs: timestampMs,
      rowIndex: r,
      phone: phone,
      name: name,
      action: action,
    });
  }

  events.sort(function (a, b) {
    if (a.timestampMs !== b.timestampMs) {
      return a.timestampMs - b.timestampMs;
    }
    return a.rowIndex - b.rowIndex;
  });

  const activeByPhone = new Map();
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev.action === 'sign up') {
      if (activeByPhone.has(ev.phone)) {
        const existing = activeByPhone.get(ev.phone);
        if (ev.name) {
          existing.name = ev.name;
        }
      } else {
        activeByPhone.set(ev.phone, {
          name: ev.name || 'Participant',
          phone: ev.phone,
          timestampMs: ev.timestampMs,
        });
      }
    } else if (ev.action === 'cancel') {
      activeByPhone.delete(ev.phone);
    }
  }

  const activeList = Array.from(activeByPhone.values()).sort(function (a, b) {
    return a.timestampMs - b.timestampMs;
  });

  const confirmed = [];
  const waitlist = [];
  for (let i = 0; i < activeList.length; i++) {
    const item = activeList[i];
    if (i < capacity) {
      confirmed.push({
        rank: i + 1,
        name: item.name,
        phone: item.phone,
        timestampMs: item.timestampMs,
      });
    } else {
      waitlist.push({
        position: i - capacity + 1,
        name: item.name,
        phone: item.phone,
        timestampMs: item.timestampMs,
      });
    }
  }

  return { confirmed: confirmed, waitlist: waitlist };
}

/**
 * Builds the Google Form description shown to participants.
 *
 * @param {Object} settings
 * @return {string}
 */
function buildFormDescription(settings) {
  return [
    'Event Date: ' + (settings.dateTime || 'TBD'),
    'Location: ' + (settings.location || 'TBD'),
    'Capacity: ' + settings.maxCapacity + ' spots (additional signups automatically join the Waitlist)',
    '',
    'How it works:',
    '- Select "Sign Up" to claim a spot (first-come, first-served).',
    '- To cancel, submit this form again with "Cancel" using the SAME phone number.',
    '- Your phone number acts as your secure unique ID; only your name and last 4 digits (e.g., Alex (***-1234)) appear on the public roster.',
  ].join('\n');
}

/**
 * Computes the status banner text for `Live Roster!B6`.
 *
 * @param {number} maxCapacity
 * @param {{ confirmed: Array<Object>, waitlist: Array<Object> }} roster
 * @param {boolean} roundClosed
 * @return {string}
 */
function computeStatusBanner(maxCapacity, roster, roundClosed) {
  if (roundClosed && roster.confirmed.length === 0 && roster.waitlist.length === 0) {
    return CONFIG.STATUS_MESSAGES.ROUND_CLOSED;
  }
  const remaining = Math.max(0, maxCapacity - roster.confirmed.length);
  if (roster.waitlist.length > 0) {
    return 'Full — Waitlist Active (' + roster.waitlist.length + ' waiting)';
  }
  if (remaining === 0 && maxCapacity > 0) {
    return 'Full — 0 spots remaining';
  }
  return 'Open — ' + remaining + ' spot' + (remaining === 1 ? '' : 's') + ' remaining';
}

/**
 * Generates the WhatsApp / WeChat ready copy-paste announcement block (`Live Roster!E2`).
 * Never exposes full phone numbers — uses `Name (***-XXXX)` only.
 *
 * @param {Object} settings
 * @param {{ confirmed: Array<Object>, waitlist: Array<Object> }} roster
 * @param {boolean} roundClosed
 * @return {string}
 */
function buildChatAnnouncement(settings, roster, roundClosed) {
  const lines = [
    '📣 ' + (settings.eventName || 'Event'),
    '📅 ' + (settings.dateTime || 'TBD'),
    '📍 ' + (settings.location || 'TBD'),
    '👥 Spots: ' + roster.confirmed.length + ' / ' + settings.maxCapacity,
    '',
  ];

  if (roundClosed && roster.confirmed.length === 0 && roster.waitlist.length === 0) {
    lines.push(CONFIG.STATUS_MESSAGES.ROUND_CLOSED);
  } else {
    lines.push('Confirmed (' + roster.confirmed.length + '):');
    if (roster.confirmed.length === 0) {
      lines.push('(No signups yet)');
    } else {
      for (let i = 0; i < roster.confirmed.length; i++) {
        const p = roster.confirmed[i];
        lines.push(p.rank + '. ' + formatMaskedName(p.name, p.phone));
      }
    }

    lines.push('');
    if (roster.waitlist.length > 0) {
      lines.push('Waitlist (' + roster.waitlist.length + '):');
      for (let j = 0; j < roster.waitlist.length; j++) {
        const w = roster.waitlist[j];
        lines.push(w.position + '. ' + formatMaskedName(w.name, w.phone));
      }
    } else {
      lines.push('Waitlist: None');
    }
  }

  lines.push('');
  lines.push('Sign Up / Cancel:');
  lines.push(settings.formUrl || '(Paste Form URL in Settings!B9)');

  return lines.join('\n');
}

// ============================================================================
// SPREADSHEET, FORM & LOCK HELPERS
// ============================================================================

/**
 * Acquires the script lock for `CONFIG.LOCK_TIMEOUT_MS` before executing `fn`.
 *
 * @param {Function} fn
 * @return {*}
 */
function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(CONFIG.LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/**
 * Reads settings from the `Settings` tab, falling back to ScriptProperties and defaults.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @return {Object}
 */
function readSettings_(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  const eventName =
    String(sheet.getRange(CONFIG.SETTINGS_CELLS.EVENT_NAME).getDisplayValue() || '').trim() ||
    CONFIG.DEFAULTS.EVENT_NAME;
  const dateTime =
    String(sheet.getRange(CONFIG.SETTINGS_CELLS.DATE_TIME).getDisplayValue() || '').trim() ||
    CONFIG.DEFAULTS.DATE_TIME;
  const location =
    String(sheet.getRange(CONFIG.SETTINGS_CELLS.LOCATION).getDisplayValue() || '').trim() ||
    CONFIG.DEFAULTS.LOCATION;

  const rawCap = Number(sheet.getRange(CONFIG.SETTINGS_CELLS.MAX_CAPACITY).getValue());
  const maxCapacity =
    isFinite(rawCap) && rawCap >= 0 ? Math.floor(rawCap) : CONFIG.DEFAULTS.MAX_CAPACITY;

  const weekdayInfo = parseWeekday(
    sheet.getRange(CONFIG.SETTINGS_CELLS.EVENT_DAY).getDisplayValue()
  );
  const eventStartTime =
    String(sheet.getRange(CONFIG.SETTINGS_CELLS.EVENT_START_TIME).getDisplayValue() || '').trim() ||
    CONFIG.DEFAULTS.EVENT_START_TIME;

  const rawHour = Number(sheet.getRange(CONFIG.SETTINGS_CELLS.CLEANUP_HOUR).getValue());
  const cleanupHour =
    isFinite(rawHour) && rawHour >= 0 && rawHour <= 23
      ? Math.floor(rawHour)
      : CONFIG.DEFAULTS.CLEANUP_HOUR;

  let formUrl = String(sheet.getRange(CONFIG.SETTINGS_CELLS.FORM_URL).getDisplayValue() || '').trim();
  if (!formUrl) {
    const linkedFormUrl = ss.getFormUrl();
    if (linkedFormUrl) {
      try {
        formUrl = FormApp.openByUrl(linkedFormUrl).getPublishedUrl();
      } catch (_) {
        formUrl = linkedFormUrl;
      }
    }
  }

  const sheetRoundTs = toEpochMs(sheet.getRange(CONFIG.SETTINGS_CELLS.ROUND_START_TS).getValue());
  const propRoundTs = toEpochMs(getScriptProperty_(CONFIG.PROPERTY_KEYS.ROUND_START_TIMESTAMP));
  const roundStartMs = isFinite(sheetRoundTs)
    ? sheetRoundTs
    : isFinite(propRoundTs)
    ? propRoundTs
    : 0;

  return {
    eventName: eventName,
    dateTime: dateTime,
    location: location,
    maxCapacity: maxCapacity,
    eventDayName: weekdayInfo.name,
    eventDayIndex: weekdayInfo.index,
    eventStartTime: eventStartTime,
    cleanupHour: cleanupHour,
    formUrl: formUrl,
    roundStartMs: roundStartMs,
  };
}

function toScriptAppWeekDay_(dayName) {
  const map = {
    Sunday: ScriptApp.WeekDay.SUNDAY,
    Monday: ScriptApp.WeekDay.MONDAY,
    Tuesday: ScriptApp.WeekDay.TUESDAY,
    Wednesday: ScriptApp.WeekDay.WEDNESDAY,
    Thursday: ScriptApp.WeekDay.THURSDAY,
    Friday: ScriptApp.WeekDay.FRIDAY,
    Saturday: ScriptApp.WeekDay.SATURDAY,
  };
  return map[dayName] || ScriptApp.WeekDay.SUNDAY;
}

function formatHourWindow_(hour) {
  const h = Math.max(0, Math.min(23, Math.floor(Number(hour) || 0)));
  const fmt = function (hr) {
    const suffix = hr >= 12 ? 'PM' : 'AM';
    const h12 = hr % 12 === 0 ? 12 : hr % 12;
    return h12 + ':00 ' + suffix;
  };
  return fmt(h) + ' – ' + fmt((h + 1) % 24);
}

/**
 * Opens the linked Google Form using `ss.getFormUrl()`, or falls back to `Settings!B9`.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {string} fallbackUrl
 * @return {GoogleAppsScript.Forms.Form|null}
 */
function openLinkedForm_(ss, fallbackUrl) {
  const linkedUrl = ss.getFormUrl();
  if (linkedUrl) {
    try {
      return FormApp.openByUrl(linkedUrl);
    } catch (err) {
      Logger.log('Failed to open Form via ss.getFormUrl(): %s', err);
    }
  }

  if (fallbackUrl) {
    try {
      return FormApp.openByUrl(fallbackUrl);
    } catch (err) {
      Logger.log('Failed to open Form via Settings!B9 URL: %s', err);
    }
  }

  return null;
}

/**
 * Locates the form responses sheet (`Form Responses 1` or linked response destination).
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @return {GoogleAppsScript.Spreadsheet.Sheet|null}
 */
function getFormResponsesSheet_(ss) {
  const exact = ss.getSheetByName(CONFIG.SHEETS.FORM_RESPONSES);
  if (exact) return exact;

  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getFormUrl()) {
      return sheets[i];
    }
  }
  for (let j = 0; j < sheets.length; j++) {
    if (/^form responses/i.test(sheets[j].getName())) {
      return sheets[j];
    }
  }
  return null;
}

/**
 * Updates `Settings!B11` with the last sync timestamp.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 */
function updateLastSynced_(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  if (!sheet) return;
  const timeZone = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'UTC';
  sheet
    .getRange(CONFIG.SETTINGS_CELLS.LAST_SYNCED)
    .setValue(Utilities.formatDate(new Date(), timeZone, 'yyyy-MM-dd HH:mm:ss'));
}

function getScriptProperty_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function setScriptProperty_(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, value);
}

function getUiSafely_() {
  try {
    return SpreadsheetApp.getUi();
  } catch (_) {
    return null;
  }
}

function toastOrLog_(ss, message, title) {
  try {
    ss.toast(message, title || 'Signup Admin', 5);
  } catch (_) {
    Logger.log('[%s] %s', title || 'Signup Admin', message);
  }
}

function alertOrLog_(message, title) {
  const ui = getUiSafely_();
  if (ui) {
    ui.alert(title || 'Signup Admin', message, ui.ButtonSet.OK);
  } else {
    Logger.log('[%s] %s', title || 'Signup Admin', message);
  }
}

// ============================================================================
// WORKBOOK INITIALIZATION & LAYOUT PROTECTION
// ============================================================================

/**
 * Ensures required tabs exist before reading/writing.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 */
function ensureWorkbookTabs_(ss) {
  if (
    !ss.getSheetByName(CONFIG.SHEETS.SETTINGS) ||
    !ss.getSheetByName(CONFIG.SHEETS.LIVE_ROSTER) ||
    !ss.getSheetByName(CONFIG.SHEETS.ARCHIVE) ||
    !ss.getSheetByName(CONFIG.SHEETS.SUMMARY)
  ) {
    initializeWorkbookLayoutInternal_(ss);
  }
}

/**
 * Non-destructively creates and formats `Settings`, `Live Roster`, `Attendance Archive`,
 * and `Session Summary`.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 */
function initializeWorkbookLayoutInternal_(ss) {
  setupSettingsSheet_(ss);
  setupLiveRosterSheet_(ss);
  setupArchiveSheet_(ss);
  setupSummarySheet_(ss);
}

function setupSettingsSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEETS.SETTINGS, 0);
  }

  if (sheet.getRange('A1').getValue() === '') {
    sheet
      .getRange('A1:C1')
      .merge()
      .setValue('EVENT CONTROL PANEL (Co-Admins: Edit Highlighted Cells B2:B8 Only)');
    sheet
      .getRange('A1:C1')
      .setBackground('#1a73e8')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setFontSize(11);

    const labels = [
      ['Event Name', CONFIG.DEFAULTS.EVENT_NAME, 'Shown on Form title & chat announcement'],
      [
        'Date & Time',
        CONFIG.DEFAULTS.DATE_TIME,
        'Auto-advances after cleanup (or edit manually for special dates)',
      ],
      ['Location', CONFIG.DEFAULTS.LOCATION, 'Shown on Form description & Live Roster'],
      ['Max Capacity', CONFIG.DEFAULTS.MAX_CAPACITY, 'Positive integer; extra signups go to Waitlist'],
      ['Event Day', CONFIG.DEFAULTS.EVENT_DAY, 'Target weekday (Wednesday / Saturday / Sunday)'],
      ['Event Start Time', CONFIG.DEFAULTS.EVENT_START_TIME, 'Used when auto-advancing Date & Time'],
      ['Cleanup Hour (0-23)', CONFIG.DEFAULTS.CLEANUP_HOUR, 'End-of-day archive & reset hour (23 = 11 PM-midnight)'],
      ['Form URL', '', 'Auto-filled after linking Form (used in chat copy-paste)'],
      [
        'Round Start Timestamp',
        0,
        '=IF(B10=0,"All responses (Initial round)",IF(ISNUMBER(B10),TEXT(B10/86400000+DATE(1970,1,1),"yyyy-mm-dd hh:mm:ss")&" UTC",""))',
      ],
      ['Last Synced', '', 'Auto-updated by Apps Script'],
    ];

    sheet.getRange('A2:C11').setValues(labels);
    sheet.getRange('A2:A11').setFontWeight('bold').setBackground('#f1f3f4');
    sheet.getRange('B2:B8').setBackground('#fff8e1').setFontWeight('bold');
    sheet.getRange('B3').setNumberFormat('@');
    sheet.getRange('B5').setNumberFormat('0');
    sheet.getRange('B7').setNumberFormat('@');
    sheet.getRange('B8').setNumberFormat('0');
    sheet.getRange('B9:B11').setBackground('#f8f9fa');
    sheet.getRange('C2:C11').setFontColor('#5f6368').setFontStyle('italic');

    const capRule = SpreadsheetApp.newDataValidation()
      .requireNumberGreaterThanOrEqualTo(1)
      .setAllowInvalid(false)
      .setHelpText('Enter a whole number of 1 or more.')
      .build();
    sheet.getRange('B5').setDataValidation(capRule);

    const dayRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(CONFIG.WEEKDAYS, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange('B6').setDataValidation(dayRule);

    const hourRule = SpreadsheetApp.newDataValidation()
      .requireNumberBetween(0, 23)
      .setAllowInvalid(false)
      .setHelpText('Enter an hour from 0 (midnight) to 23 (11 PM).')
      .build();
    sheet.getRange('B8').setDataValidation(hourRule);

    sheet.setColumnWidth(1, 200);
    sheet.setColumnWidth(2, 280);
    sheet.setColumnWidth(3, 380);
  }
}

function setupLiveRosterSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.LIVE_ROSTER);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEETS.LIVE_ROSTER, 1);
  }

  if (sheet.getRange('A1').getValue() === '') {
    sheet.getRange('A1:C1').merge().setValue('LIVE EVENT ROSTER');
    sheet
      .getRange('A1:C1')
      .setBackground('#188038')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setFontSize(11);

    sheet.getRange('A2:A6').setValues([
      ['Event Name'],
      ['Date & Time'],
      ['Location'],
      ['Spots Filled / Capacity'],
      ['Round Status'],
    ]);
    sheet.getRange('A2:A6').setFontWeight('bold').setBackground('#f1f3f4');

    ensureRosterFormulas_(sheet);
    sheet.getRange('B2:B6').setFontWeight('bold');

    sheet
      .getRange('E1:G1')
      .merge()
      .setValue('WHATSAPP / WECHAT COPY-PASTE BLOCK (Tap Cell E2 to Copy)');
    sheet
      .getRange('E1:G1')
      .setBackground('#1a73e8')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setFontSize(11);

    sheet.getRange('E2:G6').merge();
    sheet
      .getRange('E2:G6')
      .setVerticalAlignment('top')
      .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
      .setBackground('#f8f9fa')
      .setFontFamily('Roboto Mono');

    sheet.getRange('A8:C8').merge().setValue('CONFIRMED ROSTER');
    sheet
      .getRange('A8:C8')
      .setBackground('#e6f4ea')
      .setFontColor('#137333')
      .setFontWeight('bold');

    sheet.getRange('A9:C9').setValues([['Rank', 'Participant (Masked)', 'Submitted At']]);
    sheet.getRange('A9:C9').setFontWeight('bold').setBackground('#f1f3f4');

    sheet.getRange('E8:G8').merge().setValue('WAITLIST');
    sheet
      .getRange('E8:G8')
      .setBackground('#fef7e0')
      .setFontColor('#b06000')
      .setFontWeight('bold');

    sheet.getRange('E9:G9').setValues([['Waitlist #', 'Participant (Masked)', 'Submitted At']]);
    sheet.getRange('E9:G9').setFontWeight('bold').setBackground('#f1f3f4');

    sheet.setColumnWidth(1, 140);
    sheet.setColumnWidth(2, 230);
    sheet.setColumnWidth(3, 170);
    sheet.setColumnWidth(4, 28);
    sheet.setColumnWidth(5, 110);
    sheet.setColumnWidth(6, 230);
    sheet.setColumnWidth(7, 170);
    sheet.setFrozenRows(9);
  }
}

function ensureRosterFormulas_(sheet) {
  if (!sheet) return;
  const formulas = [
    ['=Settings!B2'],
    ['=IF(Settings!B3="","",IF(ISNUMBER(Settings!B3),TEXT(Settings!B3,"yyyy-mm-dd hh:mm AM/PM"),Settings!B3))'],
    ['=Settings!B4'],
    ['=COUNTA(B10:B)&" / "&Settings!B5'],
  ];
  const currentFormulas = sheet.getRange('B2:B5').getFormulas();
  let needsRestore = false;
  for (let i = 0; i < formulas.length; i++) {
    if (currentFormulas[i][0] !== formulas[i][0]) {
      needsRestore = true;
      break;
    }
  }
  if (needsRestore) {
    sheet.getRange('B2:B5').setFormulas(formulas);
  }
}

function setupArchiveSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.ARCHIVE);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEETS.ARCHIVE);
  }

  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Event Date',
      'Event Name',
      'Location',
      'Player Name',
      'Normalized Phone (10-digit)',
      'Archived At',
    ];
    sheet.getRange('A1:F1').setValues([headers]);
    sheet
      .getRange('A1:F1')
      .setBackground('#3c4043')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sheet.getRange('E:E').setNumberFormat('@');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidth(2, 200);
    sheet.setColumnWidth(3, 180);
    sheet.setColumnWidth(4, 180);
    sheet.setColumnWidth(5, 190);
    sheet.setColumnWidth(6, 170);
  }
}

function setupSummarySheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.SUMMARY);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEETS.SUMMARY);
  }

  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Event Date',
      'Event Day',
      'Event Name',
      'Location',
      'Confirmed Count',
      'Waitlist Count',
      'Max Capacity',
      'Fill Rate',
      'Archived At',
    ];
    sheet.getRange('A1:I1').setValues([headers]);
    sheet
      .getRange('A1:I1')
      .setBackground('#1a73e8')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidth(2, 110);
    sheet.setColumnWidth(3, 200);
    sheet.setColumnWidth(4, 180);
    sheet.setColumnWidth(5, 130);
    sheet.setColumnWidth(6, 120);
    sheet.setColumnWidth(7, 120);
    sheet.setColumnWidth(8, 100);
    sheet.setColumnWidth(9, 170);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CONFIG,
    parseWeekday,
    computeUpcomingDateTime,
    normalizePhone,
    maskPhone,
    formatMaskedName,
    toEpochMs,
    resolveResponseColumns,
    buildRosterFromResponses,
    buildFormDescription,
    computeStatusBanner,
    buildChatAnnouncement,
    onOpen,
    handleFormSubmit,
    handleSettingsEdit,
    runWeeklyArchiveAndReset,
    forceSyncFormAndRoster,
    archiveAndResetRoundNow,
    setupTriggers,
    initializeWorkbookLayout,
  };
}
