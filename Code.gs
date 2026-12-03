/**
 * MGSA Pickup Soccer — Lightweight Mobile Registration & Balanced Team Web App
 *
 * Hybrid Architecture (combining Team TDD + MGSA Multi-Factor Enhancements):
 * 1. Decoupled Profile Master (`Profile_Master` Sheet): read-only lookup by `@gmail.com`
 *    (supports Full Name, Preferred/WhatsApp Name, Phone Last-4, Age Group 40+,
 *    Skill Level 1-5, and Preferred Positions).
 * 2. Metadata-Driven Weekly Cycle Engine (`Schedule_Rules` Sheet): independent
 *    `Clear_Rule`, `Open_Rule`, `Close_Rule`, and `Event_Rule` per session (`WED_PM`,
 *    `SAT_AM`, `SUN_AM`) with idempotent `Active_Cycle_Key` state transitions
 *    (`PENDING` -> `OPEN` -> `CLOSED`).
 * 3. Threshold-Linked Multi-Factor Team Optimizer: triggers automatically when
 *    confirmed players >= `Min_Team_Players` (default 10), dynamically choosing
 *    2 vs 4 teams (10-13 per side) and balancing Skill Level, Goalkeepers/Positions,
 *    and 40+ players via Snake Draft + Pairwise Swap Refinement; automatically
 *    cancels/clears teams when cancellations drop headcount below `Min_Team_Players`.
 * 4. Optional Capacity & FIFO Waitlist (`Max_Capacity` = 50, `Enforce_Waitlist` = TRUE
 *    by default, or FALSE for display-only reference cap).
 */

const APP_CONFIG = {
  TIME_ZONE: 'America/Toronto',
  LOCK_TIMEOUT_MS: 10000,
  SHEETS: {
    APP_CONFIG: 'App_Config',
    SCHEDULE_RULES: 'Schedule_Rules',
    REGISTRATIONS: 'Registrations',
    TEAM_RESULTS: 'Team_Results',
    SESSION_SUMMARY: 'Session_Summary',
  },
  DEFAULTS: {
    PROFILE_SHEET_ID: '1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c',
    PROFILE_FORM_URL:
      'https://docs.google.com/forms/d/e/1FAIpQLScAD3nlMl58SUWT0-6UtJkWbkRrPbtfseP0pNwXbZ_IpkPBkA/viewform',
    MIN_TEAM_PLAYERS: 10,
    MAX_CAPACITY: 50,
    TEAM_COUNT_MODE: 'AUTO',
    SKILL_FALLBACK: 3,
  },
  DEFAULT_SESSIONS: [
    {
      sessionCode: 'WED_PM',
      sessionTitle: 'Wednesday Evening Pickup',
      enabled: true,
      location: 'TBD',
      clearRule: 'Wed 19:30',
      openRule: 'Wed 19:30',
      closeRule: 'Wed 16:30',
      eventRule: 'Wed 17:30',
      minTeamPlayers: 10,
      maxCapacity: 50,
      enforceWaitlist: true,
      teamCountMode: 'AUTO',
    },
    {
      sessionCode: 'SAT_AM',
      sessionTitle: 'Saturday Morning Pickup',
      enabled: true,
      location: 'TBD',
      clearRule: 'Sat 09:30',
      openRule: 'Sat 09:30',
      closeRule: 'Sat 06:30',
      eventRule: 'Sat 07:30',
      minTeamPlayers: 10,
      maxCapacity: 50,
      enforceWaitlist: true,
      teamCountMode: 'AUTO',
    },
    {
      sessionCode: 'SUN_AM',
      sessionTitle: 'Sunday Morning Pickup',
      enabled: true,
      location: 'TBD',
      clearRule: 'Sun 09:30',
      openRule: 'Sun 09:30',
      closeRule: 'Sun 06:30',
      eventRule: 'Sun 07:30',
      minTeamPlayers: 10,
      maxCapacity: 50,
      enforceWaitlist: true,
      teamCountMode: 'AUTO',
    },
  ],
  WEEKDAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  SHORT_DAYS: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  MANAGED_TRIGGERS: [
    'runPeriodicCycleSync',
    'handleFormSubmit',
    'handleSettingsEdit',
    'runWeeklyArchiveAndReset',
  ],
};

// ============================================================================
// WEB APP ENTRYPOINT & CLIENT-CALLABLE JSON APIs
// ============================================================================

/**
 * Serves the 3-section mobile-first Web App (`Index.html`).
 * Supports `?session=SAT_AM&email=player@gmail.com` query parameters.
 *
 * @param {GoogleAppsScript.Events.DoGet} e
 * @return {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const requestedSession = String(params.session || '').trim().toUpperCase();
  const initialEmail = normalizeEmail(params.email || '');

  const initialPayload = getPageData(requestedSession, initialEmail);

  const template = HtmlService.createTemplateFromFile('Index');
  template.initialPayloadJson = JSON.stringify(initialPayload).replace(/</g, '\\u003c');
  return template
    .evaluate()
    .setTitle('MGSA Pickup Soccer — Sign Up & Live Teams')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Spreadsheet custom menu for Co-Admins.
 */
function onOpen() {
  const ui = getUiSafely_();
  if (!ui) return;
  ui.createMenu('Signup Admin')
    .addItem('Initialize / Verify All Tabs & Triggers', 'setupSystem')
    .addItem('Run Cycle Sync & Refresh Teams Now', 'runPeriodicCycleSync')
    .addToUi();
}

/**
 * One-click admin setup: initializes `App_Config`, `Schedule_Rules`, `Registrations`,
 * `Team_Results`, and `Session_Summary` tabs and installs the 10-minute cycle trigger.
 */
function setupSystem() {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureAppSheets_(ss);
    syncAllCyclesInternal_(ss, new Date());

    const triggers = ScriptApp.getProjectTriggers();
    for (let i = 0; i < triggers.length; i++) {
      if (APP_CONFIG.MANAGED_TRIGGERS.indexOf(triggers[i].getHandlerFunction()) !== -1) {
        ScriptApp.deleteTrigger(triggers[i]);
      }
    }

    ScriptApp.newTrigger('runPeriodicCycleSync')
      .timeBased()
      .everyMinutes(10)
      .create();

    SpreadsheetApp.flush();
    alertOrLog_(
      'MGSA Web App backend initialized:\n' +
        '1. Verified App_Config, Schedule_Rules, Registrations, Team_Results, and Session_Summary.\n' +
        '2. Installed 10-minute automatic cycle state & cleanup trigger (runPeriodicCycleSync).\n\n' +
        'Next: Click Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).',
      'System Initialized'
    );
  });
}

/**
 * Time-driven trigger (runs every 10 minutes): evaluates `Schedule_Rules`,
 * performs idempotent `Clear_Rule` cycle rollovers, archives previous session summaries,
 * and updates `Active_Cycle_Key` and `Current_State`.
 */
function runPeriodicCycleSync() {
  withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureAppSheets_(ss);
    syncAllCyclesInternal_(ss, new Date());
    SpreadsheetApp.flush();
  });
}

/**
 * API 1: Returns full page payload for Section 1, Section 2, Section 3, and session tabs.
 *
 * @param {string=} sessionCode
 * @param {string=} email
 * @param {Date=} optNow
 * @return {Object}
 */
function getPageData(sessionCode, email, optNow) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureAppSheets_(ss);
  const now = optNow instanceof Date ? optNow : new Date();
  const timeZone = getAppTimeZone_(ss);
  const appCfg = readAppConfig_(ss);

  const sessions = readScheduleRules_(ss);
  const evaluatedSessions = sessions
    .filter(function (s) {
      return s.enabled;
    })
    .map(function (s) {
      return {
        rule: s,
        window: computeCycleWindow(s, now.getTime(), timeZone),
      };
    });

  if (evaluatedSessions.length === 0) {
    return {
      ok: false,
      error: 'No enabled sessions configured in Schedule_Rules.',
      allSessions: [],
    };
  }

  const chosen = selectTargetSession_(evaluatedSessions, sessionCode, now.getTime());
  // Ensure idempotent rollover if Clear_Rule just passed before trigger fired.
  if (chosen.rule.activeCycleKey !== chosen.window.cycleKey || chosen.rule.currentState !== chosen.window.state) {
    withScriptLock_(function () {
      syncAllCyclesInternal_(ss, now);
      SpreadsheetApp.flush();
    });
  }

  return buildPagePayload_(ss, appCfg, evaluatedSessions, chosen.rule.sessionCode, email, now, timeZone);
}

