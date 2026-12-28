import { expect, test } from '@playwright/test';
import { loginAs, trackConsoleAndNetworkErrors } from './fixtures/auth';
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  hasAdminCredentials,
} from './fixtures/env';

const PROTECTED_ERP_ROUTES = [
  '/erp',
  '/erp/organization',
  '/erp/employees',
  '/erp/users',
  '/erp/roles',
  '/erp/audit-logs',
  '/erp/settings',
];

test.describe('ERP Authentication & Route Protection', () => {
  test('login page renders cleanly on desktop and mobile with zero console errors', async ({
    page,
  }) => {
    const { consoleErrors, failedRequests } = trackConsoleAndNetworkErrors(page);
    await page.route('**/api/v1/auth/refresh', (r) =>
      r.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: { message: 'Unauthorized' } }),
      })
    );

    await page.goto('/erp/login');
    await expect(page.getByRole('heading', { name: /drp it services|sign in/i })).toBeVisible();
    await expect(page.locator('#erp-login-email')).toBeVisible();
    await expect(page.locator('#erp-login-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in|log in/i })).toBeVisible();

    // Check mobile viewport layout (no horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Ignore expected 401 console log from silent unauthenticated refresh probe
    const unexpectedErrors = consoleErrors.filter((msg) => !msg.includes('401'));
    expect(unexpectedErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('login form validates empty and invalid email inputs client-side', async ({ page }) => {
    await page.goto('/erp/login');
    const emailInput = page.locator('#erp-login-email');
    const passwordInput = page.locator('#erp-login-password');

    // Native required check prevents empty submission
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    expect(await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);

    await emailInput.fill('not-an-email');
    await passwordInput.fill('SomePass123!');
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    expect(await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    await expect(page).toHaveURL(/\/erp\/login/);
  });

  for (const route of PROTECTED_ERP_ROUTES) {
    test(`unauthenticated visit to ${route} redirects to /erp/login`, async ({ page }) => {
      // Avoid calling the remote production API during unauthenticated redirect checks
      await page.route('**/api/v1/auth/refresh', (r) =>
        r.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: { message: 'Unauthorized' } }),
        })
      );
      await page.goto(route);
      await expect(page).toHaveURL(/\/erp\/login/);
    });
  }

  test('valid login, refresh cookie persistence, and logout work end-to-end', async ({
    page,
  }) => {
    test.skip(
      !hasAdminCredentials(),
      'Requires dedicated test credentials via E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.'
    );

    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await expect(page.getByText(E2E_ADMIN_EMAIL)).toBeVisible();

    // Reload browser to verify HttpOnly refresh cookie restores session
    await page.reload();
    await expect(page).toHaveURL(/\/erp\/?$/);
    await expect(page.getByText(E2E_ADMIN_EMAIL)).toBeVisible();

    // Logout clears session and blocks protected routes (open profile dropdown first)
    await page.getByRole('button', { name: /company admin|erp staff/i }).click();
    await page.getByRole('menuitem', { name: /logout|log out|sign out/i }).click();
    await expect(page).toHaveURL(/\/erp\/login/);

    await page.goto('/erp/employees');
    await expect(page).toHaveURL(/\/erp\/login/);
  });

  test('invalid credentials display a controlled error message', async ({ page }) => {
    test.skip(
      !hasAdminCredentials(),
      'Requires dedicated test backend configured with E2E_ADMIN_EMAIL.'
    );

    await page.goto('/erp/login');
    await page.locator('#erp-login-email').fill(E2E_ADMIN_EMAIL);
    await page.locator('#erp-login-password').fill('DefinitelyWrong#Password999');
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    await expect(page.getByText(/invalid|incorrect|unauthorized|failed/i).first()).toBeVisible();
  });
});
