const { test, expect } = require('@playwright/test');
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

      // Final cleanup of synthetic test registration
      await checkPlayerEmail(verifiedApp, synthPlayers[0].email);
      await cancelIfRegistered(p1, verifiedApp);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });
});