/**
 * API 2: Validates email format and checks `Profile_Master` in real time without redirecting.
 *
 * @param {string} sessionCode
 * @param {string} rawEmail
 * @param {Date=} optNow
 * @return {Object}
 */
function checkProfile(sessionCode, rawEmail, optNow) {
  const email = normalizeEmail(rawEmail);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureAppSheets_(ss);
  const appCfg = readAppConfig_(ss);

  if (!isValidEmail(email)) {
    return {
      ok: false,
      validEmail: false,
      profileExists: false,
      email: email,
      error: 'Please enter a valid email address (e.g. alex@example.com).',
      profileFormUrl: appCfg.profileFormUrl,
    };
  }

  const profiles = loadProfilesMap_(appCfg.profileSheetId);
  const profile = profiles[email] || null;
  if (!profile) {
    return {
      ok: true,
      validEmail: true,
      profileExists: false,
      email: email,
      profileFormUrl: appCfg.profileFormUrl,
    };
  }

  const now = optNow instanceof Date ? optNow : new Date();
  const timeZone = getAppTimeZone_(ss);
  const sessions = readScheduleRules_(ss).filter(function (s) {
    return s.enabled;
  });
  const evaluated = sessions.map(function (s) {
    return { rule: s, window: computeCycleWindow(s, now.getTime(), timeZone) };
  });
  const chosen = selectTargetSession_(evaluated, sessionCode, now.getTime());
  const regStatus = chosen
    ? getUserRegistrationStatus_(ss, chosen.window.cycleKey, chosen.rule.sessionCode, email)
    : { status: 'NONE', assignedTeam: '', waitlistPos: 0 };

  return {
    ok: true,
    validEmail: true,
    profileExists: true,
    email: email,
    name: profile.displayName,
    ageGroup: profile.ageGroup,
    positions: profile.positions,
    regStatus: regStatus.status,
    assignedTeam: regStatus.assignedTeam,
    waitlistPos: regStatus.waitlistPos,
    profileFormUrl: appCfg.profileFormUrl,
  };
}

/**
 * API 3: Submits a registration under lock, enforces `OPEN` window and `Profile_Master`
 * existence, updates `Registrations`, and runs threshold-linked team balancing.
 *
 * @param {string} sessionCode
 * @param {string} rawEmail
 * @param {Date=} optNow
 * @return {Object}
 */
function submitRegistration(sessionCode, rawEmail, optNow) {
  return mutateRegistration_(sessionCode, rawEmail, 'SUBMIT', optNow);
}

/**
 * API 4: Cancels a registration under lock, enforces `OPEN` window, updates `Registrations`,
 * promotes waitlist if applicable, and re-runs or cancels team split if `< Min_Team_Players`.
 *
 * @param {string} sessionCode
 * @param {string} rawEmail
 * @param {Date=} optNow
 * @return {Object}
 */
function cancelRegistration(sessionCode, rawEmail, optNow) {
  return mutateRegistration_(sessionCode, rawEmail, 'CANCEL', optNow);
}

// ============================================================================
// CORE REGISTRATION & CYCLE STATE ENGINE
// ============================================================================

function mutateRegistration_(sessionCode, rawEmail, action, optNow) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return {
      ok: false,
      code: 'INVALID_EMAIL',
      error: 'Please enter a valid email address.',
    };
  }

  return withScriptLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureAppSheets_(ss);
    const now = optNow instanceof Date ? optNow : new Date();
    const timeZone = getAppTimeZone_(ss);
    const appCfg = readAppConfig_(ss);

    syncAllCyclesInternal_(ss, now);

    const sessions = readScheduleRules_(ss).filter(function (s) {
      return s.enabled;
    });
    const evaluated = sessions.map(function (s) {
      return { rule: s, window: computeCycleWindow(s, now.getTime(), timeZone) };
    });
    const chosen = selectTargetSession_(evaluated, sessionCode, now.getTime());
    if (!chosen) {
      return { ok: false, code: 'NO_SESSION', error: 'Requested session was not found.' };
    }

    if (chosen.window.state !== 'OPEN') {
      const msg =
        chosen.window.state === 'PENDING'
          ? 'Sign-up is not open yet. Opens at ' + chosen.window.openDisplay + '.'
          : 'Sign-up has closed for this session (' + chosen.window.closeDisplay + ').';
      return {
        ok: false,
        code: 'WINDOW_' + chosen.window.state,
        error: msg,
        payload: buildPagePayload_(
          ss,
          appCfg,
          evaluated,
          chosen.rule.sessionCode,
          email,
          now,
          timeZone
        ),
      };
    }

    const profiles = loadProfilesMap_(appCfg.profileSheetId);
    const profile = profiles[email] || null;
    if (!profile) {
      return {
        ok: false,
        code: 'PROFILE_MISSING',
        error: 'Profile not found. Please complete the one-time Player Profile form first.',
        profileFormUrl: appCfg.profileFormUrl,
      };
    }

    const nowStr = formatZonedEpoch(now.getTime(), timeZone, 'yyyy-MM-dd HH:mm:ss');
    upsertRegistrationRow_(ss, chosen.window.cycleKey, chosen.rule, email, profile, action, now.getTime(), nowStr);
    recomputeSessionRosterAndTeams_(ss, chosen.window.cycleKey, chosen.rule, profiles, nowStr);
    SpreadsheetApp.flush();

    return {
      ok: true,
      action: action,
      payload: buildPagePayload_(
        ss,
        appCfg,
        evaluated,
        chosen.rule.sessionCode,
        email,
        now,
        timeZone
      ),
    };
  });
}

/**
 * Evaluates all rows in `Schedule_Rules`. When a session's computed `cycleKey`
 * differs from `Active_Cycle_Key`, archives the previous cycle to `Session_Summary`,
 * clears old `Team_Results` rows for that session, and writes the new `Active_Cycle_Key`
 * and `Current_State` (idempotent).
 */
function syncAllCyclesInternal_(ss, nowDate) {
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCHEDULE_RULES);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const timeZone = getAppTimeZone_(ss);
  const nowMs = nowDate.getTime();
  const nowStr = formatZonedEpoch(nowMs, timeZone, 'yyyy-MM-dd HH:mm:ss');
  const rules = readScheduleRules_(ss);

  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (!rule.enabled) {
      if (rule.currentState !== 'DISABLED') {
        sheet.getRange(rule.sheetRow, 14).setValue('DISABLED');
      }
      continue;
    }

    const win = computeCycleWindow(rule, nowMs, timeZone);
    const cycleChanged = rule.activeCycleKey !== win.cycleKey;

    if (cycleChanged) {
      if (rule.activeCycleKey) {
        archiveFinishedCycleSummary_(ss, rule.activeCycleKey, rule, nowStr);
      }
      clearTeamResultsForSession_(ss, rule.sessionCode, win.cycleKey);
      sheet.getRange(rule.sheetRow, 13, 1, 2).setValues([[win.cycleKey, win.state]]);
    } else if (rule.currentState !== win.state) {
      sheet.getRange(rule.sheetRow, 14).setValue(win.state);
    }
  }
}

function archiveFinishedCycleSummary_(ss, oldCycleKey, rule, archivedAtStr) {
  const regSheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  const lastRow = regSheet.getLastRow();
  if (lastRow < 2) return;

  const rows = regSheet.getRange(2, 1, lastRow - 1, 12).getValues();
  let activeCount = 0;
  let waitlistCount = 0;
  const teamsSet = {};

  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === oldCycleKey && String(rows[i][1]) === rule.sessionCode) {
      const st = String(rows[i][8] || '');
      if (st === 'ACTIVE') activeCount++;
      else if (st === 'WAITLIST') waitlistCount++;
      if (rows[i][9]) teamsSet[String(rows[i][9])] = true;
    }
  }

  if (activeCount === 0 && waitlistCount === 0) return;

  const summarySheet = ss.getSheetByName(APP_CONFIG.SHEETS.SESSION_SUMMARY);
  const eventDatePart = oldCycleKey.split('_')[0] || oldCycleKey;
  const startRow = Math.max(summarySheet.getLastRow() + 1, 2);
  summarySheet.getRange(startRow, 1, 1, 10).setValues([
    [
      oldCycleKey,
      eventDatePart,
      rule.sessionCode,
      rule.sessionTitle,
      rule.location,
      activeCount,
      waitlistCount,
      rule.maxCapacity,
      Object.keys(teamsSet).length,
      archivedAtStr,
    ],
  ]);
}

