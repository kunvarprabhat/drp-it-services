import { expect, test } from '@playwright/test';
import { loginAs, trackConsoleAndNetworkErrors } from './fixtures/auth';
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  hasAdminCredentials,
} from './fixtures/env';

test.describe('ERP Navigation & Public Website Regression', () => {
  test('public website homepage renders cleanly with zero console or 5xx errors', async ({
    page,
  }) => {
    const { consoleErrors, failedRequests } = trackConsoleAndNetworkErrors(page);

    await page.goto('/');
    await expect(page).toHaveTitle(/DRP IT Services/i);
    await expect(page.getByRole('link', { name: /login|erp/i }).first()).toBeVisible();

    // Verify mobile viewport does not overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('authenticated sidebar navigates cleanly across all ERP sections', async ({ page }) => {
    test.skip(
      !hasAdminCredentials(),
      'Requires dedicated test credentials via E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.'
    );

    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    const { consoleErrors, failedRequests } = trackConsoleAndNetworkErrors(page);

    const navTargets = [
      { label: /organization/i, url: /\/erp\/organization/, heading: /organization/i },
      { label: /employees/i, url: /\/erp\/employees/, heading: /employees/i },
      { label: /users|user management/i, url: /\/erp\/users/, heading: /user management/i },
      { label: /roles/i, url: /\/erp\/roles/, heading: /roles & permissions/i },
      { label: /audit logs/i, url: /\/erp\/audit-logs/, heading: /audit logs/i },
      { label: /settings/i, url: /\/erp\/settings/, heading: /settings/i },
      { label: /dashboard/i, url: /\/erp\/?$/, heading: /welcome|dashboard/i },
    ];

    for (const target of navTargets) {
      await page.getByRole('link', { name: target.label }).first().click();
      await expect(page).toHaveURL(target.url);
      await expect(page.getByRole('heading', { name: target.heading }).first()).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
});
