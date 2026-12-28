import { expect, test } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import {
  canRunMutations,
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
} from './fixtures/env';

test.describe('ERP CRUD, Search, Filters & Settings Workflows (Test DB Only)', () => {
  test.beforeEach(() => {
    test.skip(
      !canRunMutations(),
      'Blocked for safety: requires E2E_ALLOW_MUTATIONS=true, local E2E_API_URL, and dedicated E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.'
    );
  });

  test('organization branch create, search, deactivate, and reactivate workflow', async ({
    page,
  }) => {
    const code = `E2E${Date.now().toString().slice(-4)}`;
    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto('/erp/organization');

    await page.getByRole('button', { name: /\+ add branch/i }).click();
    await page.getByLabel(/branch code/i).fill(code);
    await page.getByLabel(/branch name/i).fill(`E2E Branch ${code}`);
    await page.getByRole('button', { name: /create branch/i }).click();

    await page.getByLabel(/search branches/i).fill(code);
    await expect(page.getByText(`E2E Branch ${code}`)).toBeVisible();

    await page.getByRole('button', { name: /deactivate/i }).first().click();
    await page.getByRole('button', { name: /^deactivate$/i }).click();
    await expect(page.getByRole('button', { name: /reactivate/i }).first()).toBeVisible();

    await page.getByRole('button', { name: /reactivate/i }).first().click();
    await expect(page.getByText(/reactivated/i).first()).toBeVisible();
  });

  test('settings change password form validates mismatch cleanly', async ({ page }) => {
    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto('/erp/settings');

    await page.getByLabel(/current password/i).fill('CurrentPass#1');
    await page.getByLabel(/^new password$/i).fill('NewStrongPass#2');
    await page.getByLabel(/confirm new password/i).fill('MismatchPass#3');
    await page.getByRole('button', { name: /update password/i }).click();

    await expect(page.getByText(/do not match/i)).toBeVisible();
  });
});