function clearTeamResultsForSession_(ss, sessionCode, keepCycleKey) {
  const teamSheet = ss.getSheetByName(APP_CONFIG.SHEETS.TEAM_RESULTS);
  const lastRow = teamSheet.getLastRow();
  if (lastRow < 2) return;

  const values = teamSheet.getRange(2, 1, lastRow - 1, 10).getValues();
  const kept = values.filter(function (row) {
    const rCycle = String(row[0] || '');
    const rSession = String(row[1] || '');
    if (!rCycle && !rSession) return false;
    if (rSession !== sessionCode) return true;
    return keepCycleKey ? rCycle === keepCycleKey : false;
  });

  teamSheet.getRange(2, 1, lastRow - 1, 10).clearContent();
  if (kept.length > 0) {
    teamSheet.getRange(2, 1, kept.length, 10).setValues(kept);
  }
}

function upsertRegistrationRow_(ss, cycleKey, rule, email, profile, action, nowMs, nowStr) {
  const regSheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  const lastRow = regSheet.getLastRow();
  let foundRowIndex = -1;
  let existingRow = null;

  if (lastRow >= 2) {
    const values = regSheet.getRange(2, 1, lastRow - 1, 12).getValues();
    for (let i = 0; i < values.length; i++) {
      if (
        String(values[i][0]) === cycleKey &&
        String(values[i][1]) === rule.sessionCode &&
        normalizeEmail(values[i][2]) === email
      ) {
        foundRowIndex = i + 2;
        existingRow = values[i];
        break;
      }
    }
  }

  if (action === 'CANCEL') {
    if (foundRowIndex !== -1) {
      regSheet.getRange(foundRowIndex, 9, 1, 2).setValues([['CANCELLED', '']]);
      regSheet.getRange(foundRowIndex, 12).setValue(nowStr);
    }
    return;
  }

  // SUBMIT
  if (foundRowIndex === -1) {
    const newRow = [
      cycleKey,
      rule.sessionCode,
      email,
      profile.phoneLast4 || '',
      profile.displayName,
      profile.skillLevel,
      profile.ageGroup,
      profile.positions,
      'ACTIVE',
      '',
      nowMs,
      nowStr,
    ];
    const targetRow = Math.max(lastRow + 1, 2);
    regSheet.getRange(targetRow, 4).setNumberFormat('@');
    regSheet.getRange(targetRow, 1, 1, 12).setValues([newRow]);
  } else {
    const prevStatus = String(existingRow[8] || '');
    const wasActiveOrWaitlist = prevStatus === 'ACTIVE' || prevStatus === 'WAITLIST';
    // Idempotent if already ACTIVE/WAITLIST: keep original First_Submitted_At;
    // if returning from CANCELLED, assign fresh First_Submitted_At (back of FIFO queue).
    const submittedMs = wasActiveOrWaitlist ? Number(existingRow[10]) || nowMs : nowMs;
    const updatedRow = [
      cycleKey,
      rule.sessionCode,
      email,
      profile.phoneLast4 || '',
      profile.displayName,
      profile.skillLevel,
      profile.ageGroup,
      profile.positions,
      wasActiveOrWaitlist ? prevStatus : 'ACTIVE',
      wasActiveOrWaitlist ? String(existingRow[9] || '') : '',
      submittedMs,
      nowStr,
    ];
    regSheet.getRange(foundRowIndex, 4).setNumberFormat('@');
    regSheet.getRange(foundRowIndex, 1, 1, 12).setValues([updatedRow]);
  }
}

/**
 * Recomputes FIFO Confirmed vs Waitlist (if `enforceWaitlist`), triggers balanced
 * team splitting when `confirmed.length >= minTeamPlayers` or cancels teams when
 * `< minTeamPlayers`, and persists snapshots to `Registrations` and `Team_Results`.
 */
function recomputeSessionRosterAndTeams_(ss, cycleKey, rule, profilesMap, nowStr) {
  const regSheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  const lastRow = regSheet.getLastRow();
  const allValues = lastRow >= 2 ? regSheet.getRange(2, 1, lastRow - 1, 12).getValues() : [];

  const sessionIndices = [];
  for (let i = 0; i < allValues.length; i++) {
    if (String(allValues[i][0]) === cycleKey && String(allValues[i][1]) === rule.sessionCode) {
      const email = normalizeEmail(allValues[i][2]);
      const freshProf = (profilesMap && profilesMap[email]) || null;
      if (freshProf) {
        allValues[i][3] = freshProf.phoneLast4 || allValues[i][3] || '';
        allValues[i][4] = freshProf.displayName;
        allValues[i][5] = freshProf.skillLevel;
        allValues[i][6] = freshProf.ageGroup;
        allValues[i][7] = freshProf.positions;
      }
      const st = String(allValues[i][8] || '');
      if (st === 'ACTIVE' || st === 'WAITLIST') {
        sessionIndices.push(i);
      } else {
        allValues[i][9] = '';
      }
    }
  }

  // Sort active signups strictly by First_Submitted_At ascending (FIFO).
  sessionIndices.sort(function (idxA, idxB) {
    const tA = Number(allValues[idxA][10]) || 0;
    const tB = Number(allValues[idxB][10]) || 0;
    if (tA !== tB) return tA - tB;
    return idxA - idxB;
  });

  const confirmedPlayers = [];
  for (let rank = 0; rank < sessionIndices.length; rank++) {
    const rowIdx = sessionIndices[rank];
    const isConfirmed = !rule.enforceWaitlist || rank < rule.maxCapacity;
    allValues[rowIdx][8] = isConfirmed ? 'ACTIVE' : 'WAITLIST';
    allValues[rowIdx][9] = '';

    if (isConfirmed) {
      confirmedPlayers.push({
        rowIdx: rowIdx,
        email: normalizeEmail(allValues[rowIdx][2]),
        phoneLast4: String(allValues[rowIdx][3] || ''),
        name: String(allValues[rowIdx][4] || 'Player'),
        skillLevel: Number(allValues[rowIdx][5]) || APP_CONFIG.DEFAULTS.SKILL_FALLBACK,
        ageGroup: String(allValues[rowIdx][6] || ''),
        positions: String(allValues[rowIdx][7] || 'Any'),
        submittedAtMs: Number(allValues[rowIdx][10]) || 0,
      });
    }
  }

  // Rewrite Team_Results for (cycleKey, sessionCode).
  const teamSheet = ss.getSheetByName(APP_CONFIG.SHEETS.TEAM_RESULTS);
  const tLastRow = teamSheet.getLastRow();
  const existingTeamRows =
    tLastRow >= 2 ? teamSheet.getRange(2, 1, tLastRow - 1, 10).getValues() : [];
  const otherTeamRows = existingTeamRows.filter(function (r) {
    if (!r[0] && !r[1]) return false;
    return !(String(r[0]) === cycleKey && String(r[1]) === rule.sessionCode);
  });

  const newTeamRows = [];
  if (confirmedPlayers.length < rule.minTeamPlayers) {
    if (confirmedPlayers.length > 0) {
      newTeamRows.push([
        cycleKey,
        rule.sessionCode,
        'CANCELLED_UNDER_MIN',
        '',
        0,
        '',
        '',
        '',
        '',
        nowStr,
      ]);
    }
  } else {
    const split = generateBalancedTeams(confirmedPlayers, rule.teamCountMode);
    for (let t = 0; t < split.teams.length; t++) {
      const team = split.teams[t];
      for (let p = 0; p < team.players.length; p++) {
        const pl = team.players[p];
        if (typeof pl.rowIdx === 'number') {
          allValues[pl.rowIdx][9] = team.name;
        }
        newTeamRows.push([
          cycleKey,
          rule.sessionCode,
          'GROUPED',
          team.name,
          p + 1,
          formatPublicPlayerLabel(pl.name, pl.phoneLast4),
          pl.positions,
          pl.ageGroup,
          pl.skillLevel,
          nowStr,
        ]);
      }
    }
  }

  if (allValues.length > 0) {
    regSheet.getRange(2, 1, allValues.length, 12).setValues(allValues);
  }

  if (tLastRow >= 2) {
    teamSheet.getRange(2, 1, tLastRow - 1, 10).clearContent();
  }
  const combinedTeams = otherTeamRows.concat(newTeamRows);
  if (combinedTeams.length > 0) {
    teamSheet.getRange(2, 1, combinedTeams.length, 10).setValues(combinedTeams);
  }
}

