/**
 * Soccer Activity Registration System — TDD V1.6.8
 * Architecture: Google Apps Script Web App (Player Index.html + Admin.html) + Google Sheets
 *
 * App Spreadsheet (`Match_Registration_App`) has exactly 3 worksheets:
 *   1. Schedule_Rules — recurring weekly or ad-hoc one-time sessions
 *   2. Registrations  — authoritative registration ledger (ACTIVE / WAITLIST / CANCELLED)
 *   3. Team_Board     — All_Players, Auto_Teams, admin-only Manual_Teams
 *
 * External Spreadsheet (`Profile_Master`):
 *   - Profiles (or Form Responses 1): permanent Player_ID, Email, Preferred_Name,
 *     Age_Group, Skill_Level_Self, Skill_Level_Audit, Preferred_Position, Timestamp
 */

const APP = {
  VERSION: '1.6.8',
  ENV_NAME: '',
  TIME_ZONE: 'America/Toronto',
  LOCK_TIMEOUT_MS: 10000,
  PROFILE_SHEET_ID: '',
  PROFILE_SHEET_NAMES: ['Profiles', 'Form Responses 1'],
  PROFILE_FORM_URL: '',
  MANUAL_TEAMS_EDITORS: [],
  MANUAL_PROTECTION_DESC: 'Manual_Teams — administrators only (TDD V1.6.8 §10.5)',
  ONE_TIME_GRACE_MS: 3 * 3600000,
  DEFAULT_ROSTER_FREEZE_HOURS: 1,
  PAYLOAD_CACHE_TTL_SEC: 10,
  SHEETS: {
    SCHEDULE: 'Schedule_Rules',
    REG: 'Registrations',
    BOARD: 'Team_Board',
    AUDIT: 'Audit_Log',
  },
  SCHEDULE_HEADERS: [
    'Session_Code',
    'Session_Title',
    'Enabled',
    'Location',
    'Clear_Rule',
    'Open_Rule',
    'Close_Rule',
    'Event_Rule',
    'Min_Team_Players',
    'Players_Per_Team',
    'Team_Count_Threshold',
    'Default_Team_Count',
    'Team_Generation_Delay_Minutes',
    'Roster_Freeze_Hours',
  ],
  REG_HEADERS: [
    'Cycle_Key',
    'Session_Code',
    'Player_ID',
    'Email',
    'Preferred_Name',
    'Age_Group',
    'Skill_Level',
    'Preferred_Position',
    'Status',
    'First_Submitted_At',
    'Queue_Entered_At',
    'Updated_At',
  ],
  BOARD_HEADERS: [
    'Cycle_Key',
    'Session_Code',
    'All_Players',
    'Auto_Teams',
    'Manual_Teams',
    'Final_Status',
  ],
  AUDIT_HEADERS: [
    'Timestamp',
    'Cycle_Key',
    'Session_Code',
    'Event_Type',
    'Actor_Role',
    'Target_Player_ID',
    'Target_Email',
    'Target_Name',
    'Prev_Status',
    'New_Status',
    'Details',
  ],
  DEFAULT_SESSIONS: [
    ['WED_PM', 'Wednesday Evening Pickup', true, 'TBD', 'Wed 19:30', 'Sun 09:30', 'Wed 16:30', 'Wed 17:30', 10, 12, 40, 2, 120, 1],
    ['SAT_AM', 'Saturday Morning Pickup', true, 'TBD', 'Sat 09:30', 'Wed 19:30', 'Sat 06:30', 'Sat 07:30', 10, 12, 40, 2, 120, 1],
    ['SUN_AM', 'Sunday Morning Pickup', true, 'TBD', 'Sun 09:30', 'Sat 09:30', 'Sun 06:30', 'Sun 07:30', 10, 12, 40, 2, 120, 1],
    // Example ad-hoc one-time session (disabled by default — edit dates & check Enabled to use).
    ['THU_SPECIAL', 'Thursday Special (Ad-Hoc Example)', false, 'TBD',
      '2026-12-07 09:00', '2026-12-07 09:00', '2026-12-10 17:00', '2026-12-10 18:00', 10, 12, 40, 2, 120, 1],
  ],
  LEGACY_SHEETS: [
    'Settings', 'Live Roster', 'Live Teams', 'Attendance Archive', 'Session Summary',
    'Session_Summary', 'Team_Results', 'App_Config', 'Form Responses 1',
  ],
  WEEKDAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  SHORT_DAYS: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  TEAM_LABELS_2: ['Team A', 'Team B'],
  TEAM_LABELS_4: ['Team A', 'Team B', 'Team C', 'Team D'],
  AGE_DISPLAY: { UNDER_30: 'Under 30', '30_39': '30–39', '40_PLUS': '40+' },
  POSITION_DISPLAY: {
    FORWARD_STRIKER: 'Forward / Striker',
    MIDFIELD: 'Midfield',
    DEFENSE: 'Defense',
    GOALKEEPER: 'Goalkeeper',
    ANY_FLEXIBLE: 'Any / Flexible',
  },
};

// ============================================================================
// WEB APP ENTRYPOINT & ADMIN MENU
// ============================================================================

function getScriptProp_(key, fallback) {
  try {
    if (typeof PropertiesService !== 'undefined') {
      const val = PropertiesService.getScriptProperties().getProperty(key);
      if (val !== null && String(val).trim() !== '') return String(val).trim();
    }
  } catch (_) {}
  return fallback;
}

function getGeneratedEnvConfig_() {
  if (typeof GENERATED_ENV_CONFIG !== 'undefined' && GENERATED_ENV_CONFIG) {
    return GENERATED_ENV_CONFIG;
  }
  try {
    if (typeof require === 'function' && typeof __dirname !== 'undefined') {
      const fs = require('node:fs');
      const path = require('node:path');
      const envDir = path.join(__dirname, '..', '..', 'config', 'env');
      if (fs.existsSync(envDir)) {
        const byMasterSheetId = {};
        fs.readdirSync(envDir).forEach(function (file) {
          if (!file.endsWith('.json')) return;
          const cfg = JSON.parse(fs.readFileSync(path.join(envDir, file), 'utf8'));
          if (cfg.pickupMasterSheetId) {
            byMasterSheetId[cfg.pickupMasterSheetId] = {
              env: cfg.env,
              profileSheetId: cfg.profileSheetId,
              profileFormUrl: cfg.profileFormUrl,
            };
          }
        });
        return { ENV_BY_MASTER_SHEET_ID: byMasterSheetId };
      }
    }
  } catch (_) {}
  return null;
}

function detectBoundEnv_() {
  const gen = getGeneratedEnvConfig_();
  try {
    if (gen && gen.ENV_BY_MASTER_SHEET_ID && typeof SpreadsheetApp !== 'undefined') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      if (ss && typeof ss.getId === 'function') {
        const hit = gen.ENV_BY_MASTER_SHEET_ID[String(ss.getId() || '')];
        if (hit) return hit;
      }
    }
  } catch (_) {}
  return null;
}

function getEnvName_() {
  const detected = detectBoundEnv_();
  return getScriptProp_('ENV_NAME', detected ? detected.env : 'unconfigured').toLowerCase();
}

function getProfileSheetId_() {
  const detected = detectBoundEnv_();
  return getScriptProp_('PROFILE_SHEET_ID', detected ? detected.profileSheetId : '');
}

function getProfileFormUrl_() {
  const detected = detectBoundEnv_();
  return getScriptProp_('PROFILE_FORM_URL', detected ? detected.profileFormUrl : '');
}

function getAdminPin_() {
  return getScriptProp_('ADMIN_PIN', '');
}

const PIN_RATE_LIMIT_KEY_ = 'MGSA_ADMIN_PIN_FAILS';
const PIN_RATE_LIMIT_MAX_ = 20;
const PIN_RATE_LIMIT_WINDOW_SEC_ = 900;

function requireAdminPin_(pin, customInvalidMsg) {
  const expected = getAdminPin_();
  if (!expected) {
    return err_(
      'ADMIN_PIN_NOT_INITIALIZED',
      'Admin passcode is not initialized. Run configureEnvironment_() or set ADMIN_PIN in ScriptProperties.'
    );
  }
  let cache = null;
  let fails = 0;
  try {
    if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
      cache = CacheService.getScriptCache();
      fails = parseInt(cache.get(PIN_RATE_LIMIT_KEY_) || '0', 10) || 0;
      if (fails >= PIN_RATE_LIMIT_MAX_) {
        return err_('RATE_LIMITED', 'Too many invalid passcode attempts. Please wait 15 minutes and try again.');
      }
    }
  } catch (_) {}
  const provided = String(pin == null ? '' : pin).trim();
  if (!provided || provided !== expected) {
    try {
      if (cache) cache.put(PIN_RATE_LIMIT_KEY_, String(fails + 1), PIN_RATE_LIMIT_WINDOW_SEC_);
    } catch (_) {}
    return err_('UNAUTHORIZED', customInvalidMsg || 'Invalid admin passcode.');
  }
  try {
    if (cache && fails > 0 && typeof cache.remove === 'function') cache.remove(PIN_RATE_LIMIT_KEY_);
  } catch (_) {}
  return null;
}

/**
 * Sets Script Properties for the current Apps Script deployment (dev / qa / uat / prod).
 * Private (`_` suffix) so it cannot be invoked via anonymous Web App `google.script.run`.
 * Run once per environment from the Apps Script editor.
 */
function configureEnvironment_(envName, profileSheetId, profileFormUrl, adminPin) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const updates = {};
    if (envName) updates.ENV_NAME = String(envName).trim().toLowerCase();
    if (profileSheetId) updates.PROFILE_SHEET_ID = String(profileSheetId).trim();
    if (profileFormUrl) updates.PROFILE_FORM_URL = String(profileFormUrl).trim();
    if (adminPin) updates.ADMIN_PIN = String(adminPin).trim();
    if (Object.keys(updates).length) {
      props.setProperties(updates, false);
    }
    const all = props.getProperties();
    return {
      ok: true,
      ENV_NAME: all.ENV_NAME || '',
      PROFILE_SHEET_ID: all.PROFILE_SHEET_ID || '',
      PROFILE_FORM_URL: all.PROFILE_FORM_URL || '',
      adminPinConfigured: Boolean(all.ADMIN_PIN),
    };
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const env = getEnvName_();
  const prefix = env === 'prod' ? '' : '[' + env.toUpperCase() + '] ';
  const pageMode = String(params.page || params.mode || '').trim().toLowerCase();

  if (pageMode === 'admin') {
    const t = HtmlService.createTemplateFromFile('Admin');
    t.adminBootJson = JSON.stringify({
      env: env,
      initialSession: String(params.session || ''),
    }).replace(/</g, '\\u003c');
    return t
      .evaluate()
      .setTitle(prefix + 'MGSA Admin Console')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  const payload = getPageData(String(params.session || ''));
  const t = HtmlService.createTemplateFromFile('Index');
  t.initialPayloadJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return t
    .evaluate()
    .setTitle(prefix + 'MGSA Pickup Soccer')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function onOpen() {
  const ui = getUiSafely_();
  if (!ui) return;
  ui.createMenu('Signup Admin')
    .addItem('Setup / Repair Sheets (TDD V1.6.8)', 'setupSystem_')
    .addItem('Rebuild Teams (Current Cycles)', 'rebuildAllCurrentTeams_')
    .addToUi();
}

/**
 * One-click initializer: creates/repairs Schedule_Rules, Registrations, Team_Board,
 * removes obsolete prototype tabs and old triggers, and protects Manual_Teams.
 * Private (`_` suffix) so it cannot be invoked via anonymous Web App `google.script.run`.
 */
function setupSystem_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = getUiSafely_();
  if (ui) {
    const ans = ui.alert(
      'Setup / Repair Sheets (TDD V1.6.8)',
      'This will:\n' +
        '1. Create or repair Schedule_Rules, Registrations, Team_Board, and Audit_Log.\n' +
        '2. Delete old prototype tabs (if present).\n' +
        '3. Remove old triggers (none required in V1.6.8).\n' +
        '4. Protect Team_Board Manual_Teams for administrators only.\n\nContinue?',
      ui.ButtonSet.YES_NO
    );
    if (ans !== ui.Button.YES) return;
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    alertOrLog_('Could not acquire lock. Please try again.', 'Setup');
    return;
  }
  let report;
  try {
    report = setupInternal_(ss);
    flushSafely_();
  } finally {
    lock.releaseLock();
  }
  alertOrLog_(report.join('\n'), 'Setup Complete');
}

function setupInternal_(ss) {
  const report = [];
  safe_(function () {
    ss.setSpreadsheetTimeZone(APP.TIME_ZONE);
  });
  ensureSheet_(ss, APP.SHEETS.SCHEDULE, APP.SCHEDULE_HEADERS, APP.DEFAULT_SESSIONS, report);
  ensureSheet_(ss, APP.SHEETS.REG, APP.REG_HEADERS, [], report);
  ensureSheet_(ss, APP.SHEETS.BOARD, APP.BOARD_HEADERS, [], report);
  ensureSheet_(ss, APP.SHEETS.AUDIT, APP.AUDIT_HEADERS, [], report);
  removeLegacySheets_(ss, report);
  removeAllTriggers_(report);
  protectManualTeams_(ss, report);
  report.push('Ready. Edit Schedule_Rules to adjust times, locations, or add ad-hoc sessions.');
  return report;
}

// ============================================================================
// BACKEND API CONTRACT (§14)
// ============================================================================

function getPayloadCacheKey_(sessionCode) {
  try {
    if (typeof CacheService === 'undefined') return null;
    const cache = CacheService.getScriptCache();
    const ver = cache.get('MGSA_PAYLOAD_VER') || '0';
    return 'MGSA_PAGE_' + ver + '_' + String(sessionCode || 'AUTO').trim().toUpperCase();
  } catch (_) {
    return null;
  }
}

function invalidatePayloadCache_() {
  try {
    if (typeof CacheService === 'undefined') return;
    CacheService.getScriptCache().put('MGSA_PAYLOAD_VER', String(Date.now()), 3600);
  } catch (_) {}
}

/** §14.1 Page Initialization: GET /exec?session=SAT_AM */
function getPageData(sessionCode, optNow) {
  try {
    const useCache = !optNow && typeof CacheService !== 'undefined';
    const cacheKey = useCache ? getPayloadCacheKey_(sessionCode) : null;
    if (cacheKey) {
      const hit = CacheService.getScriptCache().get(cacheKey);
      if (hit) {
        try { return JSON.parse(hit); } catch (_) {}
      }
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = chooseSession_(sessions, sessionCode, now);
    if (!item) {
      return err_('NO_SESSION', 'No upcoming activity is scheduled right now.');
    }
    if (!item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', item.win.error);
    }
    const synced = ensureBoardUpToDate_(ss, item, now);
    const payload = buildPayload_(
      ss,
      sessions,
      item,
      now,
      synced ? synced.regs : null,
      synced ? synced.manualText : undefined,
      synced ? synced.finalStatus : undefined
    );
    if (cacheKey && payload && payload.ok) {
      try {
        const serialized = JSON.stringify(payload);
        if (serialized.length < 95000) {
          CacheService.getScriptCache().put(cacheKey, serialized, APP.PAYLOAD_CACHE_TTL_SEC);
        }
      } catch (_) {}
    }
    return payload;
  } catch (e) {
    logError_('getPageData', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', 'Unable to load activity data. Please refresh.');
  }
}

/** §14.2 Profile Check: checkProfile(email, sessionCode) */
function checkProfile(rawEmail, sessionCode, optNow) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Please enter a valid email address.');
  }

  const prof = lookupProfile_(email);
  if (!prof.ok) {
    return Object.assign(prof, { email: email, profileFormUrl: getProfileFormUrl_() });
  }

  let regStatus = 'NONE';
  let sessionState = 'OPEN';
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const item = chooseSession_(loadSessions_(ss, now), sessionCode, now);
    if (item && item.win.ok) {
      sessionState = item.win.state;
      regStatus = getRegStatus_(readRegistrations_(ss), item.win.cycleKey, item.rule.sessionCode, email, item.win.tOpen);
    }
  } catch (e) {
    logError_('checkProfile', 'SERVER_ERROR', sessionCode, '', e);
  }

  return {
    ok: true,
    email: email,
    playerId: prof.profile.playerId,
    profile: publicProfile_(prof.profile),
    regStatus: regStatus,
    sessionState: sessionState,
    profileFormUrl: getProfileFormUrl_(),
  };
}

/**
 * Returns lightweight `[{ email, name }]` directory of valid profiles for instant
 * client-side email/name autocomplete in Section 3 (Open Community Registration §4.3).
 */
function getProfileDirectory(forceFresh) {
  const src = loadProfiles_(Boolean(forceFresh));
  if (!src.ok) {
    if (src.code === 'ENV_NOT_CONFIGURED') {
      return err_('ENV_NOT_CONFIGURED', src.message || 'Environment is not configured (PROFILE_SHEET_ID is missing).');
    }
    return err_('PROFILE_SOURCE_UNAVAILABLE', 'Player profile source is temporarily unavailable.');
  }
  const items = [];
  Object.keys(src.byEmail)
    .sort()
    .forEach(function (em) {
      const list = src.byEmail[em];
      if (list && list.length === 1 && list[0].valid) {
        items.push({ email: list[0].email, name: list[0].name });
      }
    });
  return { ok: true, profiles: items };
}

/**
 * Searches valid profiles by email or preferred name substring (up to 8 matches).
 */
function searchProfiles(rawQuery) {
  const q = String(rawQuery == null ? '' : rawQuery).trim().toLowerCase();
  const dir = getProfileDirectory(false);
  if (!dir.ok) return dir;
  if (!q) return { ok: true, matches: dir.profiles.slice(0, 8) };
  const matches = dir.profiles
    .filter(function (p) {
      return p.email.indexOf(q) !== -1 || p.name.toLowerCase().indexOf(q) !== -1;
    })
    .slice(0, 8);
  return { ok: true, matches: matches };
}

/** §14.3 Submit (public Web App RPC — always uses authoritative server clock) */
function submitRegistration(sessionCode, rawEmail) {
  return mutateRegistration_('SUBMIT', sessionCode, rawEmail, Date.now());
}

/** Internal/test clock-injectable submit helper (not exposed to google.script.run) */
function submitRegistration_(sessionCode, rawEmail, optNow) {
  return mutateRegistration_('SUBMIT', sessionCode, rawEmail, optNow);
}

/** §14.4 Cancel (public Web App RPC — always uses authoritative server clock) */
function cancelRegistration(sessionCode, rawEmail) {
  return mutateRegistration_('CANCEL', sessionCode, rawEmail, Date.now());
}

/** Internal/test clock-injectable cancel helper (not exposed to google.script.run) */
function cancelRegistration_(sessionCode, rawEmail, optNow) {
  return mutateRegistration_('CANCEL', sessionCode, rawEmail, optNow);
}

/** §14.5 Rebuild (private backend maintenance — never touches Manual_Teams) */
function rebuildTeams_(sessionCode, cycleKey, optNow) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode);
    if (!item) return err_('SCHEDULE_CONFIG_ERROR', 'Unknown session: ' + sessionCode);
    if (!item.win.ok) return err_('SCHEDULE_CONFIG_ERROR', item.win.error);
    const ck = cycleKey || item.win.cycleKey;
    const profiles = loadProfiles_(true);
    const regs = readRegistrations_(ss);
    reconcileAndRebuildInternal_(ss, regs, item.rule, item.win, ck, now, profiles.ok ? profiles : null, 'REBUILD');
    invalidatePayloadCache_();
    flushSafely_();
    return { ok: true, sessionCode: item.rule.sessionCode, cycleKey: ck };
  } finally {
    lock.releaseLock();
  }
}

