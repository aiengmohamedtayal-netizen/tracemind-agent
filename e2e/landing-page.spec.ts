import { expect, test } from '@playwright/test';

test('serves TraceMind landing page at / on desktop and navigates cleanly to /app and back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const landingConsoleErrors: string[] = [];
  const appConsoleErrors: string[] = [];
  const pageErrors: string[] = [];
  let inAppRoute = false;

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      if (inAppRoute) {
        appConsoleErrors.push(msg.text());
      } else {
        landingConsoleErrors.push(msg.text());
      }
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await page.goto('/');
  await expect(page).toHaveTitle(/TraceMind/);
  await expect(page.locator('#hero-canvas')).toBeVisible();
  await expect(page.locator('#site-header')).toBeVisible();
  await expect(page.locator('#site-footer')).toBeVisible();

  // Verify landing page design tokens are preserved and Tailwind workbench CSS did not leak.
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bodyBg).toBe('rgb(243, 172, 240)');
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);

  // Verify all 7 focused sections render on Overview and old conference clutter is gone.
  for (const secId of ['#hero', '#about', '#how-it-works', '#engines', '#architecture', '#security', '#launch']) {
    await expect(page.locator(secId)).toBeVisible();
  }
  await expect(page.locator('#poster-wall')).toHaveCount(0);
  await expect(page.locator('#badge-canvas')).toHaveCount(0);

  // Verify header section anchors scroll smoothly & Architecture SVG layer selector updates details.
  await page.locator('#header-nav').getByRole('link', { name: '(Engines)' }).click();
  await page.locator('#venue-room-list button[data-room="studio-b"]').click();
  await expect(page.locator('#venue-details')).toContainText('React 19 UI — Workbench /app');

  // Verify responsive tablet layout (768x1024) has zero horizontal overflow on Overview & Docs.
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Verify consolidated Docs route & anchor navigation + interactive tabs/modules/specs/FAQ.
  await page.locator('#header-nav').getByRole('link', { name: '(Docs)' }).click();
  await expect(page).toHaveURL(/#\/docs$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Documentation' })).toBeVisible();
  await expect(page.locator('#docs-controls')).toBeVisible();
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Switch pipeline phase tab
  await page.locator('#docs-phase-tabs button[data-phase="d2"]').click();
  await expect(page.locator('#docs-pipeline-body')).toContainText('Phase 02 — Score & Optimise');

  // Sort/filter core modules & expand linked specs
  await page.locator('#mod-sort-track').click();
  await page.locator('button[data-mod-toggle="bdi-agent"]').click();
  await expect(page.locator('[data-module-card="bdi-agent"]')).toContainText('Evidence → Belief → Goal → Plan');

  // Search specs and inspect highlighted match + expand row
  await page.locator('#docs-specs-search').fill('Argon2');
  await expect(page.locator('#docs-specs-count')).toContainText('Showing 2 of 18 specifications');
  await page.locator('#docs-specs-table-wrap button[data-spec-row="s04"]').click();
  await expect(page.locator('.talk-expand-row')).toContainText('pwdlib Argon2');
  await page.locator('#docs-specs-clear').click();

  // Verify BDI Agent section is present on Docs and reachable via anchor bar
  await page.locator('#docs-controls a[data-docsec="docs-agent"]').click();
  await expect(page.locator('#docs-agent')).toBeVisible();
  await expect(page.locator('#docs-agent')).toContainText('BDI Intelligent Agent');

  // Verify FAQ toggle-all and legacy hash compatibility routes
  await page.locator('#docs-faq-toggle-all').click();
  await expect(page.locator('#docs-faq-list details[open]')).toHaveCount(6);

  await page.goto('/#/pipeline');
  await expect(page.getByRole('heading', { level: 1, name: 'Documentation' })).toBeVisible();
  await page.goto('/#/capabilities/s13');
  await expect(page.locator('.talk-expand-row')).toContainText('DecisionTrace');
  await page.goto('/#/emblem');
  await expect(page.getByRole('heading', { level: 1, name: 'Nothing at this address.' })).toBeVisible();
  await page.goto('/');

  expect(landingConsoleErrors).toEqual([]);

  // Navigate to /app via primary header CTA.
  inAppRoute = true;
  await page.locator('.header-actions-desktop').getByRole('link', { name: 'Open App' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: /Sign in to TraceMind/i })).toBeVisible();

  // Return to / via the Home link on AuthGate.
  inAppRoute = false;
  await page.getByRole('link', { name: /Home/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#hero-canvas')).toBeVisible();
  expect(landingConsoleErrors).toEqual([]);

  // Navigate to /app via the Launch Workbench CTA in #launch.
  inAppRoute = true;
  await page.locator('#launch').getByRole('link', { name: 'Launch Workbench' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: /Sign in to TraceMind/i })).toBeVisible();

  // Verify /app/ and /app/* routes also serve app.html cleanly without falling back to landing page.
  await page.goto('/app/');
  await expect(page.getByRole('heading', { name: /Sign in to TraceMind/i })).toBeVisible();
  await page.goto('/app/workbench');
  await expect(page.getByRole('heading', { name: /Sign in to TraceMind/i })).toBeVisible();

  // Unauthenticated /app triggers expected 401 on /api/auth/refresh; ensure no other console errors occurred.
  const unexpectedAppErrors = appConsoleErrors.filter(
    (text) => !text.includes('status of 401 (Unauthorized)'),
  );
  expect(unexpectedAppErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('serves TraceMind landing page at / on mobile (390x844) and navigates to /app without errors', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const landingConsoleErrors: string[] = [];
  const appConsoleErrors: string[] = [];
  const pageErrors: string[] = [];
  let inAppRoute = false;

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      if (inAppRoute) {
        appConsoleErrors.push(msg.text());
      } else {
        landingConsoleErrors.push(msg.text());
      }
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await page.goto('/');
  await expect(page.locator('#hero-canvas')).toBeVisible();

  const landingOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(landingOverflow).toBe(false);

  // Open mobile menu overlay and launch /app.
  await page.locator('#menu-open-btn').click();
  await expect(page.locator('#menu')).toHaveClass(/is-open/);
  await expect(page.locator('#menu').getByRole('link', { name: '(GitHub repo)' })).toBeVisible();
  expect(landingConsoleErrors).toEqual([]);

  inAppRoute = true;
  await page.locator('#menu-tickets-btn').click();

  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: /Sign in to TraceMind/i })).toBeVisible();

  const appOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(appOverflow).toBe(false);

  const unexpectedAppErrors = appConsoleErrors.filter(
    (text) => !text.includes('status of 401 (Unauthorized)'),
  );
  expect(unexpectedAppErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