// ============================================================================
// PURE BUSINESS LOGIC: METADATA TIME ENGINE, GMAIL CHECK & TEAM OPTIMIZER
// ============================================================================

/**
 * Normalizes email input (`trim().toLowerCase()`).
 *
 * @param {*} rawEmail
 * @return {string}
 */
function normalizeEmail(rawEmail) {
  return String(rawEmail == null ? '' : rawEmail).trim().toLowerCase();
}

/**
 * Validates standard email format (any domain allowed: Gmail, Outlook, work/school, etc.).
 *
 * @param {*} rawEmail
 * @return {boolean}
 */
function isValidEmail(rawEmail) {
  const clean = normalizeEmail(rawEmail);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

/**
 * Strips non-digits and returns trailing 10 digits (used for optional phone disambiguation).
 *
 * @param {*} rawPhone
 * @return {string}
 */
function normalizePhone(rawPhone) {
  const digits = String(rawPhone == null ? '' : rawPhone).replace(/\D/g, '');
  return digits ? digits.slice(-10) : '';
}

/**
 * Formats a public player label without exposing email or full phone number.
 *
 * @param {string} name
 * @param {string=} phoneLast4
 * @return {string}
 */
function formatPublicPlayerLabel(name, phoneLast4) {
  const cleanName = String(name || '').trim() || 'Player';
  const last4 = String(phoneLast4 || '').replace(/\D/g, '').slice(-4);
  return last4.length === 4 ? cleanName + ' (***-' + last4 + ')' : cleanName;
}

/**
 * Parses a metadata schedule rule like `"Wed 19:30"`, `"Sat 07:30"`, `"Next Wed 17:00"`,
 * or `"Wednesday 05:30 PM"` into `{ dayIndex, dayName, hour, minute }`.
 *
 * @param {string} ruleStr
 * @return {{ dayIndex: number, dayName: string, hour: number, minute: number }}
 */
function parseRuleString(ruleStr) {
  let clean = String(ruleStr || '').trim();
  clean = clean.replace(/^next\s+/i, '').trim();

  const match = clean.match(/^([a-zA-Z]+)\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) {
    throw new Error('Invalid schedule rule format: "' + ruleStr + '". Expected e.g. "Wed 19:30".');
  }

  const dayToken = match[1].toLowerCase();
  let dayIndex = -1;
  for (let i = 0; i < APP_CONFIG.WEEKDAYS.length; i++) {
    if (
      APP_CONFIG.WEEKDAYS[i].toLowerCase() === dayToken ||
      APP_CONFIG.SHORT_DAYS[i].toLowerCase() === dayToken
    ) {
      dayIndex = i;
      break;
    }
  }
  if (dayIndex === -1) {
    throw new Error('Unrecognized weekday in rule: "' + ruleStr + '".');
  }

  let hour = parseInt(match[2], 10);
  const minute = match[3] ? parseInt(match[3], 10) : 0;
  const meridiem = match[4] ? match[4].toUpperCase() : '';

  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error('Invalid time in schedule rule: "' + ruleStr + '".');
  }

  return {
    dayIndex: dayIndex,
    dayName: APP_CONFIG.WEEKDAYS[dayIndex],
    hour: hour,
    minute: minute,
  };
}

/**
 * Computes the exact active cycle timestamps (`T_clear`, `T_open`, `T_close`, `T_event`),
 * deterministic `cycleKey` (`YYYY-MM-DD_<SESSION_CODE>`), and `state` (`PENDING` | `OPEN` | `CLOSED`)
 * in `timeZone` (DST-safe).
 *
 * Guarantee: `T_clear <= T_open < T_close <= T_event` and `T_clear <= nowMs < T_next_clear`.
 *
 * @param {Object} rule
 * @param {number} nowMs
 * @param {string} timeZone
 * @return {Object}
 */
function computeCycleWindow(rule, nowMs, timeZone) {
  const tz = timeZone || APP_CONFIG.TIME_ZONE;
  const clearSpec = parseRuleString(rule.clearRule);
  const openSpec = parseRuleString(rule.openRule);
  const closeSpec = parseRuleString(rule.closeRule);
  const eventSpec = parseRuleString(rule.eventRule);

  const nowParts = getZonedParts_(nowMs, tz);

  // 1. Find most recent T_clear <= nowMs.
  const daysSinceClear = (nowParts.weekday - clearSpec.dayIndex + 7) % 7;
  let clearDate = addCalendarDays_(nowParts.year, nowParts.month, nowParts.day, -daysSinceClear);
  let tClear = zonedWallClockToEpochMs(
    clearDate.year,
    clearDate.month,
    clearDate.day,
    clearSpec.hour,
    clearSpec.minute,
    tz
  );
  if (tClear > nowMs) {
    clearDate = addCalendarDays_(clearDate.year, clearDate.month, clearDate.day, -7);
    tClear = zonedWallClockToEpochMs(
      clearDate.year,
      clearDate.month,
      clearDate.day,
      clearSpec.hour,
      clearSpec.minute,
      tz
    );
  }

  // 2. Find first T_open >= T_clear.
  const daysClearToOpen = (openSpec.dayIndex - clearSpec.dayIndex + 7) % 7;
  let openDate = addCalendarDays_(clearDate.year, clearDate.month, clearDate.day, daysClearToOpen);
  let tOpen = zonedWallClockToEpochMs(
    openDate.year,
    openDate.month,
    openDate.day,
    openSpec.hour,
    openSpec.minute,
    tz
  );
  if (tOpen < tClear) {
    openDate = addCalendarDays_(openDate.year, openDate.month, openDate.day, 7);
    tOpen = zonedWallClockToEpochMs(
      openDate.year,
      openDate.month,
      openDate.day,
      openSpec.hour,
      openSpec.minute,
      tz
    );
  }

  // 3. Find first T_close > T_open.
  const daysOpenToClose = (closeSpec.dayIndex - openSpec.dayIndex + 7) % 7;
  let closeDate = addCalendarDays_(openDate.year, openDate.month, openDate.day, daysOpenToClose);
  let tClose = zonedWallClockToEpochMs(
    closeDate.year,
    closeDate.month,
    closeDate.day,
    closeSpec.hour,
    closeSpec.minute,
    tz
  );
  if (tClose <= tOpen) {
    closeDate = addCalendarDays_(closeDate.year, closeDate.month, closeDate.day, 7);
    tClose = zonedWallClockToEpochMs(
      closeDate.year,
      closeDate.month,
      closeDate.day,
      closeSpec.hour,
      closeSpec.minute,
      tz
    );
  }

  // 4. Find first T_event >= T_close.
  const daysCloseToEvent = (eventSpec.dayIndex - closeSpec.dayIndex + 7) % 7;
  let eventDate = addCalendarDays_(closeDate.year, closeDate.month, closeDate.day, daysCloseToEvent);
  let tEvent = zonedWallClockToEpochMs(
    eventDate.year,
    eventDate.month,
    eventDate.day,
    eventSpec.hour,
    eventSpec.minute,
    tz
  );
  if (tEvent < tClose) {
    eventDate = addCalendarDays_(eventDate.year, eventDate.month, eventDate.day, 7);
    tEvent = zonedWallClockToEpochMs(
      eventDate.year,
      eventDate.month,
      eventDate.day,
      eventSpec.hour,
      eventSpec.minute,
      tz
    );
  }

  const nextClearDate = addCalendarDays_(clearDate.year, clearDate.month, clearDate.day, 7);
  const tNextClear = zonedWallClockToEpochMs(
    nextClearDate.year,
    nextClearDate.month,
    nextClearDate.day,
    clearSpec.hour,
    clearSpec.minute,
    tz
  );

  let state = 'OPEN';
  if (!rule.enabled) {
    state = 'DISABLED';
  } else if (nowMs < tOpen) {
    state = 'PENDING';
  } else if (nowMs >= tClose) {
    state = 'CLOSED';
  }

  const eventDateStr =
    String(eventDate.year).padStart(4, '0') +
    '-' +
    String(eventDate.month).padStart(2, '0') +
    '-' +
    String(eventDate.day).padStart(2, '0');
  const cycleKey = eventDateStr + '_' + rule.sessionCode;

  return {
    cycleKey: cycleKey,
    state: state,
    tClear: tClear,
    tOpen: tOpen,
    tClose: tClose,
    tEvent: tEvent,
    tNextClear: tNextClear,
    eventDisplay: formatZonedEpoch(tEvent, tz, 'EEE, MMM d, yyyy · h:mm a'),
    openDisplay: formatZonedEpoch(tOpen, tz, 'EEE, MMM d · h:mm a'),
    closeDisplay: formatZonedEpoch(tClose, tz, 'EEE, MMM d · h:mm a'),
    clearDisplay: formatZonedEpoch(tNextClear, tz, 'EEE, MMM d · h:mm a'),
  };
}