function rebuildAllCurrentTeams_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const now = Date.now();
  const done = [];
  loadSessions_(ss, now).forEach(function (s) {
    if (s.rule.enabled && s.win.ok) {
      const res = rebuildTeams_(s.rule.sessionCode, s.win.cycleKey, now);
      if (res.ok) done.push(s.win.cycleKey);
    }
  });
  alertOrLog_('Rebuilt: ' + (done.join(', ') || '(none)'), 'Rebuild Teams');
}

// ============================================================================
// ADMIN CONSOLE API (PIN-GATED TEAM SPLIT & SCHEDULE_RULES MANAGEMENT)
// ============================================================================

function serializeRuleValue_(v) {
  if (v instanceof Date || Object.prototype.toString.call(v) === '[object Date]') {
    const p = getZonedParts_(v.getTime(), APP.TIME_ZONE);
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return p.year + '-' + pad(p.month) + '-' + pad(p.day) + ' ' + pad(p.hour) + ':' + pad(p.minute);
  }
  return String(v == null ? '' : v).trim();
}

function buildAdminDataInternal_(ss, sessionCode, now) {
  if (!ss.getSheetByName(APP.SHEETS.SCHEDULE) || !ss.getSheetByName(APP.SHEETS.REG) || !ss.getSheetByName(APP.SHEETS.BOARD)) {
    setupInternal_(ss);
  }
  const sessions = loadSessions_(ss, now);
  let item = chooseSession_(sessions, sessionCode, now);
  if (!item && sessions.length) {
    item = findSession_(sessions, sessionCode) || sessions[0];
  }

  const scheduleRules = readScheduleRules_(ss).map(function (r) {
    const w = computeCycleWindow(r, now, APP.TIME_ZONE);
    return {
      sessionCode: r.sessionCode,
      sessionTitle: r.sessionTitle,
      enabled: Boolean(r.enabled),
      location: r.location,
      clearRule: serializeRuleValue_(r.clearRule),
      openRule: serializeRuleValue_(r.openRule),
      closeRule: serializeRuleValue_(r.closeRule),
      eventRule: serializeRuleValue_(r.eventRule),
      minTeamPlayers: r.minTeamPlayers,
      playersPerTeam: isNaN(r.playersPerTeam) ? 12 : r.playersPerTeam,
      teamCountThreshold: r.teamCountThreshold,
      defaultTeamCount: r.defaultTeamCount,
      teamGenerationDelayMinutes: r.teamGenerationDelayMinutes,
      rosterFreezeHours: r.rosterFreezeHours,
      computedState: w.ok ? w.state : 'ERROR',
      computedCycleKey: w.ok ? w.cycleKey : '',
      computedEventDisplay: w.ok ? w.eventDisplay : w.error,
      computedFreezeDisplay: w.ok ? w.freezeDisplay : '',
    };
  });

  if (!item || !item.win.ok) {
    return {
      ok: true,
      env: getEnvName_(),
      hasActiveSession: false,
      pageData: null,
      activePlayers: [],
      waitlistPlayers: [],
      rawManualTeams: '',
      scheduleRules: scheduleRules,
    };
  }

  const boardState = ensureBoardUpToDate_(ss, item, now);
  const regs = (boardState && boardState.regs) || readRegistrations_(ss);
  const rawManualTeams = String(
    (boardState ? boardState.manualText : readManualTeams_(ss, item.win.cycleKey, item.rule.sessionCode)) || ''
  );
  const pageData = buildPayload_(
    ss,
    sessions,
    item,
    now,
    regs,
    rawManualTeams,
    boardState ? boardState.finalStatus : undefined
  );

  const cycleRows = regs.rows.filter(function (r) {
    return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode;
  });
  const activePlayers = cycleRows
    .filter(function (r) { return r.v.Status === 'ACTIVE'; })
    .map(toPlayerObj_)
    .sort(comparePlayerFirst_)
    .map(function (p, i) {
      return {
        order: i + 1,
        name: p.name,
        email: p.email,
        skill: p.skill,
        position: p.position,
        ageGroup: p.ageGroup,
      };
    });

  const waitlistPlayers = cycleRows
    .filter(function (r) { return r.v.Status === 'WAITLIST'; })
    .map(toPlayerObj_)
    .sort(comparePlayerWaitlist_)
    .map(function (p, i) {
      return {
        order: i + 1,
        name: p.name,
        email: p.email,
        skill: p.skill,
        position: p.position,
        ageGroup: p.ageGroup,
      };
    });

  const finalStatus = boardState && boardState.finalStatus !== undefined
    ? boardState.finalStatus
    : readBoardFinalStatus_(ss, item.win.cycleKey, item.rule.sessionCode);
  const rosterPhase = getRosterPhase(item.win, item.rule, finalStatus, now);
  const auditLog = readAuditLog_(ss, item.win.cycleKey, item.rule.sessionCode, 100);
  const noShowEmails = [];
  auditLog.forEach(function (ev) {
    if (ev.eventType === 'NO_SHOW_RECORDED' && ev.email && noShowEmails.indexOf(ev.email) === -1) {
      noShowEmails.push(ev.email);
    }
  });
  return {
    ok: true,
    env: getEnvName_(),
    hasActiveSession: true,
    lateCancelPhase: getLateCancellationPhase(item.win, now),
    finalStatus: finalStatus,
    rosterPhase: rosterPhase,
    isFrozen: isRosterFrozen_(item.win, item.rule, now),
    pageData: pageData,
    activePlayers: activePlayers,
    waitlistPlayers: waitlistPlayers,
    rawManualTeams: rawManualTeams,
    scheduleRules: scheduleRules,
    auditLog: auditLog,
    noShowEmails: noShowEmails,
  };
}

function getAdminData(pin, sessionCode, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    return buildAdminDataInternal_(ss, String(sessionCode || ''), now);
  } catch (e) {
    logError_('getAdminData', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', 'Unable to load admin data.');
  }
}

/**
 * Explicit administrator save/clear of Manual_Teams from the Admin Web App.
 * Note: Automatic system rebuilds still NEVER touch Manual_Teams (§10.5).
 */
function adminSaveManualTeams(pin, sessionCode, manualText, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    if (isRosterFrozen_(item.win, item.rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'ADMIN', details: 'adminSaveManualTeams blocked after freeze',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + item.win.rosterFreezeHours + ' hour(s) before kickoff. Manual team edits are locked.');
    }

    const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
    const map = headerMap_(sheet);
    if (!map.Cycle_Key || !map.Session_Code || !map.Manual_Teams) {
      return err_('TEAM_BOARD_ERROR', 'Team_Board headers missing.');
    }

    let row = findBoardRow_(sheet, map, item.win.cycleKey, item.rule.sessionCode);
    if (row === -1) {
      ensureBoardUpToDate_(ss, item, now, true);
      row = findBoardRow_(sheet, map, item.win.cycleKey, item.rule.sessionCode);
      if (row === -1) {
        row = Math.max(sheet.getLastRow() + 1, 2);
        sheet.getRange(row, map.Cycle_Key).setValue(item.win.cycleKey);
        sheet.getRange(row, map.Session_Code).setValue(item.rule.sessionCode);
      }
    }

    const cleaned = String(manualText == null ? '' : manualText).replace(/\r\n/g, '\n').trim();
    sheet.getRange(row, map.Manual_Teams).setValue(cleaned);
    if (!cleaned) {
      writeBoardFinalStatus_(ss, item.win.cycleKey, item.rule.sessionCode, '');
    }
    const auditRes = appendAuditLog_(ss, {
      nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
      eventType: 'MANUAL_TEAMS_UPDATED', actorRole: 'ADMIN',
      details: cleaned ? 'Saved manual team override' : 'Cleared manual team override',
    });
    invalidatePayloadCache_();
    flushSafely_();
    if (!auditRes.ok) {
      return err_('AUDIT_LOG_WRITE_FAILED', 'Manual teams saved, but Audit_Log write failed: ' + auditRes.error);
    }

    return buildAdminDataInternal_(ss, item.rule.sessionCode, now);
  } catch (e) {
    logError_('adminSaveManualTeams', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to save manual teams.');
  } finally {
    lock.releaseLock();
  }
}

/**
 * Marks current teams (Manual_Teams if valid, otherwise current Auto_Teams snapshot) as FINALIZED,
 * opening the pre-freeze Vacancy Claiming window for existing WAITLIST players (FCFS).
 */
function adminFinalizeTeams(pin, sessionCode, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    if (isRosterFrozen_(item.win, item.rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'ADMIN', details: 'adminFinalizeTeams blocked after freeze',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + item.win.rosterFreezeHours + ' hour(s) before kickoff.');
    }

    const regs = readRegistrations_(ss);
    const cycleRows = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode;
    });
    const active = cycleRows.filter(function (r) { return r.v.Status === 'ACTIVE'; }).map(toPlayerObj_).sort(comparePlayerFirst_);
    const waitlist = cycleRows.filter(function (r) { return r.v.Status === 'WAITLIST'; }).map(toPlayerObj_).sort(comparePlayerWaitlist_);
    const rawManual = readManualTeams_(ss, item.win.cycleKey, item.rule.sessionCode);
    const frozenTeams = getCurrentFrozenTeams_(rawManual, active, waitlist, item.rule, item.win, now);
    if (!frozenTeams || !frozenTeams.length) {
      return err_('NO_TEAMS', 'Cannot finalize teams: no grouped teams available yet.');
    }

    writeBoardManualColumn_(ss, item.win.cycleKey, item.rule.sessionCode, serializeTeamsToManualText_(frozenTeams));
    writeBoardFinalStatus_(ss, item.win.cycleKey, item.rule.sessionCode, 'FINALIZED');
    appendAuditLog_(ss, {
      nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
      eventType: 'TEAMS_FINALIZED', actorRole: 'ADMIN',
      newStatus: 'FINALIZED', details: 'Finalized ' + frozenTeams.length + ' teams (' + active.length + ' ACTIVE, ' + waitlist.length + ' WAITLIST)',
    });
    invalidatePayloadCache_();
    flushSafely_();
    return buildAdminDataInternal_(ss, item.rule.sessionCode, now);
  } catch (e) {
    logError_('adminFinalizeTeams', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to finalize teams.');
  } finally {
    lock.releaseLock();
  }
}

function adminRebuildTeams(pin, sessionCode, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const now = nowMs_(optNow);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    if (isRosterFrozen_(item.win, item.rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'ADMIN', details: 'adminRebuildTeams blocked after freeze',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + item.win.rosterFreezeHours + ' hour(s) before kickoff.');
    }
    const profiles = loadProfiles_(true);
    const regs = readRegistrations_(ss);
    reconcileAndRebuildInternal_(ss, regs, item.rule, item.win, item.win.cycleKey, now, profiles.ok ? profiles : null, 'REBUILD');
    invalidatePayloadCache_();
    flushSafely_();
    return buildAdminDataInternal_(ss, item.rule.sessionCode, now);
  } catch (e) {
    logError_('adminRebuildTeams', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to rebuild teams.');
  } finally {
    lock.releaseLock();
  }
}

function adminSaveScheduleRule(pin, ruleInput, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const input = ruleInput || {};
  const code = String(input.sessionCode || '').trim().toUpperCase().replace(/\s+/g, '_');
  if (!/^[A-Z0-9_]{2,32}$/.test(code)) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Session_Code must be 2–32 letters, numbers, or underscores (e.g., SAT_AM or THU_SPECIAL).');
  }

  const title = String(input.sessionTitle || code).trim();
  const enabled = Boolean(input.enabled);
  const location = String(input.location || 'TBD').trim();
  const clearRule = String(input.clearRule || '').trim();
  const openRule = String(input.openRule || '').trim();
  const closeRule = String(input.closeRule || '').trim();
  const eventRule = String(input.eventRule || '').trim();
  const minTeamPlayers = parseInt(input.minTeamPlayers, 10);
  const playersPerTeam = parseInt(input.playersPerTeam, 10);
  const teamCountThreshold = parseInt(input.teamCountThreshold, 10);
  const defaultTeamCount = parseInt(input.defaultTeamCount, 10) === 4 ? 4 : 2;
  const delayMinutes = Number(input.teamGenerationDelayMinutes);

  if (!Number.isInteger(minTeamPlayers) || minTeamPlayers < 2) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Min_Team_Players must be an integer >= 2.');
  }
  if (!Number.isInteger(playersPerTeam) || playersPerTeam < 1) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Players_Per_Team must be an integer >= 1.');
  }
  if (!Number.isInteger(teamCountThreshold) || teamCountThreshold < 4) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Team_Count_Threshold must be an integer >= 4.');
  }
  const rosterFreezeHours =
    input.rosterFreezeHours === '' || input.rosterFreezeHours === undefined || input.rosterFreezeHours === null
      ? APP.DEFAULT_ROSTER_FREEZE_HOURS
      : Number(input.rosterFreezeHours);

  if (!isFinite(delayMinutes) || delayMinutes < 0) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Team_Generation_Delay_Minutes must be >= 0.');
  }
  if (!isFinite(rosterFreezeHours) || rosterFreezeHours < 0) {
    return err_('SCHEDULE_CONFIG_ERROR', 'Roster_Freeze_Hours must be >= 0.');
  }

  const candidateRule = {
    sessionCode: code,
    sessionTitle: title,
    enabled: enabled,
    location: location,
    clearRule: clearRule,
    openRule: openRule,
    closeRule: closeRule,
    eventRule: eventRule,
    minTeamPlayers: minTeamPlayers,
    playersPerTeam: playersPerTeam,
    teamCountThreshold: teamCountThreshold,
    defaultTeamCount: defaultTeamCount,
    teamGenerationDelayMinutes: delayMinutes,
    rosterFreezeHours: rosterFreezeHours,
  };

  const now = nowMs_(optNow);
  const winCheck = computeCycleWindow(candidateRule, now, APP.TIME_ZONE);
  if (!winCheck.ok) {
    return err_('SCHEDULE_CONFIG_ERROR', winCheck.error);
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss.getSheetByName(APP.SHEETS.SCHEDULE)) setupInternal_(ss);
    const sheet = ss.getSheetByName(APP.SHEETS.SCHEDULE);
    const map = headerMap_(sheet);
    const last = sheet.getLastRow();
    let targetRow = -1;

    if (last >= 2 && map.Session_Code) {
      const codes = sheet.getRange(2, map.Session_Code, last - 1, 1).getValues();
      for (let i = 0; i < codes.length; i++) {
        if (String(codes[i][0] || '').trim().toUpperCase() === code) {
          targetRow = i + 2;
          break;
        }
      }
    }
    if (targetRow === -1) {
      targetRow = Math.max(last + 1, 2);
    }

    const rowValues = [
      code,
      title,
      enabled,
      location,
      clearRule,
      openRule,
      closeRule,
      eventRule,
      minTeamPlayers,
      playersPerTeam,
      teamCountThreshold,
      defaultTeamCount,
      delayMinutes,
      rosterFreezeHours,
    ];
    if (!map.Roster_Freeze_Hours) {
      sheet.getRange(1, 14).setValue('Roster_Freeze_Hours');
    }
    sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
    sheet.getRange(targetRow, 5, 1, 4).setNumberFormat('@');
    sheet.getRange(targetRow, 3, 1, 1).insertCheckboxes();

    if (enabled && winCheck.ok && !isRosterFrozen_(winCheck, candidateRule, now)) {
      const profiles = loadProfiles_(true);
      const regs = readRegistrations_(ss);
      reconcileAndRebuildInternal_(ss, regs, candidateRule, winCheck, winCheck.cycleKey, now, profiles.ok ? profiles : null, 'REBUILD');
    }
    appendAuditLog_(ss, {
      nowMs: now, cycleKey: winCheck.cycleKey, sessionCode: code,
      eventType: 'SCHEDULE_RULE_UPDATED', actorRole: 'ADMIN',
      details: 'Saved schedule rule (enabled=' + enabled + ', freeze=' + rosterFreezeHours + 'h)',
    });
    invalidatePayloadCache_();
    flushSafely_();

    return buildAdminDataInternal_(ss, code, now);
  } catch (e) {
    logError_('adminSaveScheduleRule', 'SERVER_ERROR', code, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to save schedule rule.');
  } finally {
    lock.releaseLock();
  }
}

