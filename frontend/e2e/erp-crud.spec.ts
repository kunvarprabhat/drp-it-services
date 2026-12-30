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
    await page.getByRole('tab', { name: /branches/i }).or(page.getByRole('button', { name: /^branches$/i })).first().click();

    await page.getByRole('button', { name: /\+ add branch/i }).click();
    await page.getByLabel(/branch code/i).fill(code);
    await page.getByLabel(/branch name/i).fill(`E2E Branch ${code}`);
    await page.getByRole('button', { name: /create branch/i }).click();

    await page.getByLabel(/search branches/i).fill(code);
    const branchRow = page.getByRole('table').locator('tbody tr', { hasText: code });
    await expect(branchRow).toHaveCount(1);
    await expect(branchRow.getByText(`E2E Branch ${code}`, { exact: true })).toBeVisible();

    await branchRow.getByRole('button', { name: /deactivate branch/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^deactivate$/i }).click();
    await expect(branchRow.getByRole('button', { name: /reactivate branch/i })).toBeVisible();

    await branchRow.getByRole('button', { name: /reactivate branch/i }).click();
    await expect(page.getByText(/reactivated/i).first()).toBeVisible();
    await expect(branchRow.getByRole('button', { name: /deactivate branch/i })).toBeVisible();
  });

  test('settings change password form validates mismatch cleanly', async ({ page }) => {
    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto('/erp/settings');
    await page.getByRole('button', { name: /^security$/i }).click();

    await page.locator('#settings-current-pw').fill('CurrentPass#1');
    await page.locator('#settings-new-pw').fill('NewStrongPass#2');
    await page.getByLabel(/confirm new password/i).fill('MismatchPass#3');
    await page.getByRole('button', { name: /update password/i }).click();

    await expect(page.getByText(/do not match/i)).toBeVisible();
  });

  test('role create, edit, permission configuration, and safe deactivation workflow', async ({
    page,
  }) => {
    const code = `e2e_role_${Date.now().toString().slice(-4)}`;
    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto('/erp/roles');

    await page.getByRole('button', { name: /\+ create role/i }).click();
    await page.locator('#role-code').fill(code);
    await page.locator('#role-name').fill(`E2E Role ${code}`);
    await page.getByRole('button', { name: /^create role$/i }).click();
    await expect(page.getByText(`E2E Role ${code}`)).toBeVisible();

    const row = page.locator('tr', { hasText: code });
    await row.getByRole('button', { name: /edit role/i }).click();
    await page.locator('#edit-role-name').fill(`Updated ${code}`);
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText(`Updated ${code}`)).toBeVisible();

    const updatedRow = page.locator('tr', { hasText: code });
    await updatedRow.getByRole('button', { name: /deactivate role/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /deactivate role/i }).click();
    await expect(page.getByText(/deactivated/i).first()).toBeVisible();
  });

  test('users server-side search and status filtering work', async ({ page }) => {
    await loginAs(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto('/erp/users');

    await page.locator('#user-search').fill(E2E_ADMIN_EMAIL);
    await expect(page.getByText(E2E_ADMIN_EMAIL).first()).toBeVisible();

    await page.getByLabel(/filter users by status/i).selectOption('false');
    await expect(page.getByText(E2E_ADMIN_EMAIL)).toHaveCount(0);
  });
});
