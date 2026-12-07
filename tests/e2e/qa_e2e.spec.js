const { test, expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const qaCfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/env/qa.json'), 'utf8'));
const prodCfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/env/prod.json'), 'utf8'));

const TARGET_URL = process.env.E2E_BASE_URL || qaCfg.webAppUrl;
const ADMIN_PIN = process.env.E2E_ADMIN_PIN || 'mgsa2026';

// Hard safety guard: NEVER run E2E tests against Production
if (!TARGET_URL || TARGET_URL === prodCfg.webAppUrl || TARGET_URL.includes(prodCfg.scriptId)) {
  throw new Error(`SAFETY ABORT: E2E target URL must NEVER be PROD (${TARGET_URL}).`);
}

/**
 * Google Apps Script Web Apps render HtmlService inside:
 *   iframe#sandboxFrame -> iframe#userHtmlFrame
 * This helper returns the inner app frame (or page directly if served flat).
 */
async function getAppRoot(page) {
  const outer = page.locator('iframe#sandboxFrame');
  if ((await outer.count()) > 0) {
    return page.frameLocator('iframe#sandboxFrame').frameLocator('iframe#userHtmlFrame');
  }
  return page;
}

test.describe('T4 Live Google QA End-to-End Verification', () => {
  test('J1: QA Player Web App loads with QA #envBadge and no Admin tab', async ({ page }) => {
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });
    const app = await getAppRoot(page);

    const badge = app.locator('#envBadge');
    await expect(badge).toBeVisible({ timeout: 20000 });
    await expect(badge).toHaveText(/qa/i);

    await expect(app.locator('#s1')).toBeVisible();
    await expect(app.locator('#s3')).toBeVisible();
    await expect(app.locator('#sRoster')).toBeVisible();
    await expect(app.locator('#tabAdmin')).toHaveCount(0);
  });

  test('J2 (AT-42, AT-44): Multi-context anonymous access and CLOSED/OPEN control states', async ({ browser }) => {
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    try {
      const p1 = await ctx1.newPage();
      const p2 = await ctx2.newPage();

      await Promise.all([
        p1.goto(TARGET_URL, { waitUntil: 'domcontentloaded' }),
        p2.goto(TARGET_URL, { waitUntil: 'domcontentloaded' }),
      ]);

      const app1 = await getAppRoot(p1);
      const app2 = await getAppRoot(p2);

      await expect(app1.locator('#envBadge')).toHaveText(/qa/i, { timeout: 20000 });
      await expect(app2.locator('#envBadge')).toHaveText(/qa/i, { timeout: 20000 });

      const closedBadge = await app1.locator('#s1 .b-closed').count();
      if (closedBadge > 0) {
        // AT-44: All registration controls must be disabled when CLOSED
        await expect(app1.locator('#email')).toBeDisabled();
        await expect(app1.locator('#s3 .clear-btn')).toBeDisabled();
        await expect(app1.locator('#s3 .btn-green')).toBeDisabled();
        await expect(app1.locator('#s3 .btn-red')).toBeDisabled();
      } else {
        await expect(app1.locator('#email')).toBeVisible();
      }
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test('J3: QA Admin Console (?page=admin) unlocks with PIN and shows Teams, Waitlist Replacement & Match Settings', async ({ page }) => {
    await page.goto(`${TARGET_URL}?page=admin`, { waitUntil: 'domcontentloaded' });
    const app = await getAppRoot(page);

    await expect(app.locator('#envBadge')).toHaveText(/qa/i, { timeout: 20000 });
    await app.locator('#pinInput').fill(ADMIN_PIN);
    await app.getByRole('button', { name: 'Unlock' }).click();

    await expect(app.locator('#consoleView')).toBeVisible({ timeout: 20000 });
    await expect(app.locator('#autoTeamsCard')).toBeVisible();
    await expect(app.locator('#manualTeamsCard')).toContainText('Waiting List — Last-Minute Replacement Order');

    await app.locator('#tabSettingsBtn').click();
    await expect(app.locator('#settingsTab')).toBeVisible();
    await expect(app.locator('#addRuleCard')).toBeVisible();
  });

  test('J4 (AT-12, AT-14, AT-36): Controlled multi-player synthetic submit & concurrent browser requests (opt-in via E2E_RUN_MUTATIONS=1)', async ({ browser }) => {
    test.skip(process.env.E2E_RUN_MUTATIONS !== '1', 'Set E2E_RUN_MUTATIONS=1 with seeded synthetic QA profiles to run live mutation tests.');
    test.setTimeout(120000);

    const synthPlayers = [
      { email: process.env.E2E_SYNTH_EMAIL || 'synth.e2e.1@example.test', name: 'Synth E2E One' },
      { email: process.env.E2E_SYNTH_EMAIL_2 || 'synth.e2e.2@example.test', name: 'Synth E2E Two' },
      { email: process.env.E2E_SYNTH_EMAIL_3 || 'synth.e2e.3@example.test', name: 'Synth E2E Three' },
    ];

    async function checkPlayerEmail(app, email) {
      await app.locator('#email').fill(email);
      await app.locator('#email').press('Enter');
      await expect(app.locator('#s3 .btn-green:not([disabled]), #s3 .btn-red:not([disabled])')).toBeVisible({ timeout: 20000 });
    }

    async function cancelIfRegistered(page, app) {
      const cancelBtn = app.locator('#s3 .btn-red');
      if (await cancelBtn.isEnabled()) {
        page.once('dialog', (d) => d.accept());
        await cancelBtn.click();
        await expect(app.locator('#s3 .btn-green')).toBeEnabled({ timeout: 20000 });
      }
    }

    // Part A: 3 distinct seeded synthetic players submitting concurrently
    const contextsA = await Promise.all(synthPlayers.map(() => browser.newContext()));
    try {
      const pagesA = await Promise.all(contextsA.map((ctx) => ctx.newPage()));
      await Promise.all(pagesA.map((p) => p.goto(TARGET_URL, { waitUntil: 'domcontentloaded' })));
      const appsA = await Promise.all(pagesA.map((p) => getAppRoot(p)));

      for (let i = 0; i < synthPlayers.length; i++) {
        await checkPlayerEmail(appsA[i], synthPlayers[i].email);
        await cancelIfRegistered(pagesA[i], appsA[i]);
        await expect(appsA[i].locator('#s3 .btn-green')).toBeEnabled({ timeout: 20000 });
      }

      // Concurrent submit across 3 independent browser sessions
      await Promise.all(appsA.map((app) => app.locator('#s3 .btn-green').click()));

      for (let i = 0; i < synthPlayers.length; i++) {
        await expect(appsA[i].locator('#s3 .btn-red')).toBeEnabled({ timeout: 25000 });
      }

      // Reload one session and confirm all 3 distinct synthetic players persisted on roster without duplicates
      await pagesA[0].reload({ waitUntil: 'domcontentloaded' });
      const refreshedApp = await getAppRoot(pagesA[0]);
      const rosterText = await refreshedApp.locator('#sRoster').innerText();
      for (const player of synthPlayers) {
        const matches = rosterText.split(player.name).length - 1;
        expect(matches, `Expected exactly 1 roster entry for ${player.name}`).toBe(1);
      }

      // Clean up Part A registrations (re-check player 0 on refreshedApp since reload cleared its active state)
      await checkPlayerEmail(refreshedApp, synthPlayers[0].email);
      await cancelIfRegistered(pagesA[0], refreshedApp);
      for (let i = 1; i < synthPlayers.length; i++) {
        await cancelIfRegistered(pagesA[i], appsA[i]);
      }
    } finally {
      await Promise.all(contextsA.map((ctx) => ctx.close()));
    }

    // Part B: 2 independent browser sessions submitting the SAME player concurrently (ScriptLock idempotency)
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    try {
      const p1 = await ctx1.newPage();
      const p2 = await ctx2.newPage();
      await Promise.all([
        p1.goto(TARGET_URL, { waitUntil: 'domcontentloaded' }),
        p2.goto(TARGET_URL, { waitUntil: 'domcontentloaded' }),
      ]);
      const app1 = await getAppRoot(p1);
      const app2 = await getAppRoot(p2);

      await checkPlayerEmail(app1, synthPlayers[0].email);
      await checkPlayerEmail(app2, synthPlayers[0].email);

      await expect(app1.locator('#s3 .btn-green')).toBeEnabled({ timeout: 20000 });
      await expect(app2.locator('#s3 .btn-green')).toBeEnabled({ timeout: 20000 });

      await Promise.all([
        app1.locator('#s3 .btn-green').click(),
        app2.locator('#s3 .btn-green').click(),
      ]);

      await expect(app1.locator('#s3 .btn-red')).toBeEnabled({ timeout: 25000 });
      await p1.reload({ waitUntil: 'domcontentloaded' });
      const verifiedApp = await getAppRoot(p1);
      const rosterAfterDup = await verifiedApp.locator('#sRoster').innerText();
      const dupCount = rosterAfterDup.split(synthPlayers[0].name).length - 1;
      expect(dupCount, `Expected idempotent single entry for ${synthPlayers[0].name}`).toBe(1);

      // Part C (AT-14): Conflicting simultaneous Submit (Context 2) + Cancel (Context 1) race under ScriptLock
      await p2.reload({ waitUntil: 'domcontentloaded' });
      const raceApp2 = await getAppRoot(p2);
      // Pre-load Context 2 while SYNTH-E2E-1 is CANCELLED -> Context 2 has Sign Up enabled
      await checkPlayerEmail(verifiedApp, synthPlayers[0].email);
      await cancelIfRegistered(p1, verifiedApp);
      await checkPlayerEmail(raceApp2, synthPlayers[0].email);
      await expect(raceApp2.locator('#s3 .btn-green')).toBeEnabled({ timeout: 20000 });

      // Now register SYNTH-E2E-1 in Context 1 -> Context 1 has Cancel Spot enabled while Context 2 still has Sign Up enabled
      await verifiedApp.locator('#s3 .btn-green').click();
      await expect(verifiedApp.locator('#s3 .btn-red')).toBeEnabled({ timeout: 25000 });

      // Fire conflicting Cancel (p1) + Submit (p2) at the exact same instant
      p1.once('dialog', (d) => d.accept());
      await Promise.all([
        verifiedApp.locator('#s3 .btn-red').click(),
        raceApp2.locator('#s3 .btn-green').click(),
      ]);

      // Wait for both RPCs to settle and verify zero duplicates / clean deterministic state
      await p1.waitForTimeout(4000);
      await p1.reload({ waitUntil: 'domcontentloaded' });
      const postRaceApp = await getAppRoot(p1);
      const rosterPostRace = await postRaceApp.locator('#sRoster').innerText();
      const postRaceCount = rosterPostRace.split(synthPlayers[0].name).length - 1;
      expect(postRaceCount === 0 || postRaceCount === 1, `Expected 0 or 1 entry after Submit/Cancel race, got ${postRaceCount}`).toBe(true);

      // Final cleanup of synthetic test registration
      await checkPlayerEmail(postRaceApp, synthPlayers[0].email);
      await cancelIfRegistered(p1, postRaceApp);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test('J5 (AT-33, AT-40): Live QA Sheets Range Protection on Manual_Teams & America/Toronto TimeZone', async () => {
    const raw = execFileSync('gsheets', ['readonly', 'info', qaCfg.pickupMasterSheetId, '--json'], {
      encoding: 'utf8',
    });
    const info = JSON.parse(raw);

    // AT-40: Spreadsheet timezone must be America/Toronto
    expect(info.properties.timeZone).toBe('America/Toronto');

    // AT-33: Team_Board Column E (index 4..5, Manual_Teams) must have strict non-warning Range Protection
    const board = (info.sheets || []).find((s) => s.properties && s.properties.title === 'Team_Board');
    expect(board, 'Team_Board tab must exist in QA Pickup Master').toBeTruthy();
    const prot = (board.protectedRanges || []).find(
      (p) => p.range && p.range.startColumnIndex === 4 && p.range.endColumnIndex === 5
    );
    expect(prot, 'Manual_Teams (Column E) must have live Range Protection').toBeTruthy();
    expect(Boolean(prot.warningOnly)).toBe(false);
    expect(Array.isArray(prot.editors && prot.editors.users) && prot.editors.users.length > 0).toBe(true);
  });

  test('J6 (AT-44): Deterministic CLOSED QA session disables all player registration controls (opt-in via E2E_RUN_MUTATIONS=1)', async ({ browser }) => {
    test.skip(process.env.E2E_RUN_MUTATIONS !== '1', 'Set E2E_RUN_MUTATIONS=1 to run deterministic CLOSED session test.');
    test.setTimeout(90000);

    function fmtToronto(offsetHours) {
      const d = new Date(Date.now() + offsetHours * 3600000);
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Toronto',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(d);
      const get = (t) => (parts.find((p) => p.type === t) || {}).value || '00';
      const hh = get('hour') === '24' ? '00' : get('hour');
      return `${get('year')}-${get('month')}-${get('day')} ${hh}:${get('minute')}`;
    }

    const adminCtx = await browser.newContext();
    const playerCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    let ruleCreated = false;
    try {
      await adminPage.goto(`${TARGET_URL}?page=admin`, { waitUntil: 'domcontentloaded' });
      const adminApp = await getAppRoot(adminPage);
      await adminApp.locator('#pinInput').fill(ADMIN_PIN);
      await adminApp.getByRole('button', { name: 'Unlock' }).click();
      await expect(adminApp.locator('#consoleView')).toBeVisible({ timeout: 20000 });

      await adminApp.locator('#tabSettingsBtn').click();
      await expect(adminApp.locator('#addRuleCard')).toBeVisible({ timeout: 15000 });

      await adminApp.locator('#newrule_code').fill('E2E_CLOSED');
      await adminApp.locator('#newrule_title').fill('E2E Closed Verification');
      await adminApp.locator('#newrule_en').selectOption('true');
      await adminApp.locator('#newrule_clear').fill(fmtToronto(-4));
      await adminApp.locator('#newrule_open').fill(fmtToronto(-3));
      await adminApp.locator('#newrule_close').fill(fmtToronto(-1));
      await adminApp.locator('#newrule_event').fill(fmtToronto(2));
      await adminApp.getByRole('button', { name: '+ Create Session' }).click();
      await expect(adminApp.locator('#flash')).toContainText(/Saved match settings for E2E_CLOSED/i, { timeout: 25000 });
      ruleCreated = true;

      // Open the CLOSED session as an anonymous player and assert AT-44 disabled controls
      const playerPage = await playerCtx.newPage();
      await playerPage.goto(`${TARGET_URL}?session=E2E_CLOSED`, { waitUntil: 'domcontentloaded' });
      const playerApp = await getAppRoot(playerPage);
      await expect(playerApp.locator('#s1 .b-closed')).toBeVisible({ timeout: 20000 });
      await expect(playerApp.locator('#email')).toBeDisabled();
      await expect(playerApp.locator('#s3 .clear-btn')).toBeDisabled();
      await expect(playerApp.locator('#s3 .btn-green')).toBeDisabled();
      await expect(playerApp.locator('#s3 .btn-red')).toBeDisabled();
    } finally {
      if (ruleCreated) {
        try {
          const adminApp = await getAppRoot(adminPage);
          await adminApp.locator('#tabSettingsBtn').click();
          const codeInputs = adminApp.locator('input[id$="_code"]');
          const count = await codeInputs.count();
          for (let i = 0; i < count; i++) {
            const val = await codeInputs.nth(i).inputValue();
            if (val === 'E2E_CLOSED') {
              const id = await codeInputs.nth(i).getAttribute('id');
              const pfx = id.replace('_code', '');
              await adminApp.locator(`#${pfx}_en`).selectOption('false');
              await adminApp.locator(`button[onclick="saveRuleByPrefix('${pfx}')"]`).click();
              await adminPage.waitForTimeout(3000);
              break;
            }
          }
        } catch (_) {}
      }
      await adminCtx.close();
      await playerCtx.close();
    }
  });

  test('J7 (AT-08, AT-09): Live anonymous QA Google Form submission for Parent & Child lands in Player Database Master [QA] (opt-in via E2E_RUN_MUTATIONS=1)', async ({ browser }) => {
    test.skip(process.env.E2E_RUN_MUTATIONS !== '1', 'Set E2E_RUN_MUTATIONS=1 to run live Google Form E2E test.');
    test.setTimeout(90000);

    const ts = Date.now();
    const parentEmail = `synth.form.parent.${ts}@example.test`;
    const childEmail = `synth.form.child.${ts}@example.test`;

    async function submitQaForm(email, name, ageLabel, skillLabel, posLabel) {
      const ctx = await browser.newContext();
      try {
        const page = await ctx.newPage();
        await page.goto(qaCfg.profileFormUrl, { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Player Profile & Skill Survey').first()).toBeVisible({ timeout: 20000 });

        const textboxes = page.locator('input[type="text"], input[type="email"]');
        await textboxes.nth(0).fill(email);
        await textboxes.nth(1).fill(name);
        await page.getByRole('radio', { name: ageLabel }).click();
        await page.getByRole('radio', { name: skillLabel, exact: true }).click();
        await page.getByRole('checkbox', { name: posLabel }).click();
        await page.getByRole('button', { name: 'Submit' }).click();
        await expect(page.getByText(/Your response has been recorded/i)).toBeVisible({ timeout: 20000 });
      } finally {
        await ctx.close();
      }
    }

    await submitQaForm(parentEmail, 'Synth Form Parent', '30–39', '3', 'Midfield');
    await submitQaForm(childEmail, 'Synth Form Child', 'Under 30', '2', 'Any / Flexible');

    // Verify both anonymous submissions arrived in Player Database Master [QA] Form Responses
    const sheetsOut = execFileSync('gsheets', ['readonly', 'list-sheets', qaCfg.profileSheetId], { encoding: 'utf8' });
    const targetTab = sheetsOut.includes('Form Responses 2') ? 'Form Responses 2' : 'Form Responses 1';
    const rowsOut = execFileSync('gsheets', ['readonly', 'read', qaCfg.profileSheetId, `${targetTab}!A1:H200`], {
      encoding: 'utf8',
    });
    expect(rowsOut.includes(parentEmail), `Expected ${parentEmail} in ${targetTab}`).toBe(true);
    expect(rowsOut.includes(childEmail), `Expected ${childEmail} in ${targetTab}`).toBe(true);
  });
});