function adminChangePin(currentPin, newPin) {
  const authErr = requireAdminPin_(currentPin, 'Current admin passcode is incorrect.');
  if (authErr) return authErr;
  const cleanNew = String(newPin == null ? '' : newPin).trim();
  if (cleanNew.length < 4) {
    return err_('INVALID_INPUT', 'New passcode must be at least 4 characters.');
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    PropertiesService.getScriptProperties().setProperties({ ADMIN_PIN: cleanNew }, false);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      if (ss) {
        appendAuditLog_(ss, {
          nowMs: Date.now(), cycleKey: '', sessionCode: '',
          eventType: 'ADMIN_PIN_CHANGED', actorRole: 'ADMIN',
          details: 'Admin passcode rotated via Admin Console',
        });
        flushSafely_();
      }
    } catch (_) {}
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Last-minute admin drop: cancels an ACTIVE/WAITLIST player, triggers FIFO
 * promotion of W1 -> ACTIVE, and returns refreshed admin state.
 */
function adminDropPlayer(pin, sessionCode, rawEmail, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Invalid player email.');
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    if (isRosterFrozen_(item.win, item.rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'ADMIN', targetEmail: email,
        details: 'adminDropPlayer blocked after freeze',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + item.win.rosterFreezeHours + ' hour(s) before kickoff.');
    }

    const regs = readRegistrations_(ss);
    const matches = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode && r.v.Email === email;
    });
    if (!matches.length || matches[0].v.Status === 'CANCELLED') {
      return err_('NOT_REGISTERED', 'Player is not currently signed up.');
    }

    const latePhase = getLateCancellationPhase(item.win, now);
    const finalStatus = readBoardFinalStatus_(ss, item.win.cycleKey, item.rule.sessionCode);
    const wasActive = matches[0].v.Status === 'ACTIVE';
    const prevStatus = matches[0].v.Status;

    if ((latePhase !== 'NORMAL' || finalStatus === 'FINALIZED') && wasActive) {
      // Closed or Finalized: freeze existing teams, release the dropped spot as [VACANT] (if finalized)
      // or remove without reshuffling, and do NOT auto-pull from waitlist.
      const cycleRowsBefore = regs.rows.filter(function (r) {
        return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode;
      });
      const activeBefore = cycleRowsBefore
        .filter(function (r) { return r.v.Status === 'ACTIVE'; })
        .map(toPlayerObj_)
        .sort(comparePlayerFirst_);
      const waitlistBefore = cycleRowsBefore
        .filter(function (r) { return r.v.Status === 'WAITLIST'; })
        .map(toPlayerObj_)
        .sort(comparePlayerWaitlist_);
      const rawManual = readManualTeams_(ss, item.win.cycleKey, item.rule.sessionCode);
      const frozenTeams = getCurrentFrozenTeams_(rawManual, activeBefore, waitlistBefore, item.rule, item.win, now);

      updateRegRow_(regs, matches[0], {
        Status: 'CANCELLED',
        Queue_Entered_At: '',
        Updated_At: new Date(now),
      });

      if (finalStatus === 'FINALIZED' && rawManual) {
        const updatedManual = replacePlayerWithVacantInManualText_(rawManual, email);
        writeBoardManualColumn_(ss, item.win.cycleKey, item.rule.sessionCode, updatedManual);
        appendAuditLog_(ss, {
          nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
          eventType: 'VACANCY_OPENED', actorRole: 'ADMIN',
          playerId: matches[0].v.Player_ID, targetEmail: email, targetName: matches[0].v.Preferred_Name,
          prevStatus: prevStatus, newStatus: 'CANCELLED', details: 'Admin drop opened [VACANT] slot on finalized team',
        });
      } else if (frozenTeams && frozenTeams.length) {
        const result = assignLateReplacements(frozenTeams, [email], []);
        writeBoardManualColumn_(ss, item.win.cycleKey, item.rule.sessionCode, serializeTeamsToManualText_(result.teams));
      }
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ADMIN_DROP', actorRole: 'ADMIN',
        playerId: matches[0].v.Player_ID, targetEmail: email, targetName: matches[0].v.Preferred_Name,
        prevStatus: prevStatus, newStatus: 'CANCELLED', details: 'Dropped in frozen/finalized mode',
      });
      const activeAfter = activeBefore.filter(function (p) { return p.email !== email; });
      const autoAfter = evaluateAutoTeams(activeAfter, waitlistBefore, item.rule, item.win, now);
      writeBoardAutoColumns_(
        ss,
        item.win.cycleKey,
        item.rule.sessionCode,
        formatAllPlayersText_(activeAfter, waitlistBefore),
        formatAutoTeamsText_(autoAfter)
      );
      invalidatePayloadCache_();
      flushSafely_();
      const adminOut = buildAdminDataInternal_(ss, item.rule.sessionCode, now);
      adminOut.lateCancelMode = true;
      return adminOut;
    }

    updateRegRow_(regs, matches[0], {
      Status: 'CANCELLED',
      Queue_Entered_At: '',
      Updated_At: new Date(now),
    });
    appendAuditLog_(ss, {
      nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
      eventType: 'ADMIN_DROP', actorRole: 'ADMIN',
      playerId: matches[0].v.Player_ID, targetEmail: email, targetName: matches[0].v.Preferred_Name,
      prevStatus: prevStatus, newStatus: 'CANCELLED', details: 'Dropped during OPEN window',
    });

    const profiles = loadProfiles_(true);
    reconcileAndRebuildInternal_(
      ss,
      regs,
      item.rule,
      item.win,
      item.win.cycleKey,
      now,
      profiles.ok ? profiles : null,
      'ADMIN_DROP'
    );
    flushSafely_();
    return buildAdminDataInternal_(ss, item.rule.sessionCode, now);
  } catch (e) {
    logError_('adminDropPlayer', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to drop player.');
  } finally {
    lock.releaseLock();
  }
}

/**
 * Final-Hour Frozen-Roster In-Place Replacement (Single or Batch, 2 or 4 Teams).
 * Drops 0+ ACTIVE players and places 0+ WhatsApp-confirmed WAITLIST players into open team slots
 * using optimal GK/Skill/Position/Age balance WITHOUT moving any existing players.
 * Saves the updated teams to Manual_Teams as the authoritative final roster.
 */
function adminLateCancelReplace(pin, sessionCode, rawDroppedEmails, rawConfirmedWaitlistEmails, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    if (isRosterFrozen_(item.win, item.rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'ADMIN',
        details: 'adminLateCancelReplace blocked after freeze',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + item.win.rosterFreezeHours + ' hour(s) before kickoff.');
    }

    const latePhase = getLateCancellationPhase(item.win, now);
    if (latePhase === 'POST_KICKOFF' && Array.isArray(rawConfirmedWaitlistEmails) && rawConfirmedWaitlistEmails.length > 0) {
      return err_('POST_KICKOFF', 'Match has already started. Only cancellations may be recorded.');
    }

    const droppedSet = {};
    const droppedList = [];
    (Array.isArray(rawDroppedEmails) ? rawDroppedEmails : []).forEach(function (em) {
      const norm = normalizeEmail(em);
      if (isValidEmail(norm) && !droppedSet[norm]) {
        droppedSet[norm] = true;
        droppedList.push(norm);
      }
    });

    const confirmedSet = {};
    const confirmedEmailList = [];
    (Array.isArray(rawConfirmedWaitlistEmails) ? rawConfirmedWaitlistEmails : []).forEach(function (em) {
      const norm = normalizeEmail(em);
      if (isValidEmail(norm) && !confirmedSet[norm]) {
        confirmedSet[norm] = true;
        confirmedEmailList.push(norm);
      }
    });

    if (!droppedList.length && !confirmedEmailList.length) {
      return err_('INVALID_INPUT', 'Select at least one player to drop or one waitlist volunteer to sub in.');
    }

    const regs = readRegistrations_(ss);
    const cycleRows = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode;
    });

    const activeBefore = cycleRows
      .filter(function (r) { return r.v.Status === 'ACTIVE'; })
      .map(toPlayerObj_)
      .sort(comparePlayerFirst_);
    const waitlistBefore = cycleRows
      .filter(function (r) { return r.v.Status === 'WAITLIST'; })
      .map(toPlayerObj_)
      .sort(comparePlayerWaitlist_);

    const rawManual = readManualTeams_(ss, item.win.cycleKey, item.rule.sessionCode);
    const frozenTeams = getCurrentFrozenTeams_(rawManual, activeBefore, waitlistBefore, item.rule, item.win, now);
    if (!frozenTeams || !frozenTeams.length) {
      return err_('NO_TEAMS', 'No existing team split found to update in place.');
    }

    // Preserve FIFO order for selected waitlist volunteers
    const waitlistOrderByEmail = {};
    waitlistBefore.forEach(function (w, idx) {
      waitlistOrderByEmail[w.email] = idx + 1;
    });
    const confirmedPlayers = waitlistBefore
      .filter(function (w) { return Boolean(confirmedSet[w.email]); })
      .map(function (w) {
        return Object.assign({}, w, { waitlistOrder: waitlistOrderByEmail[w.email] });
      });

    const replacementResult = assignLateReplacements(frozenTeams, droppedList, confirmedPlayers);
    const nowDate = new Date(now);

    // Apply cancellations
    cycleRows.forEach(function (r) {
      if (droppedSet[r.v.Email] && r.v.Status === 'ACTIVE') {
        updateRegRow_(regs, r, {
          Status: 'CANCELLED',
          Queue_Entered_At: '',
          Updated_At: nowDate,
        }, true);
      }
    });

    // Promote only the placed waitlist volunteers
    const placedEmailSet = {};
    replacementResult.replacements.forEach(function (rep) {
      if (rep.addedEmail) placedEmailSet[rep.addedEmail] = true;
    });
    cycleRows.forEach(function (r) {
      if (placedEmailSet[r.v.Email] && r.v.Status === 'WAITLIST') {
        updateRegRow_(regs, r, {
          Status: 'ACTIVE',
          Queue_Entered_At: '',
          Updated_At: nowDate,
        }, true);
      }
    });

    flushRegistrationsBatch_(regs);

    // Save frozen updated teams to Manual_Teams (authoritative) and refresh All_Players/Auto_Teams
    writeBoardManualColumn_(ss, item.win.cycleKey, item.rule.sessionCode, serializeTeamsToManualText_(replacementResult.teams));

    const finalActive = cycleRows
      .filter(function (r) { return r.v.Status === 'ACTIVE'; })
      .map(toPlayerObj_)
      .sort(comparePlayerFirst_);
    const finalWaitlist = cycleRows
      .filter(function (r) { return r.v.Status === 'WAITLIST'; })
      .map(toPlayerObj_)
      .sort(comparePlayerWaitlist_);
    const autoAfter = evaluateAutoTeams(finalActive, finalWaitlist, item.rule, item.win, now);
    writeBoardAutoColumns_(
      ss,
      item.win.cycleKey,
      item.rule.sessionCode,
      formatAllPlayersText_(finalActive, finalWaitlist),
      formatAutoTeamsText_(autoAfter)
    );
    appendAuditLog_(ss, {
      nowMs: now, cycleKey: item.win.cycleKey, sessionCode: item.rule.sessionCode,
      eventType: 'LATE_REPLACEMENT_APPLIED', actorRole: 'ADMIN',
      details: replacementResult.summaryText || ('Drops: ' + droppedList.length + ', Subs: ' + replacementResult.replacements.length),
    });
    invalidatePayloadCache_();
    flushSafely_();

    const adminOut = buildAdminDataInternal_(ss, item.rule.sessionCode, now);
    adminOut.lateReplaceResult = replacementResult;
    return adminOut;
  } catch (e) {
    logError_('adminLateCancelReplace', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to apply late-cancellation replacements.');
  } finally {
    lock.releaseLock();
  }
}

/**
 * Inline Skill_Level_Audit update (1-5 or blank to clear) in Player Database Master.
 */
function adminUpdateSkillAudit(pin, rawEmail, rawSkillAudit, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Invalid player email.');
  }
  const cleanVal = String(rawSkillAudit == null ? '' : rawSkillAudit).trim();
  let auditNum = '';
  if (cleanVal !== '') {
    const n = parseInt(cleanVal, 10);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return err_('INVALID_INPUT', 'Skill_Level_Audit must be an integer 1–5 (or blank to clear).');
    }
    auditNum = n;
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const frozenSession = sessions.filter(function (s) {
      return s && s.rule && s.rule.enabled && s.win && s.win.ok && isRosterFrozen_(s.win, s.rule, now) && now < s.win.tEvent;
    })[0];
    if (frozenSession) {
      appendAuditLog_(ss, {
        nowMs: now,
        cycleKey: frozenSession.win.cycleKey,
        sessionCode: frozenSession.rule.sessionCode,
        eventType: 'ROSTER_FROZEN_REJECTED',
        actorRole: 'ADMIN',
        targetEmail: email,
        details: 'Blocked adminUpdateSkillAudit inside Roster Freeze window',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen before kickoff; skill audit updates that alter the active roster are locked.');
    }

    const profileSheetId = getProfileSheetId_();
    if (!profileSheetId) {
      return err_('ENV_NOT_CONFIGURED', 'Environment is not configured (PROFILE_SHEET_ID is missing).');
    }
    const book = SpreadsheetApp.openById(profileSheetId);
    const sheet = book.getSheetByName('Profiles') || book.getSheets()[0];
    if (!sheet || sheet.getLastRow() < 2) {
      return err_('PROFILE_NOT_FOUND', 'Profiles sheet is empty.');
    }
    const map = headerMap_(sheet);
    if (!map.Email || !map.Skill_Level_Audit) {
      return err_('PROFILE_SOURCE_UNAVAILABLE', 'Profiles sheet is missing Email or Skill_Level_Audit column.');
    }
    const last = sheet.getLastRow();
    const emails = sheet.getRange(2, map.Email, last - 1, 1).getValues();
    let updated = 0;
    for (let i = 0; i < emails.length; i++) {
      if (normalizeEmail(emails[i][0]) === email) {
        sheet.getRange(i + 2, map.Skill_Level_Audit).setValue(auditNum);
        updated++;
      }
    }
    if (!updated) {
      return err_('PROFILE_NOT_FOUND', 'Player not found in Profiles.');
    }
    resetProfileCacheForTests_();
    try {
      if (typeof CacheService !== 'undefined') {
        CacheService.getScriptCache().remove(PROFILE_CACHE_KEY_);
      }
    } catch (_) {}

    const profiles = loadProfiles_(true);
    const regs = readRegistrations_(ss);
    sessions.forEach(function (s) {
      if (s && s.rule && s.rule.enabled && s.win && s.win.ok && !isRosterFrozen_(s.win, s.rule, now)) {
        reconcileAndRebuildInternal_(
          ss,
          regs,
          s.rule,
          s.win,
          s.win.cycleKey,
          now,
          profiles.ok ? profiles : null,
          'SKILL_AUDIT'
        );
      }
    });
    const activeItem = chooseSession_(sessions, '', now);
    appendAuditLog_(ss, {
      nowMs: now,
      cycleKey: activeItem && activeItem.win && activeItem.win.ok ? activeItem.win.cycleKey : '',
      sessionCode: activeItem && activeItem.rule ? activeItem.rule.sessionCode : '',
      eventType: 'SKILL_AUDIT_UPDATED',
      actorRole: 'ADMIN',
      targetEmail: email,
      newStatus: auditNum === '' ? 'CLEARED' : String(auditNum),
      details: 'Updated Skill_Level_Audit to ' + (auditNum === '' ? '(self)' : auditNum),
    });
    invalidatePayloadCache_();
    flushSafely_();
    return buildAdminDataInternal_(ss, '', now);
  } catch (e) {
    logError_('adminUpdateSkillAudit', 'SERVER_ERROR', '', '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to update Skill_Level_Audit.');
  } finally {
    lock.releaseLock();
  }
}

/**
 * Records a No-Show accountability entry in Audit_Log for an ACTIVE player.
 * Allowed after Roster Freeze / Kickoff without altering the frozen roster.
 * Protected by ScriptLock to serialize concurrent audit appends.
 */