/**
 * Resolves dynamic team count (`2` vs `4`, or explicit integer override).
 * For MGSA pickup (10-13 players per team), 10..27 -> 2 teams, 28+ -> 4 teams.
 *
 * @param {number} playerCount
 * @param {string|number} teamCountMode
 * @return {number}
 */
function resolveTeamCount(playerCount, teamCountMode) {
  const modeStr = String(teamCountMode == null ? 'AUTO' : teamCountMode).trim().toUpperCase();
  const parsed = parseInt(modeStr, 10);
  if (isFinite(parsed) && parsed >= 2) {
    return parsed;
  }
  return playerCount >= 28 ? 4 : 2;
}

/**
 * Multi-factor Balanced Team Optimizer:
 * 1. Deterministic sort: Goalkeepers first, then Skill_Level DESC, then 40+ DESC,
 *    then First_Submitted_At ASC (per TDD Section 2.3).
 * 2. Snake Draft across K teams (`0..K-1, K-1..0`), guaranteeing team size diff <= 1.
 * 3. Deterministic 1-for-1 Pairwise Swap Refinement minimizing weighted variance across
 *    Total Skill, Goalkeepers, 40+ count, Defenders, and Forwards while keeping exact sizes.
 *
 * @param {Array<Object>} activePlayers
 * @param {string|number} teamCountMode
 * @return {{ teamCount: number, teams: Array<Object> }}
 */
function generateBalancedTeams(activePlayers, teamCountMode) {
  const players = (activePlayers || []).map(function (p, idx) {
    const posLower = String(p.positions || 'Any').toLowerCase();
    const ageStr = String(p.ageGroup || '');
    return {
      rowIdx: p.rowIdx,
      email: p.email || '',
      phoneLast4: p.phoneLast4 || '',
      name: p.name || 'Player',
      skillLevel: isFinite(Number(p.skillLevel))
        ? Number(p.skillLevel)
        : APP_CONFIG.DEFAULTS.SKILL_FALLBACK,
      ageGroup: ageStr,
      is40Plus: ageStr.indexOf('40+') !== -1,
      positions: String(p.positions || 'Any'),
      isGK: posLower.indexOf('goalkeeper') !== -1 || posLower.indexOf('gk') !== -1,
      isDef: posLower.indexOf('defense') !== -1 || posLower.indexOf('def') !== -1,
      isFwd:
        posLower.indexOf('forward') !== -1 ||
        posLower.indexOf('striker') !== -1 ||
        posLower.indexOf('fwd') !== -1,
      submittedAtMs: isFinite(Number(p.submittedAtMs)) ? Number(p.submittedAtMs) : idx,
    };
  });

  const K = resolveTeamCount(players.length, teamCountMode);

  // Step 1: Deterministic ordering (GKs spread first, then Skill DESC, 40+ DESC, SubmittedAt ASC).
  players.sort(function (a, b) {
    if (a.isGK !== b.isGK) return a.isGK ? -1 : 1;
    if (b.skillLevel !== a.skillLevel) return b.skillLevel - a.skillLevel;
    if (a.is40Plus !== b.is40Plus) return a.is40Plus ? -1 : 1;
    if (a.submittedAtMs !== b.submittedAtMs) return a.submittedAtMs - b.submittedAtMs;
    return a.name.localeCompare(b.name);
  });

  const buckets = [];
  for (let t = 0; t < K; t++) {
    buckets.push([]);
  }

  // Step 2: Snake Draft (`0, 1, ..., K-1, K-1, ..., 1, 0`).
  for (let i = 0; i < players.length; i++) {
    const round = Math.floor(i / K);
    const offset = i % K;
    const teamIdx = round % 2 === 0 ? offset : K - 1 - offset;
    buckets[teamIdx].push(players[i]);
  }

  // Step 3: Local 1-for-1 Swap Optimization (preserves exact team sizes).
  let improved = true;
  let guard = 0;
  while (improved && guard < 80) {
    improved = false;
    guard++;
    const baseCost = computeImbalanceCost_(buckets);

    for (let t1 = 0; t1 < K; t1++) {
      for (let t2 = t1 + 1; t2 < K; t2++) {
        for (let i = 0; i < buckets[t1].length; i++) {
          for (let j = 0; j < buckets[t2].length; j++) {
            const tmp = buckets[t1][i];
            buckets[t1][i] = buckets[t2][j];
            buckets[t2][j] = tmp;

            const newCost = computeImbalanceCost_(buckets);
            if (newCost < baseCost - 1e-6) {
              improved = true;
              break;
            } else {
              // Revert swap
              buckets[t2][j] = buckets[t1][i];
              buckets[t1][i] = tmp;
            }
          }
          if (improved) break;
        }
        if (improved) break;
      }
      if (improved) break;
    }
  }

  const teams = buckets.map(function (list, idx) {
    let totalSkill = 0;
    let count40Plus = 0;
    let gkCount = 0;
    for (let i = 0; i < list.length; i++) {
      totalSkill += list[i].skillLevel;
      if (list[i].is40Plus) count40Plus++;
      if (list[i].isGK) gkCount++;
    }
    return {
      name: 'Team ' + (idx + 1),
      players: list,
      count: list.length,
      totalSkill: Math.round(totalSkill * 10) / 10,
      avgSkill: list.length > 0 ? Math.round((totalSkill / list.length) * 100) / 100 : 0,
      count40Plus: count40Plus,
      gkCount: gkCount,
    };
  });

  return { teamCount: K, teams: teams };
}

function computeImbalanceCost_(buckets) {
  const K = buckets.length;
  const skills = [];
  const gks = [];
  const age40s = [];
  const defs = [];
  const fwds = [];

  for (let t = 0; t < K; t++) {
    let s = 0;
    let gk = 0;
    let a40 = 0;
    let d = 0;
    let f = 0;
    const team = buckets[t];
    for (let i = 0; i < team.length; i++) {
      // Normalize by team size when sizes differ by 1 so extra player doesn't skew skill average.
      s += team[i].skillLevel;
      if (team[i].isGK) gk++;
      if (team[i].is40Plus) a40++;
      if (team[i].isDef) d++;
      if (team[i].isFwd) f++;
    }
    const avgS = team.length > 0 ? s / team.length : 0;
    skills.push(avgS * 10);
    gks.push(gk);
    age40s.push(a40);
    defs.push(d);
    fwds.push(f);
  }

  return (
    12 * variance_(skills) +
    8 * variance_(gks) +
    4 * variance_(age40s) +
    2 * variance_(defs) +
    2 * variance_(fwds)
  );
}