function adminRecordNoShow(pin, sessionCode, rawEmail, rawNote, optNow) {
  const authErr = requireAdminPin_(pin);
  if (authErr) return authErr;
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Invalid player email.');
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'System busy. Please retry.');
  }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Target session is unavailable.');
    }
    const regs = readRegistrations_(ss);
    const match = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === item.win.cycleKey && r.v.Session_Code === item.rule.sessionCode && r.v.Email === email;
    })[0];
    const playerId = match ? match.v.Player_ID : '';
    const playerName = match ? match.v.Preferred_Name : email;
    const prevStatus = match ? match.v.Status : 'NONE';
    const note = String(rawNote || '').trim();
    const auditRes = appendAuditLog_(ss, {
      nowMs: now,
      cycleKey: item.win.cycleKey,
      sessionCode: item.rule.sessionCode,
      eventType: 'NO_SHOW_RECORDED',
      actorRole: 'ADMIN',
      playerId: playerId,
      targetEmail: email,
      targetName: playerName,
      prevStatus: prevStatus,
      newStatus: 'NO_SHOW',
      details: note || 'Marked No-Show by admin',
    });
    if (!auditRes || !auditRes.ok) {
      return err_('AUDIT_LOG_WRITE_FAILED', (auditRes && auditRes.error) || 'Failed to persist No-Show audit record.');
    }
    flushSafely_();
    return buildAdminDataInternal_(ss, item.rule.sessionCode, now);
  } catch (e) {
    logError_('adminRecordNoShow', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to record No-Show.');
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// TRANSACTIONAL REGISTRATION ENGINE (§7, §8, §15)
// ============================================================================

function mutateRegistration_(action, sessionCode, rawEmail, optNow) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Please enter a valid email address.');
  }

  // Resolve read-only Profile_Master outside ScriptLock to avoid holding the lock across external openById() calls.
  const prof = lookupProfile_(email);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'The system is busy. Please retry in a few seconds.');
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode);
    if (!item) return err_('SCHEDULE_CONFIG_ERROR', 'Session not found.');
    if (!item.win.ok) return err_('SCHEDULE_CONFIG_ERROR', item.win.error);

    const rule = item.rule;
    const win = item.win;
    const cycleKey = win.cycleKey;
    const code = rule.sessionCode;

    if (isRosterFrozen_(win, rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: cycleKey, sessionCode: code,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'PLAYER', targetEmail: email,
        details: action + ' blocked after freeze (' + win.freezeDisplay + ')',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + win.rosterFreezeHours + ' hour(s) before kickoff (' + win.freezeDisplay + '). No further changes are allowed.', {
        payload: buildPayload_(ss, sessions, item, now),
      });
    }

    if (win.state === 'PENDING') {
      return err_('REGISTRATION_NOT_OPEN', 'Registration opens at ' + win.openDisplay + '.', {
        payload: buildPayload_(ss, sessions, item, now),
      });
    }

    const finalStatus = readBoardFinalStatus_(ss, cycleKey, code);
    if (win.state !== 'OPEN') {
      // Allow ACTIVE player self-cancellation during VACANCY_OPEN (FINALIZED and before Freeze)
      // to open a [VACANT] slot for existing WAITLIST players to claim FCFS.
      if (action === 'CANCEL' && finalStatus === 'FINALIZED') {
        const regsVac = readRegistrations_(ss);
        const mVac = regsVac.rows.filter(function (r) {
          return r.v.Cycle_Key === cycleKey && r.v.Session_Code === code && r.v.Email === email;
        });
        if (!mVac.length || mVac[0].v.Status !== 'ACTIVE') {
          return err_('NOT_REGISTERED', 'Only currently ACTIVE players can release a finalized team spot.', {
            payload: buildPayload_(ss, sessions, item, now, regsVac),
          });
        }
        const rowVac = mVac[0];
        updateRegRow_(regsVac, rowVac, {
          Status: 'CANCELLED',
          Queue_Entered_At: '',
          Updated_At: new Date(now),
        });
        const rawManualVac = readManualTeams_(ss, cycleKey, code);
        const updatedManualVac = replacePlayerWithVacantInManualText_(rawManualVac, email);
        writeBoardManualColumn_(ss, cycleKey, code, updatedManualVac);

        const cycleRowsVac = regsVac.rows.filter(function (r) {
          return r.v.Cycle_Key === cycleKey && r.v.Session_Code === code;
        });
        const activeVac = cycleRowsVac.filter(function (r) { return r.v.Status === 'ACTIVE'; }).map(toPlayerObj_).sort(comparePlayerFirst_);
        const waitVac = cycleRowsVac.filter(function (r) { return r.v.Status === 'WAITLIST'; }).map(toPlayerObj_).sort(comparePlayerWaitlist_);
        const autoVac = evaluateAutoTeams(activeVac, waitVac, rule, win, now);
        writeBoardAutoColumns_(ss, cycleKey, code, formatAllPlayersText_(activeVac, waitVac), formatAutoTeamsText_(autoVac));

        appendAuditLog_(ss, {
          nowMs: now, cycleKey: cycleKey, sessionCode: code,
          eventType: 'REGISTRATION_CANCELLED', actorRole: 'PLAYER',
          playerId: rowVac.v.Player_ID, targetEmail: email, targetName: rowVac.v.Preferred_Name,
          prevStatus: 'ACTIVE', newStatus: 'CANCELLED', details: 'Self-cancelled after teams finalized',
        });
        appendAuditLog_(ss, {
          nowMs: now, cycleKey: cycleKey, sessionCode: code,
          eventType: 'VACANCY_OPENED', actorRole: 'PLAYER',
          playerId: rowVac.v.Player_ID, targetEmail: email, targetName: rowVac.v.Preferred_Name,
          prevStatus: 'ACTIVE', newStatus: 'VACANT', details: 'Opened [VACANT] slot for waitlist FCFS claim',
        });
        flushSafely_();
        return {
          ok: true,
          action: 'CANCEL',
          registrationStatus: 'SUCCESS',
          teamStatus: 'OK',
          vacancyOpened: true,
          regStatus: 'CANCELLED',
          payload: buildPayload_(ss, sessions, item, now, regsVac, updatedManualVac),
        };
      }
      return err_('REGISTRATION_CLOSED', 'Registration Closed (' + win.closeDisplay + ').', {
        payload: buildPayload_(ss, sessions, item, now),
      });
    }

    if (!prof.ok) {
      return Object.assign(prof, { email: email, profileFormUrl: getProfileFormUrl_() });
    }

    const regs = readRegistrations_(ss);
    const matches = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === cycleKey && r.v.Session_Code === code && r.v.Email === email;
    });
    if (matches.length > 1) {
      logError_('mutateRegistration_', 'DUPLICATE_REGISTRATION_ROWS', code, cycleKey, null);
      return err_('DUPLICATE_REGISTRATION_ROWS', 'Duplicate registration rows detected. Please contact an administrator.');
    }

    const existing = matches[0] || null;
    const nowDate = new Date(now);
    let mutationKind = 'NOOP';

    if (action === 'SUBMIT') {
      const p = prof.profile;
      const currentCycleRows = regs.rows.filter(function (r) {
        return r.v.Cycle_Key === cycleKey && r.v.Session_Code === code;
      });
      const currentEligible = currentCycleRows.filter(function (r) {
        return r.v.Status === 'ACTIVE' || r.v.Status === 'WAITLIST';
      });
      const currentActive = currentCycleRows.filter(function (r) {
        return r.v.Status === 'ACTIVE';
      });

      if (!existing || existing.v.Status === 'CANCELLED') {
        const nextEligibleCount = currentEligible.length + 1;
        const phaseB = isGenerationEligible_(win, rule, now, nextEligibleCount);
        const cap = phaseB ? calculateCapacity(nextEligibleCount, rule).capacity : Infinity;
        const nextStatus = !phaseB || currentActive.length < cap ? 'ACTIVE' : 'WAITLIST';
        // Offset new arrival's Queue_Entered_At past any Phase-A excess ACTIVE rows demoted in the same pass
        const excessActiveCount = phaseB ? Math.max(0, currentActive.length - cap) : 0;
        const queueDate = nextStatus === 'WAITLIST' ? new Date(now + excessActiveCount + 1) : '';

        if (!existing) {
          const newValues = {
            Cycle_Key: cycleKey,
            Session_Code: code,
            Player_ID: p.playerId,
            Email: email,
            Preferred_Name: p.name,
            Age_Group: p.ageGroup,
            Skill_Level: p.effectiveSkill,
            Preferred_Position: p.positions.join(', '),
            Status: nextStatus,
            First_Submitted_At: nowDate,
            Queue_Entered_At: queueDate,
            Updated_At: nowDate,
          };
          appendRow_(regs, newValues);
        } else {
          const prevFirstMs = toEpochMs_(existing.v.First_Submitted_At);
          const reusePatch = {
            Player_ID: p.playerId,
            Preferred_Name: p.name,
            Age_Group: p.ageGroup,
            Skill_Level: p.effectiveSkill,
            Preferred_Position: p.positions.join(', '),
            Status: nextStatus,
            Queue_Entered_At: queueDate,
            Updated_At: nowDate,
          };
          // If the cancelled row predates the current registration window, reset First_Submitted_At
          // so stale pre-open cancellations never jump ahead of fresh open-window registrants.
          if (!prevFirstMs || prevFirstMs < win.tOpen) {
            reusePatch.First_Submitted_At = nowDate;
          }
          updateRegRow_(regs, existing, reusePatch);
        }
        mutationKind = 'SUBMIT';
        appendAuditLog_(ss, {
          nowMs: now, cycleKey: cycleKey, sessionCode: code,
          eventType: nextStatus === 'WAITLIST' ? 'WAITLIST_ADDED' : 'REGISTRATION_CONFIRMED',
          actorRole: 'PLAYER',
          playerId: p.playerId, targetEmail: email, targetName: p.name,
          prevStatus: existing ? existing.v.Status : 'NONE', newStatus: nextStatus,
          details: 'Player submitted registration',
        });
      } else {
        // Already ACTIVE or WAITLIST: idempotent (§7.6)
        mutationKind = 'IDEMPOTENT';
      }
    } else if (action === 'CANCEL') {
      if (existing && (existing.v.Status === 'ACTIVE' || existing.v.Status === 'WAITLIST')) {
        const wasActive = existing.v.Status === 'ACTIVE';
        const prevSt = existing.v.Status;
        updateRegRow_(regs, existing, {
          Status: 'CANCELLED',
          Queue_Entered_At: '',
          Updated_At: nowDate,
        });
        mutationKind = wasActive ? 'CANCEL_ACTIVE' : 'CANCEL_WAITLIST';
        appendAuditLog_(ss, {
          nowMs: now, cycleKey: cycleKey, sessionCode: code,
          eventType: 'REGISTRATION_CANCELLED', actorRole: 'PLAYER',
          playerId: existing.v.Player_ID, targetEmail: email, targetName: existing.v.Preferred_Name,
          prevStatus: prevSt, newStatus: 'CANCELLED',
          details: 'Player cancelled during OPEN window',
        });
      }
    }

    let teamStatus = 'OK';
    let manualText;
    try {
      manualText = reconcileAndRebuildInternal_(ss, regs, rule, win, cycleKey, now, prof.source, mutationKind);
    } catch (e) {
      teamStatus = 'REBUILD_REQUIRED';
      logError_('mutateRegistration_', 'TEAM_BOARD_ERROR', code, cycleKey, e);
    }
    flushSafely_();
    invalidatePayloadCache_();

    return {
      ok: true,
      action: action,
      registrationStatus: 'SUCCESS',
      teamStatus: teamStatus,
      regStatus: getRegStatus_(regs, cycleKey, code, email),
      payload: buildPayload_(ss, sessions, item, now, regs, manualText, finalStatus),
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Reconciles ACTIVE / WAITLIST allocations (FIFO promotion on capacity increase or
 * ACTIVE cancellation; excess ACTIVE demotion on capacity decrease) using the already-loaded
 * `regs` in memory (batching per-row writes) and updates ONLY All_Players and Auto_Teams
 * in Team_Board. Never touches Manual_Teams. Returns the read-only Manual_Teams string.
 */
function reconcileAndRebuildInternal_(ss, regs, rule, win, cycleKey, nowMs, profiles, triggerKind) {
  const nowDate = new Date(nowMs);
  const code = rule.sessionCode;

  // Sync latest Profile_Master fields for non-cancelled rows in this cycle.
  const eligibleRows = [];
  regs.rows.forEach(function (r) {
    if (r.v.Cycle_Key !== cycleKey || r.v.Session_Code !== code) return;
    if (r.v.Status !== 'ACTIVE' && r.v.Status !== 'WAITLIST') return;

    const list = profiles && profiles.byEmail[r.v.Email];
    if (list && list.length === 1 && list[0].valid) {
      const p = list[0];
      const fresh = {
        Player_ID: p.playerId,
        Preferred_Name: p.name,
        Age_Group: p.ageGroup,
        Skill_Level: p.effectiveSkill,
        Preferred_Position: p.positions.join(', '),
      };
      const changed = {};
      Object.keys(fresh).forEach(function (k) {
        if (String(r.v[k]) !== String(fresh[k])) changed[k] = fresh[k];
      });
      if (Object.keys(changed).length) {
        updateRegRow_(regs, r, changed, true);
      }
    }
    eligibleRows.push(r);
  });

  const eligibleCount = eligibleRows.length;
  const phaseB = isGenerationEligible_(win, rule, nowMs, eligibleCount);
  const capInfo = calculateCapacity(eligibleCount, rule);

  if (phaseB) {
    const activeRows = eligibleRows.filter(function (r) {
      return r.v.Status === 'ACTIVE';
    });
    const waitlistRows = eligibleRows.filter(function (r) {
      return r.v.Status === 'WAITLIST';
    });

    // Promote from WAITLIST if ACTIVE < capacity (§8.5, §8.7).
    if (activeRows.length < capInfo.capacity && waitlistRows.length > 0 && triggerKind !== 'CANCEL_WAITLIST') {
      waitlistRows.sort(compareWaitlistFifo_);
      const slots = capInfo.capacity - activeRows.length;
      for (let i = 0; i < Math.min(slots, waitlistRows.length); i++) {
        const w = waitlistRows[i];
        updateRegRow_(regs, w, {
          Status: 'ACTIVE',
          Queue_Entered_At: '',
          Updated_At: nowDate,
        }, true);
        activeRows.push(w);
        appendAuditLog_(ss, {
          nowMs: nowMs, cycleKey: cycleKey, sessionCode: code,
          eventType: 'WAITLIST_PROMOTED', actorRole: 'SYSTEM',
          playerId: w.v.Player_ID, targetEmail: w.v.Email, targetName: w.v.Preferred_Name,
          prevStatus: 'WAITLIST', newStatus: 'ACTIVE',
          details: 'FIFO waitlist auto-promotion (' + triggerKind + ')',
        });
      }
    }

    // Demote excess ACTIVE to WAITLIST if ACTIVE > capacity (§8.8), anchoring to original signup/queue time.
    if (activeRows.length > capInfo.capacity) {
      activeRows.sort(compareFirstSubmitted_);
      const excess = activeRows.slice(capInfo.capacity);
      for (let i = 0; i < excess.length; i++) {
        const ex = excess[i];
        updateRegRow_(regs, ex, {
          Status: 'WAITLIST',
          Queue_Entered_At: ex.v.Queue_Entered_At || ex.v.First_Submitted_At || new Date(nowMs + i),
          Updated_At: nowDate,
        }, true);
      }
    }
  }

  flushRegistrationsBatch_(regs);

  const finalActive = eligibleRows
    .filter(function (r) {
      return r.v.Status === 'ACTIVE';
    })
    .map(toPlayerObj_)
    .sort(comparePlayerFirst_);

  const finalWaitlist = eligibleRows
    .filter(function (r) {
      return r.v.Status === 'WAITLIST';
    })
    .map(toPlayerObj_)
    .sort(comparePlayerWaitlist_);

  const auto = evaluateAutoTeams(finalActive, finalWaitlist, rule, win, nowMs);
  return writeBoardAutoColumns_(
    ss,
    cycleKey,
    code,
    formatAllPlayersText_(finalActive, finalWaitlist),
    formatAutoTeamsText_(auto)
  );
}

// ============================================================================
// PAYLOAD BUILDER (§11, §14.1)
// ============================================================================

function buildPayload_(ss, sessions, item, nowMs, optRegs, optManualText, optFinalStatus) {
  const rule = item.rule;
  const win = item.win;
  const regs = optRegs || readRegistrations_(ss);
  const cycleRows = regs.rows.filter(function (r) {
    return r.v.Cycle_Key === win.cycleKey && r.v.Session_Code === rule.sessionCode;
  });

  const active = cycleRows
    .filter(function (r) {
      return r.v.Status === 'ACTIVE';
    })
    .map(toPlayerObj_)
    .sort(comparePlayerFirst_);

  const waitlist = cycleRows
    .filter(function (r) {
      return r.v.Status === 'WAITLIST';
    })
    .map(toPlayerObj_)
    .sort(comparePlayerWaitlist_);

  const eligibleCount = active.length + waitlist.length;
  const capInfo = calculateCapacity(eligibleCount, rule);
  const auto = evaluateAutoTeams(active, waitlist, rule, win, nowMs);
  const manualCell = optManualText !== undefined ? optManualText : readManualTeams_(ss, win.cycleKey, rule.sessionCode);
  const manual = validateManualTeams(manualCell, active, capInfo.teamCount);
  const finalStatus = optFinalStatus !== undefined ? optFinalStatus : readBoardFinalStatus_(ss, win.cycleKey, rule.sessionCode);
  const rosterPhase = getRosterPhase(win, rule, finalStatus, nowMs);
  const totalVacantSlots = manual.status === 'VALID' ? (manual.totalVacantSlots || 0) : 0;

  const otherSessions = sessions
    .filter(function (s) {
      return s !== item && s.rule.enabled && s.win.ok && s.win.visible;
    })
    .sort(function (a, b) {
      return a.win.tEvent - b.win.tEvent;
    })
    .map(function (s) {
      return {
        sessionCode: s.rule.sessionCode,
        sessionTitle: s.rule.sessionTitle,
        state: s.win.state,
        eventDisplay: s.win.eventDisplay,
      };
    });

  return {
    ok: true,
    env: getEnvName_(),
    profileFormUrl: getProfileFormUrl_(),
    sessionMeta: {
      sessionCode: rule.sessionCode,
      sessionTitle: rule.sessionTitle,
      location: rule.location || 'TBD',
      cycleKey: win.cycleKey,
      state: win.state,
      eventDisplay: win.eventDisplay,
      openDisplay: win.openDisplay,
      closeDisplay: win.closeDisplay,
      generationDisplay: win.generationDisplay,
      freezeDisplay: win.freezeDisplay,
      rosterFreezeHours: win.rosterFreezeHours,
      isFrozen: isRosterFrozen_(win, rule, nowMs),
      finalStatus: finalStatus,
      rosterPhase: rosterPhase,
      vacantSlots: totalVacantSlots,
    },
    otherSessions: otherSessions,
    rosterStats: {
      activeCount: active.length,
      waitlistCount: waitlist.length,
      eligibleCount: eligibleCount,
      minTeamPlayers: rule.minTeamPlayers,
      playersPerTeam: rule.playersPerTeam,
      teamCount: capInfo.teamCount,
      capacity: capInfo.capacity,
      teamCountThreshold: rule.teamCountThreshold,
    },
    allPlayers: {
      active: active.map(function (p, i) {
        return { order: i + 1, name: p.name };
      }),
      waitlist: waitlist.map(function (p, i) {
        return { order: i + 1, name: p.name };
      }),
    },
    autoTeams: publicAutoTeams_(auto),
    manualTeams: publicManualTeams_(manual),
  };
}

function publicAutoTeams_(auto) {
  if (auto.status !== 'GROUPED') {
    return {
      status: auto.status,
      message: auto.message,
      activeCount: auto.activeCount,
      minTeamPlayers: auto.minTeamPlayers,
      waitlist: auto.waitlist.map(function (p, i) {
        return { order: i + 1, name: p.name };
      }),
    };
  }
  return {
    status: 'GROUPED',
    teamCount: auto.teamCount,
    teams: auto.teams.map(publicTeam_),
    waitlist: auto.waitlist.map(function (p, i) {
      return { order: i + 1, name: p.name };
    }),
  };
}

function publicTeam_(t) {
  return {
    name: t.name,
    count: t.count,
    skillTotal: t.skillTotal,
    vacantSlots: t.vacantSlots || 0,
    players: t.players.map(function (p) {
      return p.name;
    }),
  };
}

function publicManualTeams_(m) {
  if (m.status === 'VALID') {
    return { status: 'VALID', totalVacantSlots: m.totalVacantSlots || 0, teams: m.teams.map(publicTeam_) };
  }
  if (m.status === 'NEEDS_REVIEW') {
    return { status: 'NEEDS_REVIEW', code: m.code, issues: m.issues, text: m.sanitizedText };
  }
  return { status: 'EMPTY' };
}

function publicProfile_(p) {
  return {
    playerId: p.playerId,
    name: p.name,
    skillLevel: p.effectiveSkill,
    ageGroup: APP.AGE_DISPLAY[p.ageGroup] || p.ageGroup,
    position: p.positions
      .map(function (c) {
        return APP.POSITION_DISPLAY[c] || c;
      })
      .join(', '),
  };
}

// ============================================================================
// PURE BUSINESS LOGIC: CAPACITY, TEAM GENERATION, PROFILE PARSING, MANUAL CHECK
// ============================================================================

function normalizeEmail(raw) {
  return String(raw == null ? '' : raw).trim().toLowerCase();
}

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(raw));
}

function normalizeAgeGroup(raw) {
  const s = String(raw == null ? '' : raw).trim().toUpperCase().replace(/\s+/g, '');
  if (s === 'UNDER_30' || /^UNDER30$/.test(s)) return 'UNDER_30';
  if (s === '30_39' || /^30[-–—]39$/.test(s)) return '30_39';
  if (s === '40_PLUS' || s === '40+') return '40_PLUS';
  return '';
}

function normalizePositions(raw) {
  const lookup = {
    FORWARDSTRIKER: 'FORWARD_STRIKER', FORWARD: 'FORWARD_STRIKER', STRIKER: 'FORWARD_STRIKER',
    MIDFIELD: 'MIDFIELD', MIDFIELDER: 'MIDFIELD',
    DEFENSE: 'DEFENSE', DEFENCE: 'DEFENSE', DEFENDER: 'DEFENSE',
    GOALKEEPER: 'GOALKEEPER', GK: 'GOALKEEPER', KEEPER: 'GOALKEEPER',
    ANYFLEXIBLE: 'ANY_FLEXIBLE', ANY: 'ANY_FLEXIBLE', FLEXIBLE: 'ANY_FLEXIBLE',
  };
  const tokens = String(raw == null ? '' : raw)
    .split(/[,;\n]/)
    .map(function (t) {
      return t.trim();
    })
    .filter(Boolean);
  const codes = [];
  for (let i = 0; i < tokens.length; i++) {
    const code = lookup[tokens[i].toUpperCase().replace(/[^A-Z]/g, '')];
    if (!code) return { ok: false, codes: [] };
    if (codes.indexOf(code) === -1) codes.push(code);
  }
  return { ok: codes.length > 0, codes: codes };
}

/** §8.2 & §8.3: Dynamic Team_Count (2 or 4, never 3) and Capacity = Team_Count * Players_Per_Team */
function calculateCapacity(eligibleCount, rule) {
  const threshold = rule.teamCountThreshold || 40;
  const defaultTeams = rule.defaultTeamCount === 4 ? 4 : 2;
  const teamCount = eligibleCount >= threshold ? 4 : defaultTeams;
  return {
    teamCount: teamCount,
    capacity: teamCount * rule.playersPerTeam,
  };
}

/** §8.1 & §9.1: Generation trigger requires BOTH delay elapsed AND eligible >= Min_Team_Players */
function isGenerationEligible_(win, rule, nowMs, eligibleCount) {
  return nowMs >= win.tGeneration && eligibleCount >= rule.minTeamPlayers;
}

/** §9.1–§9.6: Evaluate eligibility & run deterministic Snake Draft (2 or 4 teams). */
function evaluateAutoTeams(activePlayers, waitlistPlayers, rule, win, nowMs) {
  const active = activePlayers || [];
  const waitlist = waitlistPlayers || [];
  const eligibleCount = active.length + waitlist.length;

  if (win.state === 'CLOSED' && active.length < rule.minTeamPlayers) {
    return {
      status: 'INSUFFICIENT_CLOSED',
      message: 'Insufficient players. Awaiting administrator decision.',
      activeCount: active.length,
      minTeamPlayers: rule.minTeamPlayers,
      waitlist: waitlist,
    };
  }

  if (nowMs < win.tGeneration) {
    return {
      status: 'BEFORE_GENERATION_TIME',
      message: 'Automatic team generation starts at ' + win.generationDisplay + '.',
      activeCount: active.length,
      minTeamPlayers: rule.minTeamPlayers,
      waitlist: waitlist,
    };
  }

  if (active.length < rule.minTeamPlayers) {
    return {
      status: 'INSUFFICIENT_OPEN',
      message: 'Insufficient players for automatic team generation',
      activeCount: active.length,
      minTeamPlayers: rule.minTeamPlayers,
      waitlist: waitlist,
    };
  }

  const capInfo = calculateCapacity(eligibleCount, rule);
  const draft = generateSnakeDraftTeams(active, capInfo.teamCount);
  return {
    status: 'GROUPED',
    teamCount: capInfo.teamCount,
    teams: draft.teams,
    waitlist: waitlist,
  };
}

/**
 * §9.4–§9.6: Sort ACTIVE by Skill DESC, First_Submitted_At ASC, Email ASC.
 * Snake Draft: 2 teams (A, B, B, A...) or 4 teams (A, B, C, D, D, C, B, A...).
 */
function primaryPos_(p) {
  return String((p && p.position) || '').toUpperCase().split(',')[0].trim();
}

function isGoalkeeper_(p) {
  return primaryPos_(p) === 'GOALKEEPER';
}

function generateSnakeDraftTeams(activePlayers, teamCount) {
  const K = teamCount === 4 ? 4 : 2;
  const labels = K === 4 ? APP.TEAM_LABELS_4 : APP.TEAM_LABELS_2;
  const sorted = (activePlayers || []).slice().sort(function (a, b) {
    if (b.skill !== a.skill) return b.skill - a.skill;
    if (a.firstMs !== b.firstMs) return a.firstMs - b.firstMs;
    return a.email < b.email ? -1 : a.email > b.email ? 1 : 0;
  });

  const buckets = [];
  for (let t = 0; t < K; t++) buckets.push([]);

  const gks = sorted.filter(isGoalkeeper_);
  const outfield = sorted.filter(function (p) { return !isGoalkeeper_(p); });
  const hasMetadata = sorted.some(function (p) { return Boolean(p.position || p.ageGroup); });

  if (!gks.length && !hasMetadata) {
    for (let i = 0; i < sorted.length; i++) {
      const round = Math.floor(i / K);
      const offset = i % K;
      const teamIdx = round % 2 === 0 ? offset : K - 1 - offset;
      buckets[teamIdx].push(sorted[i]);
    }
  } else {
    const teamSkill = new Array(K).fill(0);
    const countAttr = function (idx, fn) {
      let c = 0;
      buckets[idx].forEach(function (m) { if (fn(m)) c++; });
      return c;
    };

    // 1. Distribute Goalkeepers first (1 per team, lowest skillTotal first)
    gks.forEach(function (gk, idx) {
      let best = 0;
      for (let t = 1; t < K; t++) {
        const gkDiff = countAttr(t, isGoalkeeper_) - countAttr(best, isGoalkeeper_);
        if (gkDiff < 0 || (gkDiff === 0 && teamSkill[t] < teamSkill[best])) {
          best = t;
        }
      }
      buckets[best].push(gk);
      teamSkill[best] += Number(gk.skill) || 0;
    });

    // 2. Snake-draft remaining outfield players, balancing count, skill, position & ageGroup
    let cursor = 0;
    while (cursor < outfield.length) {
      const round = Math.floor((gks.length + cursor) / K);
      const dir = [];
      for (let o = 0; o < K; o++) {
        dir.push(round % 2 === 0 ? o : K - 1 - o);
      }
      // Pick available teams in this round (preferring teams with fewer players so GK teams balance out)
      const minLen = Math.min.apply(null, buckets.map(function (b) { return b.length; }));
      const roundOrder = dir.filter(function (t) { return buckets[t].length === minLen; })
        .concat(dir.filter(function (t) { return buckets[t].length > minLen; }));

      for (let r = 0; r < roundOrder.length && cursor < outfield.length; r++) {
        const p = outfield[cursor++];
        const pos = primaryPos_(p);
        const age = String(p.ageGroup || '').toUpperCase();
        // Look ahead within the same round's remaining slots if current team already has more of this pos/age at equal count
        let chosen = roundOrder[r];
        if (pos || age) {
          let bestScore = Infinity;
          for (let j = r; j < roundOrder.length; j++) {
            const cand = roundOrder[j];
            if (buckets[cand].length > buckets[chosen].length) continue;
            const posCnt = pos ? countAttr(cand, function (m) { return primaryPos_(m) === pos; }) : 0;
            const ageCnt = age ? countAttr(cand, function (m) { return String(m.ageGroup || '').toUpperCase() === age; }) : 0;
            const score = buckets[cand].length * 1000 + posCnt * 20 + ageCnt * 5 + teamSkill[cand] * 0.01;
            if (score < bestScore) {
              bestScore = score;
              chosen = cand;
            }
          }
          // Swap chosen into position r so it is picked once this round
          const swapIdx = roundOrder.indexOf(chosen);
          if (swapIdx !== r) {
            const tmp = roundOrder[r];
            roundOrder[r] = roundOrder[swapIdx];
            roundOrder[swapIdx] = tmp;
          }
        }
        buckets[chosen].push(p);
        teamSkill[chosen] += Number(p.skill) || 0;
      }
    }
  }

  const teams = buckets.map(function (players, idx) {
    let total = 0;
    players.forEach(function (p) {
      total += Number(p.skill) || 0;
    });
    return {
      name: labels[idx],
      players: players,
      count: players.length,
      skillTotal: total,
    };
  });
  return { teamCount: K, teams: teams };
}

/**
 * §6.1–§6.7: Parses Profile_Master rows (supports Profiles schema & Form Responses 1).
 * Effective Skill = Skill_Level_Audit || Skill_Level_Self.
 * Keeps all rows per email so duplicates trigger PROFILE_DUPLICATE.
 */
function parseProfileRows(values) {
  const byEmail = {};
  if (!Array.isArray(values) || values.length < 2) return { byEmail: byEmail };

  const col = {
    playerId: -1,
    email: -1,
    name: -1,
    age: -1,
    skillSelf: -1,
    skillAudit: -1,
    position: -1,
  };

  values[0].forEach(function (h, c) {
    const s = String(h || '').trim().toLowerCase();
    if (!s) return;
    if (col.playerId === -1 && (s === 'player_id' || s === 'player id')) col.playerId = c;
    else if (col.skillAudit === -1 && s.indexOf('audit') !== -1) col.skillAudit = c;
    else if (col.skillSelf === -1 && s.indexOf('skill') !== -1) col.skillSelf = c;
    else if (col.position === -1 && s.indexOf('position') !== -1) col.position = c;
    else if (col.email === -1 && s.indexOf('email') !== -1) col.email = c;
    else if (col.age === -1 && s.indexOf('age') !== -1) col.age = c;
    else if (col.name === -1 && (s.indexOf('preferred') !== -1 || s.indexOf('whatsapp') !== -1 || s === 'name')) {
      col.name = c;
    }
  });
  if (col.email === -1) return { byEmail: byEmail };

  for (let r = 1; r < values.length; r++) {
    const row = values[r] || [];
    const email = normalizeEmail(row[col.email]);
    if (!email) continue;

    const rawId = col.playerId !== -1 ? String(row[col.playerId] || '').trim() : '';
    const playerId = rawId || 'P-' + simpleHash_(email);
    const name = col.name !== -1 ? String(row[col.name] || '').trim() : '';
    const ageGroup = col.age !== -1 ? normalizeAgeGroup(row[col.age]) : '';

    const selfNum = col.skillSelf !== -1 ? Number(row[col.skillSelf]) : NaN;
    const skillSelf = Number.isInteger(selfNum) && selfNum >= 1 && selfNum <= 5 ? selfNum : 0;

    const auditRaw = col.skillAudit !== -1 ? row[col.skillAudit] : '';
    const auditNum = auditRaw !== '' && auditRaw != null ? Number(auditRaw) : NaN;
    const skillAudit = Number.isInteger(auditNum) && auditNum >= 1 && auditNum <= 5 ? auditNum : null;
    const effectiveSkill = skillAudit !== null ? skillAudit : skillSelf;

    const pos = col.position !== -1 ? normalizePositions(row[col.position]) : { ok: false, codes: [] };

    const problems = [];
    if (!isValidEmail(email)) problems.push('email');
    if (!name) problems.push('preferred name');
    if (!ageGroup) problems.push('age group');
    if (!effectiveSkill) problems.push('skill level');
    if (!pos.ok) problems.push('position');

    (byEmail[email] = byEmail[email] || []).push({
      playerId: playerId,
      email: email,
      name: name,
      ageGroup: ageGroup,
      skillSelf: skillSelf,
      skillAudit: skillAudit,
      effectiveSkill: effectiveSkill,
      positions: pos.codes,
      valid: problems.length === 0,
      problems: problems,
    });
  }
  return { byEmail: byEmail };
}

/**
 * §10.4 & §10.6: Read-only validation of Manual_Teams cell.
 * Supports Team A / Team B (and Team C / Team D for 4 teams), plus White/Dark aliases.
 */
function validateManualTeams(rawText, activePlayers, expectedTeamCount) {
  const text = String(rawText == null ? '' : rawText).trim();
  if (!text) return { status: 'EMPTY' };

  const byEmail = {};
  (activePlayers || []).forEach(function (p) {
    byEmail[p.email] = p;
  });

  const teamsMap = {};
  const vacantMap = {};
  const teamOrder = [];
  const seen = {};
  const issues = [];
  let currentTeam = null;

  text.split(/\r?\n/).forEach(function (line) {
    const l = line.trim();
    if (!l) return;
    const headerNorm = l.toLowerCase().replace(/[:：]\s*$/, '').trim();

    let teamHeader = null;
    if (/^team\s*a$/.test(headerNorm) || /^white(\s+team)?$/.test(headerNorm)) teamHeader = 'Team A';
    else if (/^team\s*b$/.test(headerNorm) || /^dark(\s+team)?$/.test(headerNorm)) teamHeader = 'Team B';
    else if (/^team\s*c$/.test(headerNorm)) teamHeader = 'Team C';
    else if (/^team\s*d$/.test(headerNorm)) teamHeader = 'Team D';

    if (teamHeader) {
      currentTeam = teamHeader;
      if (!teamsMap[teamHeader]) {
        teamsMap[teamHeader] = [];
        vacantMap[teamHeader] = 0;
        teamOrder.push(teamHeader);
      }
      return;
    }

    const label = safeLabel_(l);
    const m = l.match(/[^\s|<>(),]+@[^\s|<>(),]+\.[^\s|<>(),]+/);
    if (!currentTeam) {
      // Allow non-email location notes above teams only if clearly not a player line;
      // otherwise flag players outside a team section.
      if (m) issues.push('Player listed outside a team section: ' + label);
      return;
    }
    if (!m) {
      // Recognize [VACANT] open slots on finalized teams (V1.6.8 Late Cancellation Vacancy Claiming)
      if (/^\[?vacant\]?$/i.test(l)) {
        vacantMap[currentTeam] = (vacantMap[currentTeam] || 0) + 1;
        return;
      }
      // Allow optional field/location note line like "Location: Field #2" inside a team section
      if (/^(location|field|pitch)\s*[:：]/i.test(l)) return;
      issues.push('Line without email: ' + label);
      return;
    }

    const em = normalizeEmail(m[0]);
    if (seen[em]) {
      issues.push('Player listed more than once: ' + label);
      return;
    }
    seen[em] = true;

    if (!byEmail[em]) {
      issues.push('Not in current ACTIVE roster: ' + label);
      return;
    }
    teamsMap[currentTeam].push(byEmail[em]);
  });

  (activePlayers || []).forEach(function (p) {
    if (!seen[p.email]) issues.push('Missing ACTIVE player: ' + p.name);
  });

  const requiredTeams = expectedTeamCount === 4 ? APP.TEAM_LABELS_4 : APP.TEAM_LABELS_2;
  requiredTeams.forEach(function (tName) {
    const countWithVacant = (teamsMap[tName] ? teamsMap[tName].length : 0) + (vacantMap[tName] || 0);
    if (!teamsMap[tName] || countWithVacant === 0) {
      issues.push('Missing or empty ' + tName + '.');
    }
  });

  if (issues.length > 0) {
    return {
      status: 'NEEDS_REVIEW',
      code: 'MANUAL_ROSTER_NEEDS_REVIEW',
      issues: issues,
      sanitizedText: stripEmails_(text),
    };
  }

  let totalVacantSlots = 0;
  const teams = teamOrder.map(function (tName) {
    const players = teamsMap[tName];
    const vCount = vacantMap[tName] || 0;
    totalVacantSlots += vCount;
    let total = 0;
    players.forEach(function (p) {
      total += Number(p.skill) || 0;
    });
    return { name: tName, players: players, count: players.length, vacantSlots: vCount, skillTotal: total };
  });

  return { status: 'VALID', totalVacantSlots: totalVacantSlots, teams: teams };
}

function safeLabel_(line) {
  const name = String(line.split('|')[0] || '').trim();
  return name && name.indexOf('@') === -1 ? name : 'unnamed player';
}

function stripEmails_(text) {
  return text
    .split(/\r?\n/)
    .map(function (l) {
      return l.replace(/\s*\|?\s*[^\s|<>(),]+@[^\s|<>(),]+/g, '').trim();
    })
    .join('\n');
}

function formatAllPlayersText_(active, waitlist) {
  const lines = ['ACTIVE (' + active.length + '):'];
  if (!active.length) lines.push('(none)');
  else {
    active.forEach(function (p, i) {
      lines.push(i + 1 + '. ' + p.name + ' | ' + p.email);
    });
  }
  if (waitlist.length) {
    lines.push('', 'WAITLIST (' + waitlist.length + '):');
    waitlist.forEach(function (p, i) {
      lines.push(i + 1 + '. ' + p.name + ' | ' + p.email);
    });
  }
  return lines.join('\n');
}

function formatAutoTeamsText_(auto) {
  if (auto.status !== 'GROUPED') {
    const lines = [auto.message + ' (' + auto.activeCount + ' / ' + auto.minTeamPlayers + ')'];
    if (auto.waitlist && auto.waitlist.length) {
      lines.push('', 'WAITLIST (' + auto.waitlist.length + '):');
      auto.waitlist.forEach(function (p, i) {
        lines.push(i + 1 + '. ' + p.name + ' | ' + p.email);
      });
    }
    return lines.join('\n');
  }

  const lines = ['Teams: ' + auto.teamCount];
  auto.teams.forEach(function (t) {
    lines.push('', t.name + ' (' + t.count + ', Skill Total ' + t.skillTotal + '):');
    t.players.forEach(function (p) {
      lines.push(p.name + ' | ' + p.email);
    });
  });

  if (auto.waitlist && auto.waitlist.length) {
    lines.push('', 'WAITLIST (' + auto.waitlist.length + '):');
    auto.waitlist.forEach(function (p, i) {
      lines.push(i + 1 + '. ' + p.name + ' | ' + p.email);
    });
  }
  return lines.join('\n');
}

// ============================================================================
// LATE CANCELLATION & FROZEN-ROSTER IN-PLACE REPLACEMENT (TDD V1.6.8)
// ============================================================================

/**
 * Classifies the current moment relative to the automatic waitlist-pull deadline (Close_Rule, 1h before kickoff):
 *   NORMAL            — Sign-up OPEN (automatic FIFO waitlist promotion active)
 *   LATE_CANCELLATION — Sign-up CLOSED, before kickoff (auto-pull stopped; spot released for WhatsApp group self-claim)
 *   POST_KICKOFF      — At or after kickoff (record cancellations only)
 */
function getLateCancellationPhase(win, nowMs) {
  if (!win || !win.ok) return 'NORMAL';
  if (win.state === 'OPEN') return 'NORMAL';
  if (nowMs >= win.tEvent) return 'POST_KICKOFF';
  return 'LATE_CANCELLATION';
}

function isRosterFrozen_(win, rule, nowMs) {
  if (!win || !win.ok) return false;
  const tFreeze = win.tFreeze !== undefined
    ? win.tFreeze
    : (win.tEvent - ((rule && rule.rosterFreezeHours !== undefined ? Number(rule.rosterFreezeHours) : APP.DEFAULT_ROSTER_FREEZE_HOURS) * 3600000));
  return nowMs >= tFreeze;
}

function getRosterPhase(win, rule, finalStatus, nowMs) {
  if (!win || !win.ok) return 'OPEN';
  if (isRosterFrozen_(win, rule, nowMs)) return 'FROZEN';
  if (win.state === 'PENDING') return 'PENDING';
  if (win.state === 'OPEN') return 'OPEN';
  if (String(finalStatus || '').trim().toUpperCase() === 'FINALIZED') return 'VACANCY_OPEN';
  return 'CLOSED_DRAFTING';
}

let lastAuditError_ = null;

function getLastAuditError_() {
  return lastAuditError_;
}

function resetLastAuditError_() {
  lastAuditError_ = null;
}

function appendAuditLog_(ss, entry) {
  try {
    if (!ss) {
      const msg = 'Spreadsheet handle is missing for Audit_Log append.';
      lastAuditError_ = { eventType: String((entry && entry.eventType) || ''), error: msg };
      return { ok: false, code: 'AUDIT_LOG_WRITE_FAILED', error: msg };
    }
    let sheet = ss.getSheetByName(APP.SHEETS.AUDIT);
    if (!sheet) {
      sheet = createSheet_(ss, APP.SHEETS.AUDIT, APP.AUDIT_HEADERS, []);
    }
    const row = [
      new Date(entry.nowMs || Date.now()),
      String(entry.cycleKey || ''),
      String(entry.sessionCode || ''),
      String(entry.eventType || ''),
      String(entry.actorRole || 'SYSTEM'),
      String(entry.playerId || ''),
      String(entry.targetEmail || ''),
      String(entry.targetName || ''),
      String(entry.prevStatus || ''),
      String(entry.newStatus || ''),
      String(entry.details || ''),
    ];
    const rowNum = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(rowNum, 1, 1, row.length).setValues([row]);
    lastAuditError_ = null;
    return { ok: true, row: rowNum };
  } catch (e) {
    const msg = (e && e.message) ? String(e.message) : String(e);
    lastAuditError_ = {
      eventType: String((entry && entry.eventType) || ''),
      cycleKey: String((entry && entry.cycleKey) || ''),
      error: msg,
    };
    try { console.error('[Audit_Log] WRITE_FAILED:', msg); } catch (_) {}
    if (entry && entry.strict) throw e;
    return { ok: false, code: 'AUDIT_LOG_WRITE_FAILED', error: msg };
  }
}

function readAuditLog_(ss, cycleKey, sessionCode, limit) {
  try {
    if (!ss) return [];
    const sheet = ss.getSheetByName(APP.SHEETS.AUDIT);
    if (!sheet) return [];
    const last = sheet.getLastRow();
    if (last < 2) return [];
    const width = Math.min(Math.max(sheet.getLastColumn(), APP.AUDIT_HEADERS.length), APP.AUDIT_HEADERS.length);
    const vals = sheet.getRange(2, 1, last - 1, width).getValues();
    const out = [];
    for (let i = vals.length - 1; i >= 0; i--) {
      const r = vals[i];
      const ck = String(r[1] || '');
      const sc = String(r[2] || '');
      if (cycleKey && ck && ck !== cycleKey) continue;
      if (sessionCode && sc && sc !== sessionCode) continue;
      const tsMs = toEpochMs_(r[0]);
      out.push({
        timestamp: tsMs ? formatZonedEpoch(tsMs, APP.TIME_ZONE, 'MMM d, h:mm a') : String(r[0] || ''),
        eventType: String(r[3] || ''),
        actorRole: String(r[4] || ''),
        playerId: String(r[5] || ''),
        email: String(r[6] || ''),
        name: String(r[7] || ''),
        prevStatus: String(r[8] || ''),
        newStatus: String(r[9] || ''),
        details: String(r[10] || ''),
      });
      if (out.length >= (limit || 100)) break;
    }
    return out;
  } catch (_) {
    return [];
  }
}