function variance_(arr) {
  if (!arr.length) return 0;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i];
  const mean = sum / arr.length;
  let sq = 0;
  for (let i = 0; i < arr.length; i++) {
    const diff = arr[i] - mean;
    sq += diff * diff;
  }
  return sq / arr.length;
}

// ============================================================================
// PAYLOAD BUILDER & SHEET READERS
// ============================================================================

function selectTargetSession_(evaluatedSessions, requestedCode, nowMs) {
  if (!evaluatedSessions.length) return null;
  const cleanCode = String(requestedCode || '').trim().toUpperCase();
  if (cleanCode) {
    for (let i = 0; i < evaluatedSessions.length; i++) {
      if (evaluatedSessions[i].rule.sessionCode === cleanCode) {
        return evaluatedSessions[i];
      }
    }
  }

  // Default to the session with the soonest upcoming T_event >= nowMs (or soonest T_next_clear).
  const sorted = evaluatedSessions.slice().sort(function (a, b) {
    const scoreA = a.window.tEvent >= nowMs - 2 * 3600000 ? a.window.tEvent : a.window.tNextClear;
    const scoreB = b.window.tEvent >= nowMs - 2 * 3600000 ? b.window.tEvent : b.window.tNextClear;
    return scoreA - scoreB;
  });
  return sorted[0];
}

function buildPagePayload_(ss, appCfg, evaluatedSessions, targetCode, rawEmail, nowDate, timeZone) {
  const chosen = selectTargetSession_(evaluatedSessions, targetCode, nowDate.getTime());
  const cycleKey = chosen.window.cycleKey;
  const sessionCode = chosen.rule.sessionCode;

  // Read Registrations for active & waitlist display (publicly safe: no emails or skill levels!).
  const regSheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  const rLast = regSheet.getLastRow();
  const rVals = rLast >= 2 ? regSheet.getRange(2, 1, rLast - 1, 12).getValues() : [];

  const sessionRegs = [];
  for (let i = 0; i < rVals.length; i++) {
    if (String(rVals[i][0]) === cycleKey && String(rVals[i][1]) === sessionCode) {
      sessionRegs.push(rVals[i]);
    }
  }

  sessionRegs.sort(function (a, b) {
    return (Number(a[10]) || 0) - (Number(b[10]) || 0);
  });

  const confirmedList = [];
  const waitlistList = [];
  for (let i = 0; i < sessionRegs.length; i++) {
    const st = String(sessionRegs[i][8] || '');
    const publicLabel = formatPublicPlayerLabel(sessionRegs[i][4], sessionRegs[i][3]);
    if (st === 'ACTIVE') {
      confirmedList.push({
        order: confirmedList.length + 1,
        name: publicLabel,
        assignedTeam: String(sessionRegs[i][9] || ''),
      });
    } else if (st === 'WAITLIST') {
      waitlistList.push({
        order: waitlistList.length + 1,
        name: publicLabel,
      });
    }
  }

  // Read Team_Results snapshot for (cycleKey, sessionCode).
  const teamSheet = ss.getSheetByName(APP_CONFIG.SHEETS.TEAM_RESULTS);
  const tLast = teamSheet.getLastRow();
  const tVals = tLast >= 2 ? teamSheet.getRange(2, 1, tLast - 1, 10).getValues() : [];

  let teamStatus = confirmedList.length >= chosen.rule.minTeamPlayers ? 'GROUPED' : 'UNGROUPED';
  const teamsMap = {};
  const teamOrder = [];

  for (let i = 0; i < tVals.length; i++) {
    if (String(tVals[i][0]) === cycleKey && String(tVals[i][1]) === sessionCode) {
      const rowStatus = String(tVals[i][2] || '');
      if (rowStatus === 'CANCELLED_UNDER_MIN') {
        teamStatus = 'CANCELLED_UNDER_MIN';
      } else if (rowStatus === 'GROUPED') {
        teamStatus = 'GROUPED';
        const tName = String(tVals[i][3] || 'Team');
        if (!teamsMap[tName]) {
          teamsMap[tName] = [];
          teamOrder.push(tName);
        }
        teamsMap[tName].push({
          order: Number(tVals[i][4]) || teamsMap[tName].length + 1,
          name: String(tVals[i][5] || 'Player'),
          position: String(tVals[i][6] || ''),
        });
      }
    }
  }

  const teams = teamOrder.map(function (tName) {
    return {
      name: tName,
      count: teamsMap[tName].length,
      players: teamsMap[tName],
    };
  });

  // Build optional userStatus if valid email was passed.
  const cleanEmail = normalizeEmail(rawEmail);
  let userStatus = null;
  if (cleanEmail && isValidEmail(cleanEmail)) {
    const profiles = loadProfilesMap_(appCfg.profileSheetId);
    const prof = profiles[cleanEmail] || null;
    const regInfo = getUserRegistrationStatus_(ss, cycleKey, sessionCode, cleanEmail);
    userStatus = {
      email: cleanEmail,
      validEmail: true,
      profileExists: Boolean(prof),
      name: prof ? prof.displayName : '',
      positions: prof ? prof.positions : '',
      regStatus: regInfo.status,
      assignedTeam: regInfo.assignedTeam,
      waitlistPos: regInfo.waitlistPos,
    };
  }

  const allSessions = evaluatedSessions.map(function (item) {
    return {
      sessionCode: item.rule.sessionCode,
      sessionTitle: item.rule.sessionTitle,
      state: item.window.state,
      eventDisplay: item.window.eventDisplay,
    };
  });

  const whatsappText = buildWhatsAppShareText_(
    chosen.rule,
    chosen.window,
    confirmedList,
    waitlistList,
    teamStatus,
    teams
  );

  return {
    ok: true,
    webAppUrl: getWebAppUrl_(),
    profileFormUrl: appCfg.profileFormUrl,
    allSessions: allSessions,
    sessionMeta: {
      sessionCode: chosen.rule.sessionCode,
      sessionTitle: chosen.rule.sessionTitle,
      location: chosen.rule.location,
      cycleKey: cycleKey,
      currentState: chosen.window.state,
      eventTimeDisplay: chosen.window.eventDisplay,
      openTimeDisplay: chosen.window.openDisplay,
      closeTimeDisplay: chosen.window.closeDisplay,
      clearTimeDisplay: chosen.window.clearDisplay,
    },
    rosterStats: {
      activeCount: confirmedList.length,
      waitlistCount: waitlistList.length,
      minTeamPlayers: chosen.rule.minTeamPlayers,
      maxDisplayPlayers: chosen.rule.maxCapacity,
      enforceWaitlist: chosen.rule.enforceWaitlist,
      teamStatus: teamStatus,
      confirmedPlayers: confirmedList,
      waitlistPlayers: waitlistList,
      teams: teams,
      whatsappText: whatsappText,
    },
    userStatus: userStatus,
  };
}

function buildWhatsAppShareText_(rule, win, confirmed, waitlist, teamStatus, teams) {
  const lines = [
    '⚽ ' + rule.sessionTitle,
    '📅 ' + win.eventDisplay,
    '📍 ' + (rule.location || 'TBD'),
    '⏰ Sign-up Deadline: ' + win.closeDisplay,
    '👥 Signed Up: ' +
      confirmed.length +
      ' / ' +
      rule.maxCapacity +
      ' (Min ' +
      rule.minTeamPlayers +
      ' for teams)',
    '',
  ];

  if (teamStatus === 'GROUPED' && teams.length > 0) {
    lines.push('✅ BALANCED TEAMS:');
    for (let t = 0; t < teams.length; t++) {
      lines.push('');
      lines.push(teams[t].name + ' (' + teams[t].count + '):');
      for (let p = 0; p < teams[t].players.length; p++) {
        const pl = teams[t].players[p];
        lines.push(pl.order + '. ' + pl.name);
      }
    }
  } else {
    lines.push('📋 Confirmed (' + confirmed.length + '):');
    if (confirmed.length === 0) {
      lines.push('(No sign-ups yet)');
    } else {
      for (let i = 0; i < confirmed.length; i++) {
        lines.push(confirmed[i].order + '. ' + confirmed[i].name);
      }
    }
  }

  if (waitlist.length > 0) {
    lines.push('');
    lines.push('⏳ Waitlist (' + waitlist.length + '):');
    for (let w = 0; w < waitlist.length; w++) {
      lines.push(waitlist[w].order + '. ' + waitlist[w].name);
    }
  }

  return lines.join('\n');
}