function readBoardFinalStatus_(ss, cycleKey, sessionCode) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  if (!sheet) return '';
  const map = headerMap_(sheet);
  if (!map.Final_Status) return '';
  const row = findBoardRow_(sheet, map, cycleKey, sessionCode);
  return row === -1 ? '' : String(sheet.getRange(row, map.Final_Status).getValue() || '').trim().toUpperCase();
}

function writeBoardFinalStatus_(ss, cycleKey, sessionCode, statusValue) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  if (!sheet) return;
  const map = headerMap_(sheet);
  if (!map.Cycle_Key || !map.Session_Code) return;
  let col = map.Final_Status;
  if (!col) {
    col = Math.max(sheet.getLastColumn(), APP.BOARD_HEADERS.length - 1) + 1;
    sheet.getRange(1, col).setValue('Final_Status');
  }
  let row = findBoardRow_(sheet, map, cycleKey, sessionCode);
  if (row === -1) {
    row = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(row, map.Cycle_Key).setValue(cycleKey);
    sheet.getRange(row, map.Session_Code).setValue(sessionCode);
  }
  sheet.getRange(row, col).setValue(String(statusValue || '').trim().toUpperCase());
}

function replacePlayerWithVacantInManualText_(rawText, targetEmail) {
  const norm = normalizeEmail(targetEmail);
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  let replaced = false;
  const out = lines.map(function (line) {
    if (replaced) return line;
    const m = line.match(/[^\s|<>(),]+@[^\s|<>(),]+\.[^\s|<>(),]+/);
    if (m && normalizeEmail(m[0]) === norm) {
      replaced = true;
      return '[VACANT]';
    }
    return line;
  });
  return out.join('\n');
}

function claimVacantSlotInManualText_(rawText, targetTeamName, playerObj) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  let currentTeam = null;
  let replaced = false;
  const out = lines.map(function (line) {
    const l = line.trim();
    const headerNorm = l.toLowerCase().replace(/[:：]\s*$/, '').trim();
    if (/^team\s*a$/.test(headerNorm) || /^white(\s+team)?$/.test(headerNorm)) currentTeam = 'Team A';
    else if (/^team\s*b$/.test(headerNorm) || /^dark(\s+team)?$/.test(headerNorm)) currentTeam = 'Team B';
    else if (/^team\s*c$/.test(headerNorm)) currentTeam = 'Team C';
    else if (/^team\s*d$/.test(headerNorm)) currentTeam = 'Team D';
    else if (!replaced && currentTeam === targetTeamName && /^\[?vacant\]?$/i.test(l)) {
      replaced = true;
      return playerObj.name + ' | ' + playerObj.email;
    }
    return line;
  });
  return { replaced: replaced, text: out.join('\n') };
}

/**
 * Public Player Endpoint (V1.6.8 Late Cancellation & Vacancy Claiming):
 * Allows an existing WAITLIST player to claim a [VACANT] slot on FINALIZED teams
 * First-Come, First-Served (FCFS) under ScriptLock until Kickoff - Roster_Freeze_Hours.
 * Always uses authoritative server clock (never trusts client-supplied timestamp).
 */
function claimVacancy(sessionCode, rawEmail) {
  return claimVacancy_(sessionCode, rawEmail, Date.now());
}

/** Internal/test clock-injectable vacancy claim helper (not exposed to google.script.run) */
function claimVacancy_(sessionCode, rawEmail, optNow) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return err_('INVALID_EMAIL', 'Please enter a valid email address.');
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(APP.LOCK_TIMEOUT_MS)) {
    return err_('LOCK_TIMEOUT', 'The system is busy. Please retry in a few seconds.');
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = nowMs_(optNow);
    const sessions = loadSessions_(ss, now);
    const item = findSession_(sessions, sessionCode) || chooseSession_(sessions, sessionCode, now);
    if (!item || !item.win.ok) {
      return err_('SCHEDULE_CONFIG_ERROR', 'Session not found.');
    }

    const rule = item.rule;
    const win = item.win;
    const cycleKey = win.cycleKey;
    const code = rule.sessionCode;

    if (isRosterFrozen_(win, rule, now)) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: cycleKey, sessionCode: code,
        eventType: 'ROSTER_FROZEN_REJECTED', actorRole: 'PLAYER', targetEmail: email,
        details: 'claimVacancy blocked after freeze (' + win.freezeDisplay + ')',
      });
      flushSafely_();
      return err_('ROSTER_FROZEN', 'Roster is frozen ' + win.rosterFreezeHours + ' hour(s) before kickoff (' + win.freezeDisplay + ').', {
        payload: buildPayload_(ss, sessions, item, now),
      });
    }

    const finalStatus = readBoardFinalStatus_(ss, cycleKey, code);
    if (finalStatus !== 'FINALIZED') {
      return err_('VACANCY_NOT_OPEN', 'Vacancy claiming is only open after teams are finalized.', {
        payload: buildPayload_(ss, sessions, item, now),
      });
    }

    const regs = readRegistrations_(ss);
    const cycleRows = regs.rows.filter(function (r) {
      return r.v.Cycle_Key === cycleKey && r.v.Session_Code === code;
    });
    const playerMatch = cycleRows.filter(function (r) { return r.v.Email === email; });
    if (!playerMatch.length || playerMatch[0].v.Status !== 'WAITLIST') {
      return err_('NOT_ON_WAITLIST', 'Only players currently on the Waiting List can claim a vacant spot.', {
        payload: buildPayload_(ss, sessions, item, now, regs),
      });
    }

    const claimantRow = playerMatch[0];
    const claimantObj = toPlayerObj_(claimantRow);
    const activeBefore = cycleRows.filter(function (r) { return r.v.Status === 'ACTIVE'; }).map(toPlayerObj_).sort(comparePlayerFirst_);
    const capInfo = calculateCapacity(cycleRows.filter(function (r) { return r.v.Status === 'ACTIVE' || r.v.Status === 'WAITLIST'; }).length, rule);
    const rawManual = readManualTeams_(ss, cycleKey, code);
    const manualParsed = validateManualTeams(rawManual, activeBefore, capInfo.teamCount);

    if (manualParsed.status !== 'VALID' || !manualParsed.totalVacantSlots) {
      appendAuditLog_(ss, {
        nowMs: now, cycleKey: cycleKey, sessionCode: code,
        eventType: 'VACANCY_CLAIM_REJECTED', actorRole: 'PLAYER',
        playerId: claimantRow.v.Player_ID, targetEmail: email, targetName: claimantObj.name,
        prevStatus: 'WAITLIST', newStatus: 'WAITLIST', details: 'SLOT_ALREADY_TAKEN',
      });
      flushSafely_();
      return err_('SLOT_ALREADY_TAKEN', 'This vacant spot has already been claimed by another waitlisted player.', {
        payload: buildPayload_(ss, sessions, item, now, regs, rawManual),
      });
    }

    // Choose optimal team with a [VACANT] slot (Headcount -> GK -> Skill -> Position/Age) without moving existing players
    const teamsWithVacancy = manualParsed.teams.filter(function (t) { return (t.vacantSlots || 0) > 0; });
    let bestTeamName = teamsWithVacancy[0].name;
    let bestScore = Infinity;
    teamsWithVacancy.forEach(function (candTeam) {
      const sim = manualParsed.teams.map(function (t) {
        return { name: t.name, players: t.name === candTeam.name ? t.players.concat([claimantObj]) : t.players.slice() };
      });
      const sc = scoreTeamState_(sim);
      if (sc < bestScore) {
        bestScore = sc;
        bestTeamName = candTeam.name;
      }
    });

    const patched = claimVacantSlotInManualText_(rawManual, bestTeamName, claimantObj);
    if (!patched.replaced) {
      return err_('SLOT_ALREADY_TAKEN', 'This vacant spot has already been claimed.', {
        payload: buildPayload_(ss, sessions, item, now, regs, rawManual),
      });
    }

    updateRegRow_(regs, claimantRow, {
      Status: 'ACTIVE',
      Queue_Entered_At: '',
      Updated_At: new Date(now),
    });
    writeBoardManualColumn_(ss, cycleKey, code, patched.text);

    const activeAfter = cycleRows.filter(function (r) { return r.v.Status === 'ACTIVE'; }).map(toPlayerObj_).sort(comparePlayerFirst_);
    const waitAfter = cycleRows.filter(function (r) { return r.v.Status === 'WAITLIST'; }).map(toPlayerObj_).sort(comparePlayerWaitlist_);
    const autoAfter = evaluateAutoTeams(activeAfter, waitAfter, rule, win, now);
    writeBoardAutoColumns_(ss, cycleKey, code, formatAllPlayersText_(activeAfter, waitAfter), formatAutoTeamsText_(autoAfter));

    appendAuditLog_(ss, {
      nowMs: now, cycleKey: cycleKey, sessionCode: code,
      eventType: 'VACANCY_CLAIMED', actorRole: 'PLAYER',
      playerId: claimantRow.v.Player_ID, targetEmail: email, targetName: claimantObj.name,
      prevStatus: 'WAITLIST', newStatus: 'ACTIVE', details: 'Claimed [VACANT] slot on ' + bestTeamName,
    });
    flushSafely_();

    return {
      ok: true,
      action: 'CLAIM_VACANCY',
      claimedTeam: bestTeamName,
      regStatus: 'ACTIVE',
      payload: buildPayload_(ss, sessions, item, now, regs, patched.text),
    };
  } catch (e) {
    logError_('claimVacancy', 'SERVER_ERROR', sessionCode, '', e);
    return err_('SERVER_ERROR', (e && e.message) || 'Failed to claim vacant spot.');
  } finally {
    lock.releaseLock();
  }
}

function scoreTeamState_(teams) {
  const K = teams.length;
  if (!K) return 0;
  let minSize = Infinity;
  let maxSize = -Infinity;
  let minSkill = Infinity;
  let maxSkill = -Infinity;
  let totalSkill = 0;
  let missingGkTeams = 0;
  let posAgePenalty = 0;
  const skillTotals = [];

  for (let i = 0; i < K; i++) {
    const players = teams[i].players || [];
    const sz = players.length;
    if (sz < minSize) minSize = sz;
    if (sz > maxSize) maxSize = sz;

    let sk = 0;
    let gkCount = 0;
    const posCounts = {};
    const ageCounts = {};
    for (let j = 0; j < players.length; j++) {
      const p = players[j];
      sk += Number(p.skill) || 0;
      if (isGoalkeeper_(p)) gkCount++;
      const pos = primaryPos_(p);
      if (pos && pos !== 'ANY_FLEXIBLE') {
        posCounts[pos] = (posCounts[pos] || 0) + 1;
      }
      if (p.ageGroup) {
        ageCounts[p.ageGroup] = (ageCounts[p.ageGroup] || 0) + 1;
      }
    }
    if (gkCount === 0) missingGkTeams++;
    if (sk < minSkill) minSkill = sk;
    if (sk > maxSkill) maxSkill = sk;
    totalSkill += sk;
    skillTotals.push(sk);

    Object.keys(posCounts).forEach(function (k) { posAgePenalty += posCounts[k] * posCounts[k]; });
    Object.keys(ageCounts).forEach(function (k) { posAgePenalty += ageCounts[k] * ageCounts[k]; });
  }

  const meanSkill = totalSkill / K;
  let varianceSum = 0;
  for (let i = 0; i < K; i++) {
    const d = skillTotals[i] - meanSkill;
    varianceSum += d * d;
  }

  const sizeSpread = maxSize - minSize;
  const skillSpread = maxSkill - minSkill;
  return sizeSpread * 1e6 + missingGkTeams * 1e4 + skillSpread * 100 + varianceSum * 10 + posAgePenalty;
}

/**
 * Frozen-Roster In-Place Slot Replacement (Single or Batch, 2 or 4 Teams).
 * Removes droppedEmails from currentTeams without moving any remaining players,
 * then assigns confirmedWaitlisters into vacated/short slots to minimize team imbalance
 * (Headcount -> Goalkeeper coverage -> Skill spread/variance -> Position & Age balance).
 */
function assignLateReplacements(currentTeams, droppedEmails, confirmedWaitlisters) {
  const dropSet = {};
  (droppedEmails || []).forEach(function (em) {
    const norm = normalizeEmail(em);
    if (norm) dropSet[norm] = true;
  });

  const droppedByTeam = [];
  const baseTeams = (currentTeams || []).map(function (t, idx) {
    const kept = [];
    const removed = [];
    (t.players || []).forEach(function (p) {
      const em = normalizeEmail(p.email);
      if (dropSet[em]) {
        removed.push(p);
      } else {
        kept.push(p);
      }
    });
    droppedByTeam.push(removed);
    return { name: t.name || ('Team ' + String.fromCharCode(65 + idx)), players: kept };
  });

  const K = baseTeams.length;
  const vacantSlots = [];
  for (let t = 0; t < K; t++) {
    droppedByTeam[t].forEach(function (dp) {
      vacantSlots.push({ teamIdx: t, droppedPlayer: dp });
    });
  }

  const incoming = (confirmedWaitlisters || []).slice();
  // If more confirmed waitlisters than newly dropped slots (e.g., two-step drop then place),
  // infer open slots on teams that are currently shorter than the largest team.
  if (incoming.length > vacantSlots.length && K > 0) {
    const maxLen = baseTeams.reduce(function (m, t) { return Math.max(m, t.players.length); }, 0);
    for (let t = 0; t < K; t++) {
      const deficit = maxLen - baseTeams[t].players.length;
      const alreadyCounted = vacantSlots.filter(function (s) { return s.teamIdx === t; }).length;
      for (let d = alreadyCounted; d < deficit; d++) {
        vacantSlots.push({ teamIdx: t, droppedPlayer: null });
      }
    }
  }

  const workingTeams = baseTeams.map(function (t) {
    return { name: t.name, players: t.players.slice() };
  });
  const replacements = [];

  if (incoming.length > 0 && K > 0) {
    // Determine exact target slot list of length incoming.length
    const canPermute = incoming.length <= 6 && vacantSlots.length >= incoming.length && vacantSlots.length <= 6;
    if (canPermute) {
      // Choose exact best assignment of incoming[0..m-1] to distinct slots in vacantSlots
      let bestScore = Infinity;
      let bestChoice = null;
      const used = new Array(vacantSlots.length).fill(false);
      const currentChoice = new Array(incoming.length);

      const dfs = function (idx) {
        if (idx === incoming.length) {
          const candidate = baseTeams.map(function (t) {
            return { name: t.name, players: t.players.slice() };
          });
          for (let i = 0; i < incoming.length; i++) {
            const slot = vacantSlots[currentChoice[i]];
            candidate[slot.teamIdx].players.push(incoming[i]);
          }
          const sc = scoreTeamState_(candidate);
          if (sc < bestScore) {
            bestScore = sc;
            bestChoice = currentChoice.slice();
          }
          return;
        }
        for (let s = 0; s < vacantSlots.length; s++) {
          if (used[s]) continue;
          used[s] = true;
          currentChoice[idx] = s;
          dfs(idx + 1);
          used[s] = false;
        }
      };
      dfs(0);

      if (bestChoice) {
        for (let i = 0; i < incoming.length; i++) {
          const slot = vacantSlots[bestChoice[i]];
          const w = incoming[i];
          workingTeams[slot.teamIdx].players.push(w);
          replacements.push({
            teamName: workingTeams[slot.teamIdx].name,
            droppedName: slot.droppedPlayer ? slot.droppedPlayer.name : '',
            droppedEmail: slot.droppedPlayer ? slot.droppedPlayer.email : '',
            addedName: w.name,
            addedEmail: w.email,
            waitlistOrder: w.waitlistOrder || (i + 1),
          });
        }
      }
    } else {
      // Greedy fallback for large batches or when adding beyond explicit vacantSlots
      const remainingSlots = vacantSlots.slice();
      const orderedIncoming = incoming.slice().sort(function (a, b) {
        const gDiff = (isGoalkeeper_(b) ? 1 : 0) - (isGoalkeeper_(a) ? 1 : 0);
        if (gDiff !== 0) return gDiff;
        return (Number(b.skill) || 0) - (Number(a.skill) || 0);
      });
      orderedIncoming.forEach(function (w, idx) {
        let bestSlotPos = -1;
        let bestTeamIdx = 0;
        let bestSc = Infinity;

        if (remainingSlots.length > 0) {
          for (let s = 0; s < remainingSlots.length; s++) {
            const tIdx = remainingSlots[s].teamIdx;
            workingTeams[tIdx].players.push(w);
            const sc = scoreTeamState_(workingTeams);
            workingTeams[tIdx].players.pop();
            if (sc < bestSc) {
              bestSc = sc;
              bestSlotPos = s;
              bestTeamIdx = tIdx;
            }
          }
          const chosen = remainingSlots.splice(bestSlotPos, 1)[0];
          workingTeams[bestTeamIdx].players.push(w);
          replacements.push({
            teamName: workingTeams[bestTeamIdx].name,
            droppedName: chosen.droppedPlayer ? chosen.droppedPlayer.name : '',
            droppedEmail: chosen.droppedPlayer ? chosen.droppedPlayer.email : '',
            addedName: w.name,
            addedEmail: w.email,
            waitlistOrder: w.waitlistOrder || (idx + 1),
          });
        } else {
          for (let t = 0; t < K; t++) {
            workingTeams[t].players.push(w);
            const sc = scoreTeamState_(workingTeams);
            workingTeams[t].players.pop();
            if (sc < bestSc) {
              bestSc = sc;
              bestTeamIdx = t;
            }
          }
          workingTeams[bestTeamIdx].players.push(w);
          replacements.push({
            teamName: workingTeams[bestTeamIdx].name,
            droppedName: '',
            droppedEmail: '',
            addedName: w.name,
            addedEmail: w.email,
            waitlistOrder: w.waitlistOrder || (idx + 1),
          });
        }
      });
    }
  }

  const finalTeams = workingTeams.map(function (t) {
    const skillTotal = t.players.reduce(function (s, p) { return s + (Number(p.skill) || 0); }, 0);
    return {
      name: t.name,
      count: t.players.length,
      skillTotal: skillTotal,
      players: t.players,
    };
  });

  const parts = [];
  replacements.forEach(function (r) {
    const wlTag = r.waitlistOrder ? ' (WL #' + r.waitlistOrder + ')' : '';
    if (r.droppedName) {
      parts.push(r.teamName + ': ' + r.droppedName + ' → ' + r.addedName + wlTag);
    } else {
      parts.push(r.teamName + ': + ' + r.addedName + wlTag);
    }
  });
  const unfilledSlots = Math.max(0, vacantSlots.length - replacements.length);
  if (!parts.length && droppedEmails && droppedEmails.length) {
    parts.push('Removed ' + droppedEmails.length + ' dropout(s); ' + unfilledSlots + ' open slot(s) awaiting waitlist confirmation.');
  }

  return {
    teams: finalTeams,
    replacements: replacements,
    unfilledSlots: unfilledSlots,
    movedExistingPlayers: 0,
    summaryText: 'Final-hour updates (existing teams unchanged): ' + parts.join(' | '),
  };
}

function serializeTeamsToManualText_(teams) {
  const blocks = [];
  (teams || []).forEach(function (t) {
    const lines = [t.name + ':'];
    (t.players || []).forEach(function (p) {
      lines.push(p.name + ' | ' + p.email);
    });
    const vac = Math.max(0, Number(t.vacantSlots) || 0);
    for (let v = 0; v < vac; v++) {
      lines.push('[VACANT]');
    }
    blocks.push(lines.join('\n'));
  });
  return blocks.join('\n\n');
}

function getCurrentFrozenTeams_(rawManualText, activePlayers, waitlistPlayers, rule, win, nowMs) {
  const auto = evaluateAutoTeams(activePlayers, waitlistPlayers, rule, win, nowMs);
  const expectedCount = auto.status === 'GROUPED' ? auto.teamCount : (rule.defaultTeamCount === 4 ? 4 : 2);
  const manual = validateManualTeams(rawManualText, activePlayers, expectedCount);
  if (manual.status === 'VALID' && manual.teams && manual.teams.length) {
    return manual.teams;
  }
  if (auto.status === 'GROUPED' && auto.teams && auto.teams.length) {
    return auto.teams;
  }
  return [];
}

function writeBoardManualColumn_(ss, cycleKey, sessionCode, manualText) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  if (!sheet) return;
  const map = headerMap_(sheet);
  if (!map.Cycle_Key || !map.Session_Code || !map.Manual_Teams) return;
  let row = findBoardRow_(sheet, map, cycleKey, sessionCode);
  if (row === -1) {
    row = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(row, map.Cycle_Key).setValue(cycleKey);
    sheet.getRange(row, map.Session_Code).setValue(sessionCode);
  }
  const cleaned = String(manualText == null ? '' : manualText).replace(/\r\n/g, '\n').trim();
  sheet.getRange(row, map.Manual_Teams).setValue(cleaned);
}

// ============================================================================
// SCHEDULE & CYCLE ENGINE (§5, DST-safe America/Toronto + Ad-Hoc Sessions)
// ============================================================================

function parseRuleValue(value, fieldName, timeZone) {
  const tz = timeZone || APP.TIME_ZONE;
  if (value instanceof Date || Object.prototype.toString.call(value) === '[object Date]') {
    return { kind: 'ABS', ms: value.getTime() };
  }
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return null;
  const s = raw.replace(/^next\s+/i, '');

  const abs = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?)?$/i);
  if (abs) {
    const hm = to24h_(abs[4] || '0', abs[5] || '0', abs[6], fieldName, raw);
    return { kind: 'ABS', ms: zonedWallClockToEpochMs(+abs[1], +abs[2], +abs[3], hm.hour, hm.minute, tz) };
  }

  const wk = s.match(/^([a-zA-Z]+)\.?\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (wk) {
    const token = wk[1].toLowerCase();
    let dayIndex = -1;
    for (let i = 0; i < 7; i++) {
      if (APP.WEEKDAYS[i].toLowerCase() === token || APP.SHORT_DAYS[i].toLowerCase() === token) dayIndex = i;
    }
    if (dayIndex !== -1) {
      const hm = to24h_(wk[2], wk[3] || '0', wk[4], fieldName, raw);
      return { kind: 'WEEKLY', dayIndex: dayIndex, hour: hm.hour, minute: hm.minute };
    }
  }
  throw configError_(fieldName + ' "' + raw + '" is invalid. Use "Wed 17:30" or "2026-12-10 18:00".');
}

function to24h_(h, m, meridiem, fieldName, raw) {
  let hour = parseInt(h, 10);
  const minute = parseInt(m, 10);
  const mer = meridiem ? meridiem.toUpperCase() : '';
  if (mer === 'PM' && hour < 12) hour += 12;
  if (mer === 'AM' && hour === 12) hour = 0;
  if (!(hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59)) {
    throw configError_(fieldName + ' "' + raw + '" has an invalid time.');
  }
  return { hour: hour, minute: minute };
}

function computeCycleWindow(rule, nowMs, timeZone) {
  const tz = timeZone || APP.TIME_ZONE;
  try {
    if (!Number.isInteger(rule.playersPerTeam) || rule.playersPerTeam < 1) {
      throw configError_('Players_Per_Team must be a positive integer.');
    }
    const clear = parseRuleValue(rule.clearRule, 'Clear_Rule', tz);
    const open = parseRuleValue(rule.openRule, 'Open_Rule', tz);
    const close = parseRuleValue(rule.closeRule, 'Close_Rule', tz);
    const event = parseRuleValue(rule.eventRule, 'Event_Rule', tz);
    if (!open || !close || !event) throw configError_('Open_Rule, Close_Rule, and Event_Rule are required.');

    let w;
    if (event.kind === 'ABS') {
      if (open.kind !== 'ABS' || close.kind !== 'ABS' || (clear && clear.kind !== 'ABS')) {
        throw configError_('One-time sessions require dates (e.g. "2026-12-10 18:00") in all rule columns.');
      }
      const tClear = clear ? clear.ms : open.ms;
      w = {
        oneTime: true,
        tClear: tClear,
        tOpen: open.ms,
        tClose: close.ms,
        tEvent: event.ms,
        tNextClear: event.ms + APP.ONE_TIME_GRACE_MS,
      };
      if (tClear > w.tOpen) throw configError_('Clear_Rule cannot be after Open_Rule.');
      w.visible = nowMs >= tClear && nowMs < w.tNextClear;
    } else {
      if (!clear || clear.kind !== 'WEEKLY' || open.kind !== 'WEEKLY' || close.kind !== 'WEEKLY') {
        throw configError_('Weekly sessions require weekday rules (e.g. "Wed 17:30") in all rule columns.');
      }
      w = weeklyWindow_(clear, open, close, event, nowMs, tz);
      w.oneTime = false;
      w.visible = true;
      if (w.tEvent > w.tNextClear) throw configError_('Event_Rule must occur before the next Clear_Rule.');
    }

    if (!(w.tOpen < w.tClose && w.tClose <= w.tEvent)) {
      throw configError_('Schedule must satisfy T_open < T_close <= T_event.');
    }

    const delayMin = Math.max(0, Number(rule.teamGenerationDelayMinutes) || 0);
    w.tGeneration = w.tOpen + delayMin * 60000;
    const freezeHours = rule.rosterFreezeHours !== undefined && rule.rosterFreezeHours !== null && isFinite(Number(rule.rosterFreezeHours))
      ? Math.max(0, Number(rule.rosterFreezeHours))
      : APP.DEFAULT_ROSTER_FREEZE_HOURS;
    w.rosterFreezeHours = freezeHours;
    w.tFreeze = w.tEvent - freezeHours * 3600000;
    w.isFrozen = nowMs >= w.tFreeze;

    const d = getZonedParts_(w.tClear, tz);
    w.cycleKey =
      String(d.year) + String(d.month).padStart(2, '0') + String(d.day).padStart(2, '0') + '-' + rule.sessionCode;
    w.state = nowMs < w.tOpen ? 'PENDING' : nowMs < w.tClose ? 'OPEN' : 'CLOSED';
    w.eventDisplay = formatZonedEpoch(w.tEvent, tz, 'EEE, MMM d · h:mm a');
    w.openDisplay = formatZonedEpoch(w.tOpen, tz, 'EEE, MMM d · h:mm a');
    w.closeDisplay = formatZonedEpoch(w.tClose, tz, 'EEE, MMM d · h:mm a');
    w.generationDisplay = formatZonedEpoch(w.tGeneration, tz, 'EEE, MMM d · h:mm a');
    w.freezeDisplay = formatZonedEpoch(w.tFreeze, tz, 'EEE, MMM d · h:mm a');
    w.ok = true;
    return w;
  } catch (e) {
    return { ok: false, code: 'SCHEDULE_CONFIG_ERROR', error: rule.sessionCode + ': ' + (e.message || e) };
  }
}

function weeklyWindow_(clear, open, close, event, nowMs, tz) {
  const at = function (date, spec) {
    return zonedWallClockToEpochMs(date.year, date.month, date.day, spec.hour, spec.minute, tz);
  };
  const now = getZonedParts_(nowMs, tz);

  let clearDate = addCalendarDays_(now.year, now.month, now.day, -((now.weekday - clear.dayIndex + 7) % 7));
  let tClear = at(clearDate, clear);
  if (tClear > nowMs) {
    clearDate = addCalendarDays_(clearDate.year, clearDate.month, clearDate.day, -7);
    tClear = at(clearDate, clear);
  }

  const nextAfter = function (fromDate, fromDay, spec, tFrom, strict) {
    let date = addCalendarDays_(fromDate.year, fromDate.month, fromDate.day, (spec.dayIndex - fromDay + 7) % 7);
    let t = at(date, spec);
    if (strict ? t <= tFrom : t < tFrom) {
      date = addCalendarDays_(date.year, date.month, date.day, 7);
      t = at(date, spec);
    }
    return { date: date, t: t };
  };

  const o = nextAfter(clearDate, clear.dayIndex, open, tClear, false);
  const c = nextAfter(o.date, open.dayIndex, close, o.t, true);
  const ev = nextAfter(c.date, close.dayIndex, event, c.t, false);
  const nextClearDate = addCalendarDays_(clearDate.year, clearDate.month, clearDate.day, 7);

  return {
    tClear: tClear,
    tOpen: o.t,
    tClose: c.t,
    tEvent: ev.t,
    tNextClear: at(nextClearDate, clear),
  };
}

function configError_(msg) {
  const e = new Error(msg);
  e.code = 'SCHEDULE_CONFIG_ERROR';
  return e;
}

function loadSessions_(ss, nowMs) {
  const rules = readScheduleRules_(ss);
  const counts = {};
  rules.forEach(function (r) {
    counts[r.sessionCode] = (counts[r.sessionCode] || 0) + 1;
  });
  return rules.map(function (r) {
    const win =
      counts[r.sessionCode] > 1
        ? { ok: false, code: 'SCHEDULE_CONFIG_ERROR', error: 'Duplicate Session_Code: ' + r.sessionCode }
        : computeCycleWindow(r, nowMs, APP.TIME_ZONE);
    return { rule: r, win: win };
  });
}

function findSession_(sessions, code) {
  const c = String(code || '').trim().toUpperCase();
  for (let i = 0; i < sessions.length; i++) {
    if (sessions[i].rule.sessionCode === c && sessions[i].rule.enabled) return sessions[i];
  }
  return null;
}

function chooseSession_(sessions, code, nowMs) {
  const requested = findSession_(sessions, code);
  if (requested) return requested;
  const visible = sessions.filter(function (s) {
    return s.rule.enabled && s.win.ok && s.win.visible;
  });
  if (!visible.length) {
    return sessions.filter(function (s) {
      return s.rule.enabled && !s.win.ok;
    })[0] || null;
  }
  const score = function (s) {
    return nowMs < s.win.tEvent + APP.ONE_TIME_GRACE_MS ? s.win.tEvent : s.win.tNextClear;
  };
  visible.sort(function (a, b) {
    return score(a) - score(b);
  });
  return visible[0];
}

// ============================================================================
// SHEET READ / WRITE HELPERS
// ============================================================================

function readScheduleRules_(ss) {
  const isLiveGas = typeof module === 'undefined' && typeof CacheService !== 'undefined';
  let cacheKey = null;
  if (isLiveGas) {
    try {
      const ver = CacheService.getScriptCache().get('MGSA_PAYLOAD_VER') || '0';
      cacheKey = 'MGSA_SCHED_' + ver;
      const hit = CacheService.getScriptCache().get(cacheKey);
      if (hit) return JSON.parse(hit);
    } catch (_) {}
  }

  const sheet = ss.getSheetByName(APP.SHEETS.SCHEDULE);
  const lastRow = sheet ? sheet.getLastRow() : 0;
  if (!sheet || lastRow < 2) return [];
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const allVals = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const map = {};
  allVals[0].forEach(function (h, i) {
    const k = String(h || '').trim();
    if (k) map[k] = i + 1;
  });
  const rows = allVals.slice(1);
  const get = function (row, name) {
    return map[name] ? row[map[name] - 1] : '';
  };
  const out = [];
  rows.forEach(function (row) {
    const code = String(get(row, 'Session_Code') || '').trim().toUpperCase();
    if (!code) return;
    const en = get(row, 'Enabled');
    const ppt = Number(get(row, 'Players_Per_Team'));
    const delayRaw = get(row, 'Team_Generation_Delay_Minutes');
    const delayVal = delayRaw === '' || delayRaw == null ? 120 : Number(delayRaw);

    out.push({
      sessionCode: code,
      sessionTitle: String(get(row, 'Session_Title') || code).trim(),
      enabled: en === true || String(en).trim().toUpperCase() === 'TRUE',
      location: String(get(row, 'Location') || 'TBD').trim(),
      clearRule: get(row, 'Clear_Rule'),
      openRule: get(row, 'Open_Rule'),
      closeRule: get(row, 'Close_Rule'),
      eventRule: get(row, 'Event_Rule'),
      minTeamPlayers: Math.max(2, parseInt(get(row, 'Min_Team_Players'), 10) || 10),
      playersPerTeam: Number.isInteger(ppt) ? ppt : NaN,
      teamCountThreshold: Math.max(4, parseInt(get(row, 'Team_Count_Threshold'), 10) || 40),
      defaultTeamCount: parseInt(get(row, 'Default_Team_Count'), 10) === 4 ? 4 : 2,
      teamGenerationDelayMinutes: isFinite(delayVal) && delayVal >= 0 ? delayVal : 120,
      rosterFreezeHours: (function () {
        const rawFreeze = get(row, 'Roster_Freeze_Hours');
        if (rawFreeze === '' || rawFreeze === null || rawFreeze === undefined) return APP.DEFAULT_ROSTER_FREEZE_HOURS;
        const n = Number(rawFreeze);
        return isFinite(n) && n >= 0 ? n : APP.DEFAULT_ROSTER_FREEZE_HOURS;
      })(),
    });
  });

  if (cacheKey) {
    try {
      const serializable = out.map(function (r) {
        return Object.assign({}, r, {
          clearRule: serializeRuleValue_(r.clearRule),
          openRule: serializeRuleValue_(r.openRule),
          closeRule: serializeRuleValue_(r.closeRule),
          eventRule: serializeRuleValue_(r.eventRule),
        });
      });
      CacheService.getScriptCache().put(cacheKey, JSON.stringify(serializable), 120);
    } catch (_) {}
  }
  return out;
}

function readRegistrations_(ss) {
  const sheet = ss.getSheetByName(APP.SHEETS.REG);
  const last = sheet.getLastRow();
  const width = Math.max(sheet.getLastColumn(), APP.REG_HEADERS.length);
  const map = {};
  const rows = [];
  if (last >= 1) {
    const allVals = sheet.getRange(1, 1, last, width).getValues();
    allVals[0].forEach(function (h, i) {
      const k = String(h || '').trim();
      if (k) map[k] = i + 1;
    });
    for (let i = 1; i < allVals.length; i++) {
      const row = allVals[i];
      const v = {};
      APP.REG_HEADERS.forEach(function (h) {
        v[h] = map[h] ? row[map[h] - 1] : '';
      });
      v.Cycle_Key = String(v.Cycle_Key || '');
      v.Session_Code = String(v.Session_Code || '');
      v.Email = normalizeEmail(v.Email);
      v.Status = String(v.Status || '').trim().toUpperCase();
      if (v.Cycle_Key) rows.push({ rowNum: i + 1, raw: row.slice(), v: v });
    }
  }
  return { sheet: sheet, map: map, width: width, rows: rows };
}

function toPlayerObj_(r) {
  return {
    playerId: String(r.v.Player_ID || ''),
    email: r.v.Email,
    name: String(r.v.Preferred_Name || '').trim() || 'Player',
    skill: Number(r.v.Skill_Level) || 0,
    position: String(r.v.Preferred_Position || '').trim(),
    ageGroup: String(r.v.Age_Group || '').trim(),
    firstMs: toEpochMs_(r.v.First_Submitted_At),
    queueMs: toEpochMs_(r.v.Queue_Entered_At),
  };
}

function compareFirstSubmitted_(a, b) {
  const ta = toEpochMs_(a.v.First_Submitted_At);
  const tb = toEpochMs_(b.v.First_Submitted_At);
  if (ta !== tb) return ta - tb;
  return a.v.Email < b.v.Email ? -1 : a.v.Email > b.v.Email ? 1 : 0;
}

function compareWaitlistFifo_(a, b) {
  const ta = toEpochMs_(a.v.Queue_Entered_At) || toEpochMs_(a.v.First_Submitted_At);
  const tb = toEpochMs_(b.v.Queue_Entered_At) || toEpochMs_(b.v.First_Submitted_At);
  if (ta !== tb) return ta - tb;
  return a.v.Email < b.v.Email ? -1 : a.v.Email > b.v.Email ? 1 : 0;
}

function comparePlayerFirst_(a, b) {
  if (a.firstMs !== b.firstMs) return a.firstMs - b.firstMs;
  return a.email < b.email ? -1 : a.email > b.email ? 1 : 0;
}

function comparePlayerWaitlist_(a, b) {
  const ta = a.queueMs || a.firstMs;
  const tb = b.queueMs || b.firstMs;
  if (ta !== tb) return ta - tb;
  return a.email < b.email ? -1 : a.email > b.email ? 1 : 0;
}

function getRegStatus_(regs, cycleKey, code, email, optWindowOpenMs) {
  for (let i = 0; i < regs.rows.length; i++) {
    const v = regs.rows[i].v;
    if (v.Cycle_Key === cycleKey && v.Session_Code === code && v.Email === email) {
      const st = v.Status || 'NONE';
      // Never carry over a stale CANCELLED status recorded before the current registration window opened
      if (st === 'CANCELLED' && optWindowOpenMs) {
        const updatedMs = toEpochMs_(v.Updated_At) || toEpochMs_(v.First_Submitted_At);
        if (updatedMs > 0 && updatedMs < optWindowOpenMs) return 'NONE';
      }
      return st;
    }
  }
  return 'NONE';
}

function appendRow_(regs, obj) {
  const width = Math.max(regs.width || 0, APP.REG_HEADERS.length);
  const raw = [];
  for (let i = 0; i < width; i++) raw.push('');
  const v = {};
  APP.REG_HEADERS.forEach(function (h) {
    v[h] = obj[h] !== undefined ? obj[h] : '';
    if (regs.map[h]) raw[regs.map[h] - 1] = v[h];
  });
  v.Cycle_Key = String(v.Cycle_Key || '');
  v.Session_Code = String(v.Session_Code || '');
  v.Email = normalizeEmail(v.Email);
  v.Status = String(v.Status || '').trim().toUpperCase();

  const rowNum = Math.max(regs.sheet.getLastRow() + 1, 2);
  regs.sheet.getRange(rowNum, 1, 1, width).setValues([raw]);
  regs.rows.push({ rowNum: rowNum, raw: raw, v: v });
}

/** Single-RPC contiguous row write on Registrations (or deferred for batch flush). */
function updateRegRow_(regs, rowEntry, changes, deferWrite) {
  Object.keys(changes).forEach(function (k) {
    rowEntry.v[k] = changes[k];
    if (regs.map[k]) rowEntry.raw[regs.map[k] - 1] = changes[k];
  });
  rowEntry.v.Status = String(rowEntry.v.Status || '').trim().toUpperCase();
  if (deferWrite) {
    rowEntry._dirty = true;
    return;
  }
  regs.sheet.getRange(rowEntry.rowNum, 1, 1, rowEntry.raw.length).setValues([rowEntry.raw]);
}