function getUserRegistrationStatus_(ss, cycleKey, sessionCode, email) {
  const regSheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  const lastRow = regSheet.getLastRow();
  if (lastRow < 2) return { status: 'NONE', assignedTeam: '', waitlistPos: 0 };

  const vals = regSheet.getRange(2, 1, lastRow - 1, 12).getValues();
  const waitlistEmails = [];
  let found = null;

  const matching = vals.filter(function (r) {
    return String(r[0]) === cycleKey && String(r[1]) === sessionCode;
  });
  matching.sort(function (a, b) {
    return (Number(a[10]) || 0) - (Number(b[10]) || 0);
  });

  for (let i = 0; i < matching.length; i++) {
    const rEmail = normalizeEmail(matching[i][2]);
    const st = String(matching[i][8] || '');
    if (st === 'WAITLIST') waitlistEmails.push(rEmail);
    if (rEmail === email) found = matching[i];
  }

  if (!found) return { status: 'NONE', assignedTeam: '', waitlistPos: 0 };
  const st = String(found[8] || 'NONE');
  return {
    status: st,
    assignedTeam: String(found[9] || ''),
    waitlistPos: st === 'WAITLIST' ? waitlistEmails.indexOf(email) + 1 : 0,
  };
}

/**
 * Reads `Profile_Master` (`Profiles` tab or Google Form `Form Responses 1` tab).
 * Deduplicates by normalized `@gmail.com`, keeping the latest row per TDD Section 3.1.
 *
 * @param {string} profileSheetId
 * @return {Object<string, Object>}
 */
function loadProfilesMap_(profileSheetId) {
  if (!profileSheetId) return {};
  let dbSs;
  try {
    dbSs = SpreadsheetApp.openById(profileSheetId);
  } catch (err) {
    Logger.log('Failed to open Profile_Master (%s): %s', profileSheetId, err);
    return {};
  }

  const sheet =
    dbSs.getSheetByName('Profiles') ||
    dbSs.getSheetByName('Form Responses 1') ||
    dbSs.getSheets()[0];
  if (!sheet) return {};

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 2) return {};

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  return parseProfileRows(values);
}

/**
 * Pure parser for `Profile_Master` 2D sheet values (supports both TDD 4-column `Profiles`
 * schema and rich Google Form `Player Profile & Skill Survey` columns).
 *
 * @param {Array<Array<*>>} values
 * @return {Object<string, Object>}
 */
function parseProfileRows(values) {
  if (!Array.isArray(values) || values.length < 2) return {};
  const headers = values[0].map(function (h) {
    return String(h || '').trim().toLowerCase();
  });

  const col = {
    email: -1,
    fullName: -1,
    preferredName: -1,
    phone: -1,
    ageGroup: -1,
    skill: -1,
    positions: -1,
  };

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (col.email === -1 && (h.indexOf('email') !== -1 || h.indexOf('gmail') !== -1)) {
      col.email = c;
    } else if (
      col.preferredName === -1 &&
      (h.indexOf('preferred') !== -1 || h.indexOf('whatsapp') !== -1 || h.indexOf('nickname') !== -1)
    ) {
      col.preferredName = c;
    } else if (col.fullName === -1 && h.indexOf('name') !== -1) {
      col.fullName = c;
    } else if (col.phone === -1 && h.indexOf('phone') !== -1) {
      col.phone = c;
    } else if (col.ageGroup === -1 && h.indexOf('age') !== -1) {
      col.ageGroup = c;
    } else if (col.skill === -1 && h.indexOf('skill') !== -1) {
      col.skill = c;
    } else if (col.positions === -1 && h.indexOf('position') !== -1) {
      col.positions = c;
    }
  }

  // Fallback to TDD Table 3.1 column order: [Timestamp, Email, Name, Skill_Level]
  if (col.email === -1) col.email = 1;
  if (col.fullName === -1 && col.preferredName === -1) col.fullName = 2;
  if (col.skill === -1 && headers.length >= 4) col.skill = 3;

  const map = {};
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (!row) continue;
    const email = normalizeEmail(row[col.email]);
    if (!isValidEmail(email)) continue;

    const pref = col.preferredName !== -1 ? String(row[col.preferredName] || '').trim() : '';
    const full = col.fullName !== -1 ? String(row[col.fullName] || '').trim() : '';
    const displayName = pref || full || email.split('@')[0];

    const phoneNorm = col.phone !== -1 ? normalizePhone(row[col.phone]) : '';
    const phoneLast4 = phoneNorm.length >= 4 ? phoneNorm.slice(-4) : '';

    const rawSkill = col.skill !== -1 ? Number(row[col.skill]) : NaN;
    const skillLevel =
      isFinite(rawSkill) && rawSkill > 0 ? rawSkill : APP_CONFIG.DEFAULTS.SKILL_FALLBACK;

    const ageGroup = col.ageGroup !== -1 ? String(row[col.ageGroup] || '').trim() : '';
    const positions = col.positions !== -1 ? String(row[col.positions] || 'Any').trim() || 'Any' : 'Any';

    // Latest row wins when duplicate @gmail.com entries exist.
    map[email] = {
      email: email,
      displayName: displayName,
      fullName: full || displayName,
      phoneLast4: phoneLast4,
      skillLevel: skillLevel,
      ageGroup: ageGroup,
      positions: positions,
    };
  }
  return map;
}

function readAppConfig_(ss) {
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.APP_CONFIG);
  const out = {
    profileSheetId: APP_CONFIG.DEFAULTS.PROFILE_SHEET_ID,
    profileFormUrl: APP_CONFIG.DEFAULTS.PROFILE_FORM_URL,
  };
  if (!sheet || sheet.getLastRow() < 2) return out;

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (let i = 0; i < rows.length; i++) {
    const key = String(rows[i][0] || '').trim().toUpperCase();
    const val = String(rows[i][1] || '').trim();
    if (key === 'PROFILE_SHEET_ID' && val) out.profileSheetId = val;
    if (key === 'PROFILE_FORM_URL' && val) out.profileFormUrl = val;
  }
  return out;
}

function readScheduleRules_(ss) {
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCHEDULE_RULES);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const rows = sheet.getRange(2, 1, lastRow - 1, 14).getValues();
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const code = String(r[0] || '').trim().toUpperCase();
    if (!code) continue;

    const enabledVal = r[2];
    const enabled =
      enabledVal === true || String(enabledVal).trim().toUpperCase() === 'TRUE';

    const enforceVal = r[10];
    const enforceWaitlist =
      enforceVal === '' || enforceVal == null
        ? true
        : enforceVal === true || String(enforceVal).trim().toUpperCase() === 'TRUE';

    out.push({
      sheetRow: i + 2,
      sessionCode: code,
      sessionTitle: String(r[1] || code).trim(),
      enabled: enabled,
      location: String(r[3] || 'TBD').trim(),
      clearRule: String(r[4] || 'Wed 19:30').trim(),
      openRule: String(r[5] || 'Wed 19:30').trim(),
      closeRule: String(r[6] || 'Wed 16:30').trim(),
      eventRule: String(r[7] || 'Wed 17:30').trim(),
      minTeamPlayers: Math.max(2, parseInt(r[8], 10) || APP_CONFIG.DEFAULTS.MIN_TEAM_PLAYERS),
      maxCapacity: Math.max(1, parseInt(r[9], 10) || APP_CONFIG.DEFAULTS.MAX_CAPACITY),
      enforceWaitlist: enforceWaitlist,
      teamCountMode: String(r[11] || APP_CONFIG.DEFAULTS.TEAM_COUNT_MODE).trim(),
      activeCycleKey: String(r[12] || '').trim(),
      currentState: String(r[13] || '').trim(),
    });
  }
  return out;
}

// ============================================================================
// SHEET LAYOUT INITIALIZATION
// ============================================================================