/** Flushes all deferred dirty Registrations rows in 1 contiguous batch setValues() RPC when >= 2 rows changed. */
function flushRegistrationsBatch_(regs) {
  if (!regs || !regs.rows || !regs.rows.length) return;
  const dirty = regs.rows.filter(function (r) { return r._dirty; });
  if (!dirty.length) return;
  if (dirty.length === 1) {
    dirty[0]._dirty = false;
    regs.sheet.getRange(dirty[0].rowNum, 1, 1, dirty[0].raw.length).setValues([dirty[0].raw]);
    return;
  }
  const width = Math.max(regs.width || 0, APP.REG_HEADERS.length);
  const block = regs.rows.map(function (r) {
    r._dirty = false;
    return r.raw;
  });
  regs.sheet.getRange(2, 1, block.length, width).setValues(block);
}

function flushSafely_() {
  try {
    if (typeof SpreadsheetApp !== 'undefined' && typeof SpreadsheetApp.flush === 'function') {
      SpreadsheetApp.flush();
    }
  } catch (_) {}
  invalidatePayloadCache_();
}

function findBoardRow_(sheet, map, cycleKey, code) {
  const last = sheet.getLastRow();
  if (last < 2) return -1;
  const minCol = Math.min(map.Cycle_Key, map.Session_Code);
  const maxCol = Math.max(map.Cycle_Key, map.Session_Code);
  const span = sheet.getRange(2, minCol, last - 1, maxCol - minCol + 1).getValues();
  const kIdx = map.Cycle_Key - minCol;
  const cIdx = map.Session_Code - minCol;
  const hits = [];
  for (let i = 0; i < span.length; i++) {
    if (String(span[i][kIdx]) === cycleKey && String(span[i][cIdx]) === code) hits.push(i + 2);
  }
  if (hits.length > 1) {
    const e = new Error('Duplicate Team_Board rows for ' + cycleKey);
    e.code = 'TEAM_BOARD_ERROR';
    throw e;
  }
  return hits.length ? hits[0] : -1;
}

/**
 * §10.5: Strictly writes ONLY All_Players and Auto_Teams cells (never Manual_Teams).
 * Reads Team_Board once and batches adjacent writes to minimize Sheets RPC latency.
 */
function writeBoardAutoColumns_(ss, cycleKey, code, allText, autoText) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), APP.BOARD_HEADERS.length - 1);
  const allVals = lastRow >= 1 ? sheet.getRange(1, 1, lastRow, lastCol).getValues() : [];
  const map = {};
  if (allVals.length) {
    allVals[0].forEach(function (h, i) {
      const k = String(h || '').trim();
      if (k) map[k] = i + 1;
    });
  }
  if (!map.Cycle_Key || !map.Session_Code || !map.All_Players || !map.Auto_Teams) {
    const e = new Error('Team_Board headers missing.');
    e.code = 'TEAM_BOARD_ERROR';
    throw e;
  }

  const hits = [];
  for (let i = 1; i < allVals.length; i++) {
    if (String(allVals[i][map.Cycle_Key - 1]) === cycleKey && String(allVals[i][map.Session_Code - 1]) === code) {
      hits.push(i + 1);
    }
  }
  if (hits.length > 1) {
    const e = new Error('Duplicate Team_Board rows for ' + cycleKey);
    e.code = 'TEAM_BOARD_ERROR';
    throw e;
  }

  let row = hits.length ? hits[0] : -1;
  let existingManual = '';
  if (row === -1) {
    row = Math.max(lastRow + 1, 2);
    if (map.Cycle_Key === 1 && map.Session_Code === 2 && map.All_Players === 3 && map.Auto_Teams === 4) {
      sheet.getRange(row, 1, 1, 4).setValues([[cycleKey, code, allText, autoText]]);
      return '';
    }
    sheet.getRange(row, map.Cycle_Key).setValue(cycleKey);
    sheet.getRange(row, map.Session_Code).setValue(code);
  } else if (map.Manual_Teams) {
    existingManual = allVals[row - 1][map.Manual_Teams - 1] || '';
  }

  if (map.Auto_Teams === map.All_Players + 1) {
    sheet.getRange(row, map.All_Players, 1, 2).setValues([[allText, autoText]]);
  } else {
    sheet.getRange(row, map.All_Players).setValue(allText);
    sheet.getRange(row, map.Auto_Teams).setValue(autoText);
  }
  return existingManual;
}

function readManualTeams_(ss, cycleKey, code) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  const map = headerMap_(sheet);
  if (!map.Manual_Teams) return '';
  try {
    const row = findBoardRow_(sheet, map, cycleKey, code);
    return row === -1 ? '' : sheet.getRange(row, map.Manual_Teams).getValue();
  } catch (e) {
    return '';
  }
}

/** §13.1: Ensure Team_Board row exists and trigger generation if delay just elapsed (1-RPC read). */
function ensureBoardUpToDate_(ss, item, nowMs, callerHoldsLock) {
  const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
  if (!sheet) return null;
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), APP.BOARD_HEADERS.length - 1);
  if (lastRow < 1) return null;

  const allVals = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const map = {};
  allVals[0].forEach(function (h, i) {
    const k = String(h || '').trim();
    if (k) map[k] = i + 1;
  });
  if (!map.Cycle_Key || !map.Session_Code) return null;

  let needsRebuild = false;
  let existingRow = -1;
  const hits = [];
  for (let i = 1; i < allVals.length; i++) {
    if (String(allVals[i][map.Cycle_Key - 1]) === item.win.cycleKey && String(allVals[i][map.Session_Code - 1]) === item.rule.sessionCode) {
      hits.push(i + 1);
    }
  }
  if (hits.length > 1) return null;
  existingRow = hits.length ? hits[0] : -1;

  if (existingRow === -1) {
    needsRebuild = true;
  } else if (nowMs >= item.win.tGeneration && map.Auto_Teams) {
    const autoText = String(allVals[existingRow - 1][map.Auto_Teams - 1] || '');
    if (autoText.indexOf('starts at') !== -1 || !autoText) needsRebuild = true;
  }

  if (!needsRebuild) {
    const rowArr = allVals[existingRow - 1];
    const manualText = map.Manual_Teams ? (rowArr[map.Manual_Teams - 1] || '') : '';
    const finalStatus = map.Final_Status ? String(rowArr[map.Final_Status - 1] || '').trim().toUpperCase() : '';
    return { regs: null, manualText: manualText, finalStatus: finalStatus };
  }

  if (callerHoldsLock) {
    try {
      const regs = readRegistrations_(ss);
      const manualText = reconcileAndRebuildInternal_(ss, regs, item.rule, item.win, item.win.cycleKey, nowMs, null, 'INIT');
      flushSafely_();
      return { regs: regs, manualText: manualText };
    } catch (e) {
      logError_('ensureBoardUpToDate_', 'TEAM_BOARD_ERROR', item.rule.sessionCode, item.win.cycleKey, e);
      return null;
    }
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return null;
  try {
    const regs = readRegistrations_(ss);
    const manualText = reconcileAndRebuildInternal_(ss, regs, item.rule, item.win, item.win.cycleKey, nowMs, null, 'INIT');
    flushSafely_();
    return { regs: regs, manualText: manualText };
  } catch (e) {
    logError_('ensureBoardUpToDate_', 'TEAM_BOARD_ERROR', item.rule.sessionCode, item.win.cycleKey, e);
    return null;
  } finally {
    lock.releaseLock();
  }
}

function headerMap_(sheet) {
  const map = {};
  if (!sheet) return map;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  sheet.getRange(1, 1, 1, lastCol).getValues()[0].forEach(function (h, i) {
    const key = String(h || '').trim();
    if (key && !map[key]) map[key] = i + 1;
  });
  return map;
}

// ============================================================================
// PROFILE MASTER (READ-ONLY + 300s SCRIPT CACHE WITH MISS BYPASS)
// ============================================================================

let profileCache_ = null;
const PROFILE_CACHE_KEY_ = 'MGSA_PROFILES_V168';
const PROFILE_CACHE_TTL_SEC_ = 300;

function loadProfiles_(forceFresh) {
  if (!forceFresh && profileCache_) return profileCache_;

  if (!forceFresh) {
    try {
      if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const cached = CacheService.getScriptCache().get(PROFILE_CACHE_KEY_);
        if (cached) {
          profileCache_ = JSON.parse(cached);
          return profileCache_;
        }
      }
    } catch (_) {}
  }

  try {
    const profileSheetId = getProfileSheetId_();
    if (!profileSheetId) {
      return {
        ok: false,
        code: 'ENV_NOT_CONFIGURED',
        message: 'Environment is not configured (PROFILE_SHEET_ID is missing).',
      };
    }
    const book = SpreadsheetApp.openById(profileSheetId);
    let sheet = null;
    for (let i = 0; i < APP.PROFILE_SHEET_NAMES.length; i++) {
      const cand = book.getSheetByName(APP.PROFILE_SHEET_NAMES[i]);
      if (cand && cand.getLastRow() >= 2) {
        sheet = cand;
        break;
      }
    }
    if (!sheet) {
      sheet = book.getSheetByName(APP.PROFILE_SHEET_NAMES[0]) || book.getSheets()[0];
    }
    const lastRow = sheet ? sheet.getLastRow() : 0;
    const lastCol = sheet ? sheet.getLastColumn() : 0;
    const values = lastRow >= 1 && lastCol >= 1 ? sheet.getRange(1, 1, lastRow, lastCol).getValues() : [];
    profileCache_ = Object.assign({ ok: true }, parseProfileRows(values));

    try {
      if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const json = JSON.stringify(profileCache_);
        if (json.length < 95000) {
          CacheService.getScriptCache().put(PROFILE_CACHE_KEY_, json, PROFILE_CACHE_TTL_SEC_);
        }
      }
    } catch (_) {}
  } catch (e) {
    logError_('loadProfiles_', 'PROFILE_SOURCE_UNAVAILABLE', '', '', e);
    return { ok: false };
  }
  return profileCache_;
}

function lookupProfile_(email) {
  let src = loadProfiles_(false);
  if (!src.ok) {
    if (src.code === 'ENV_NOT_CONFIGURED') {
      return err_('ENV_NOT_CONFIGURED', src.message || 'Environment is not configured (PROFILE_SHEET_ID is missing).');
    }
    return err_('PROFILE_SOURCE_UNAVAILABLE', 'Player profile source is temporarily unavailable.');
  }
  let list = src.byEmail[email] || [];
  // If not found in short-lived cache, immediately re-read live so newly created profiles work on first click!
  if (!list.length) {
    src = loadProfiles_(true);
    if (!src.ok) {
      if (src.code === 'ENV_NOT_CONFIGURED') {
        return err_('ENV_NOT_CONFIGURED', src.message || 'Environment is not configured (PROFILE_SHEET_ID is missing).');
      }
      return err_('PROFILE_SOURCE_UNAVAILABLE', 'Player profile source is temporarily unavailable.');
    }
    list = src.byEmail[email] || [];
  }
  if (!list.length) {
    return err_('PROFILE_NOT_FOUND', 'No player profile found for this email.');
  }
  if (list.length > 1) {
    return err_('PROFILE_DUPLICATE', 'Duplicate profiles found for this email. Please ask an administrator to resolve.');
  }
  if (!list[0].valid) {
    return err_('PROFILE_INVALID', 'Profile is missing/invalid: ' + list[0].problems.join(', ') + '.');
  }
  return { ok: true, profile: list[0], source: src };
}

// ============================================================================
// SETUP HELPERS
// ============================================================================

function ensureSheet_(ss, name, headers, defaultRows, report) {
  let sheet = ss.getSheetByName(name);
  if (sheet) {
    const current = sheet.getRange(1, 1, 1, headers.length).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });
    if (current.join('|') === headers.join('|')) {
      report.push('OK: ' + name);
      return sheet;
    }
    sheet.setName(name + '_old_' + Date.now());
    const old = sheet;
    sheet = createSheet_(ss, name, headers, defaultRows);
    ss.deleteSheet(old);
    report.push('Upgraded ' + name + ' to TDD V1.6.7 schema.');
    return sheet;
  }
  sheet = createSheet_(ss, name, headers, defaultRows);
  report.push('Created: ' + name);
  return sheet;
}

function createSheet_(ss, name, headers, defaultRows) {
  const sheet = ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  safe_(function () {
    sheet.getRange(1, 1, 1, headers.length).setBackground('#1f2937').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
  });
  if (name === APP.SHEETS.SCHEDULE) {
    safe_(function () {
      sheet.getRange('E:H').setNumberFormat('@');
      sheet.getRange('C2:C200').insertCheckboxes();
    });
  }
  if (name === APP.SHEETS.BOARD) {
    safe_(function () {
      sheet.getRange('C:E').setWrap(true).setVerticalAlignment('top');
      sheet.setColumnWidth(1, 160);
      sheet.setColumnWidth(2, 120);
      sheet.setColumnWidth(3, 270);
      sheet.setColumnWidth(4, 290);
      sheet.setColumnWidth(5, 290);
    });
  }
  if (defaultRows && defaultRows.length) {
    sheet.getRange(2, 1, defaultRows.length, headers.length).setValues(defaultRows);
  }
  return sheet;
}

function removeLegacySheets_(ss, report) {
  ss.getSheets().slice().forEach(function (s) {
    const name = s.getName();
    if (APP.LEGACY_SHEETS.indexOf(name) === -1 && !/^Form Responses/i.test(name)) return;
    if (/^Form Responses/i.test(name)) {
      safe_(function () {
        const url = ss.getFormUrl();
        if (url) FormApp.openByUrl(url).removeDestination();
      });
    }
    try {
      ss.deleteSheet(s);
      report.push('Deleted legacy tab: ' + name);
    } catch (e) {
      report.push('Could not delete ' + name);
    }
  });
}

function removeAllTriggers_(report) {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (t) {
    ScriptApp.deleteTrigger(t);
  });
  if (triggers.length) report.push('Removed ' + triggers.length + ' old trigger(s).');
}

function protectManualTeams_(ss, report) {
  const ok = safe_(function () {
    const sheet = ss.getSheetByName(APP.SHEETS.BOARD);
    const col = headerMap_(sheet).Manual_Teams;
    sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) {
      if (p.getDescription() === APP.MANUAL_PROTECTION_DESC) p.remove();
    });
    const p = sheet
      .getRange(2, col, Math.max(sheet.getMaxRows() - 1, 1), 1)
      .protect()
      .setDescription(APP.MANUAL_PROTECTION_DESC);
    p.addEditor(Session.getEffectiveUser());
    p.removeEditors(p.getEditors());
    if (APP.MANUAL_TEAMS_EDITORS.length) p.addEditors(APP.MANUAL_TEAMS_EDITORS);
    if (p.canDomainEdit()) p.setDomainEdit(false);
  });
  report.push(ok ? 'Protected Manual_Teams (admins only).' : 'Note: protect Manual_Teams manually in Sheet if needed.');
}

// ============================================================================
// TIMEZONE, HASH & UTILITIES
// ============================================================================

function simpleHash_(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase();
}

function getZonedParts_(epochMs, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || APP.TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date(epochMs));
  const m = {};
  parts.forEach(function (p) {
    m[p.type] = p.value;
  });
  let hour = parseInt(m.hour, 10);
  if (hour === 24) hour = 0;
  return {
    year: +m.year,
    month: +m.month,
    day: +m.day,
    weekday: APP.SHORT_DAYS.indexOf(m.weekday),
    hour: hour,
    minute: +m.minute,
    second: +m.second,
  };
}

function addCalendarDays_(year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta, 12));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function zonedWallClockToEpochMs(year, month, day, hour, minute, timeZone) {
  const target = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const a = getZonedParts_(guess, timeZone);
    guess += target - Date.UTC(a.year, a.month - 1, a.day, a.hour, a.minute, 0);
  }
  return guess;
}

function formatZonedEpoch(epochMs, timeZone, pattern) {
  const tz = timeZone || APP.TIME_ZONE;
  if (typeof Utilities !== 'undefined' && Utilities && Utilities.formatDate) {
    return Utilities.formatDate(new Date(epochMs), tz, pattern);
  }
  return new Intl.DateTimeFormat('en-US', {
    timeZone: tz, weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(epochMs));
}

function toEpochMs_(v) {
  if (v instanceof Date || Object.prototype.toString.call(v) === '[object Date]') return v.getTime();
  if (typeof v === 'number') return v;
  const t = Date.parse(String(v || ''));
  return isFinite(t) ? t : 0;
}

function nowMs_(optNow) {
  if (optNow instanceof Date) return optNow.getTime();
  if (typeof optNow === 'number') return optNow;
  return Date.now();
}

function err_(code, error, extra) {
  return Object.assign({ ok: false, code: code, error: error }, extra || {});
}

function safe_(fn) {
  try {
    fn();
    return true;
  } catch (e) {
    return false;
  }
}

function logError_(fn, code, sessionCode, cycleKey, e) {
  const msg = [new Date().toISOString(), fn, sessionCode || '-', cycleKey || '-', code, e ? e.message || e : ''].join(' | ');
  if (typeof console !== 'undefined') console.error(msg);
}

function getUiSafely_() {
  try {
    return SpreadsheetApp.getUi();
  } catch (e) {
    return null;
  }
}

function alertOrLog_(message, title) {
  const ui = getUiSafely_();
  if (ui) ui.alert(title || 'Signup Admin', message, ui.ButtonSet.OK);
  else if (typeof console !== 'undefined') console.log('[' + (title || 'Signup Admin') + '] ' + message);
}

function resetProfileCacheForTests_() {
  profileCache_ = null;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    APP,
    doGet,
    setupSystem: setupSystem_,
    setupSystem_,
    getPageData,
    checkProfile,
    getProfileDirectory,
    searchProfiles,
    submitRegistration: submitRegistration_,
    submitRegistrationPublic: submitRegistration,
    cancelRegistration: cancelRegistration_,
    cancelRegistrationPublic: cancelRegistration,
    rebuildTeams: rebuildTeams_,
    rebuildTeams_,
    rebuildAllCurrentTeams_,
    normalizeEmail,
    isValidEmail,
    normalizeAgeGroup,
    normalizePositions,
    calculateCapacity,
    evaluateAutoTeams,
    generateSnakeDraftTeams,
    parseProfileRows,
    parseRuleValue,
    computeCycleWindow,
    validateManualTeams,
    zonedWallClockToEpochMs,
    getZonedParts_,
    resetProfileCacheForTests_,
    configureEnvironment: configureEnvironment_,
    configureEnvironment_,
    getEnvName_,
    getProfileSheetId_,
    getProfileFormUrl_,
    getAdminData,
    adminSaveManualTeams,
    adminRebuildTeams,
    adminSaveScheduleRule,
    adminChangePin,
    adminDropPlayer,
    adminUpdateSkillAudit,
    adminRecordNoShow,
    adminFinalizeTeams,
    claimVacancy: claimVacancy_,
    claimVacancyPublic: claimVacancy,
    getLateCancellationPhase,
    isRosterFrozen_,
    getRosterPhase,
    appendAuditLog_,
    getLastAuditError_,
    resetLastAuditError_,
    assignLateReplacements,
    adminLateCancelReplace,
  };
}