function ensureAppSheets_(ss) {
  setupAppConfigSheet_(ss);
  setupScheduleRulesSheet_(ss);
  setupRegistrationsSheet_(ss);
  setupTeamResultsSheet_(ss);
  setupSessionSummarySheet_(ss);
}

function setupAppConfigSheet_(ss) {
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.APP_CONFIG);
  if (!sheet) {
    sheet = ss.insertSheet(APP_CONFIG.SHEETS.APP_CONFIG, 0);
  }
  if (sheet.getRange('A1').getValue() === '') {
    sheet.getRange('A1:C1').setValues([['Key', 'Value', 'Description']]);
    sheet.getRange('A1:C1').setBackground('#1a73e8').setFontColor('#ffffff').setFontWeight('bold');
    sheet.getRange('A2:C3').setValues([
      [
        'PROFILE_SHEET_ID',
        APP_CONFIG.DEFAULTS.PROFILE_SHEET_ID,
        'Standalone Google Sheet ID of Profile_Master (Player Database Master)',
      ],
      [
        'PROFILE_FORM_URL',
        APP_CONFIG.DEFAULTS.PROFILE_FORM_URL,
        'One-time Player Profile & Skill Survey link shown when profile is missing',
      ],
    ]);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 180);
    sheet.setColumnWidth(2, 420);
    sheet.setColumnWidth(3, 400);
  }
}

function setupScheduleRulesSheet_(ss) {
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCHEDULE_RULES);
  if (!sheet) {
    sheet = ss.insertSheet(APP_CONFIG.SHEETS.SCHEDULE_RULES, 1);
  }
  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Session_Code',
      'Session_Title',
      'Enabled',
      'Location',
      'Clear_Rule',
      'Open_Rule',
      'Close_Rule',
      'Event_Rule',
      'Min_Team_Players',
      'Max_Display_Players',
      'Enforce_Waitlist',
      'Team_Count_Mode',
      'Active_Cycle_Key',
      'Current_State',
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#188038')
      .setFontColor('#ffffff')
      .setFontWeight('bold');

    const defaultRows = APP_CONFIG.DEFAULT_SESSIONS.map(function (s) {
      return [
        s.sessionCode,
        s.sessionTitle,
        s.enabled,
        s.location,
        s.clearRule,
        s.openRule,
        s.closeRule,
        s.eventRule,
        s.minTeamPlayers,
        s.maxCapacity,
        s.enforceWaitlist,
        s.teamCountMode,
        '',
        '',
      ];
    });
    sheet.getRange(2, 1, defaultRows.length, headers.length).setValues(defaultRows);
    sheet.getRange(2, 1, defaultRows.length, 12).setBackground('#fff8e1');
    sheet.getRange(2, 13, defaultRows.length, 2).setBackground('#f1f3f4');
    sheet.setFrozenRows(1);
  }
}

function setupRegistrationsSheet_(ss) {
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.REGISTRATIONS);
  if (!sheet) {
    sheet = ss.insertSheet(APP_CONFIG.SHEETS.REGISTRATIONS, 2);
  }
  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Cycle_Key',
      'Session_Code',
      'Email',
      'Phone_Last4',
      'Name',
      'Skill_Level',
      'Age_Group',
      'Positions',
      'Status',
      'Assigned_Team',
      'First_Submitted_At_Ms',
      'Updated_At',
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#3c4043')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

function setupTeamResultsSheet_(ss) {
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.TEAM_RESULTS);
  if (!sheet) {
    sheet = ss.insertSheet(APP_CONFIG.SHEETS.TEAM_RESULTS, 3);
  }
  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Cycle_Key',
      'Session_Code',
      'Team_Status',
      'Team_Name',
      'Player_Order',
      'Player_Name',
      'Positions',
      'Age_Group',
      'Skill_Level',
      'Generated_At',
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#1a73e8')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

function setupSessionSummarySheet_(ss) {
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SESSION_SUMMARY);
  if (!sheet) {
    sheet = ss.insertSheet(APP_CONFIG.SHEETS.SESSION_SUMMARY, 4);
  }
  if (sheet.getRange('A1').getValue() === '') {
    const headers = [
      'Cycle_Key',
      'Event_Date',
      'Session_Code',
      'Session_Title',
      'Location',
      'Confirmed_Count',
      'Waitlist_Count',
      'Max_Capacity',
      'Team_Count',
      'Archived_At',
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#1a73e8')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

// ============================================================================
// TIMEZONE, LOCK & UI UTILITIES (WORKS IN BOTH APPS SCRIPT V8 & NODE TESTS)
// ============================================================================

function getAppTimeZone_(ss) {
  if (ss && typeof ss.getSpreadsheetTimeZone === 'function') {
    const tz = ss.getSpreadsheetTimeZone();
    if (tz) return tz;
  }
  return APP_CONFIG.TIME_ZONE;
}

function getZonedParts_(epochMs, timeZone) {
  const d = new Date(epochMs);
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || APP_CONFIG.TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = dtf.formatToParts(d);
  const map = {};
  for (let i = 0; i < parts.length; i++) {
    map[parts[i].type] = parts[i].value;
  }
  let hour = parseInt(map.hour, 10);
  if (hour === 24) hour = 0;
  const wkIdx = APP_CONFIG.SHORT_DAYS.indexOf(map.weekday);
  return {
    year: parseInt(map.year, 10),
    month: parseInt(map.month, 10),
    day: parseInt(map.day, 10),
    weekday: wkIdx !== -1 ? wkIdx : d.getUTCDay(),
    hour: hour,
    minute: parseInt(map.minute, 10),
    second: parseInt(map.second, 10),
  };
}

function addCalendarDays_(year, month, day, deltaDays) {
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/**
 * Converts a wall-clock date/time in `timeZone` into exact UTC epoch ms (DST-accurate).
 */
function zonedWallClockToEpochMs(year, month, day, hour, minute, timeZone) {
  const tz = timeZone || APP_CONFIG.TIME_ZONE;
  const targetUtcLike = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = targetUtcLike;

  for (let pass = 0; pass < 2; pass++) {
    const actual = getZonedParts_(guess, tz);
    const actualUtcLike = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      0
    );
    const diff = targetUtcLike - actualUtcLike;
    guess += diff;
  }
  return guess;
}

function formatZonedEpoch(epochMs, timeZone, pattern) {
  const tz = timeZone || APP_CONFIG.TIME_ZONE;
  if (typeof Utilities !== 'undefined' && Utilities && typeof Utilities.formatDate === 'function') {
    return Utilities.formatDate(new Date(epochMs), tz, pattern);
  }
  const p = getZonedParts_(epochMs, tz);
  if (pattern === 'yyyy-MM-dd HH:mm:ss') {
    return (
      String(p.year).padStart(4, '0') +
      '-' +
      String(p.month).padStart(2, '0') +
      '-' +
      String(p.day).padStart(2, '0') +
      ' ' +
      String(p.hour).padStart(2, '0') +
      ':' +
      String(p.minute).padStart(2, '0') +
      ':' +
      String(p.second).padStart(2, '0')
    );
  }
  return new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(epochMs));
}

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function getWebAppUrl_() {
  try {
    if (typeof ScriptApp !== 'undefined' && ScriptApp.getService) {
      return ScriptApp.getService().getUrl() || '';
    }
  } catch (_) {}
  return '';
}

function getUiSafely_() {
  try {
    return SpreadsheetApp.getUi();
  } catch (_) {
    return null;
  }
}

function alertOrLog_(message, title) {
  const ui = getUiSafely_();
  if (ui) {
    ui.alert(title || 'Signup Admin', message, ui.ButtonSet.OK);
  } else if (typeof Logger !== 'undefined') {
    Logger.log('[%s] %s', title || 'Signup Admin', message);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    APP_CONFIG,
    doGet,
    onOpen,
    setupSystem,
    runPeriodicCycleSync,
    getPageData,
    checkProfile,
    submitRegistration,
    cancelRegistration,
    normalizeEmail,
    isValidEmail,
    normalizePhone,
    formatPublicPlayerLabel,
    parseRuleString,
    computeCycleWindow,
    resolveTeamCount,
    generateBalancedTeams,
    parseProfileRows,
    zonedWallClockToEpochMs,
  };
}
