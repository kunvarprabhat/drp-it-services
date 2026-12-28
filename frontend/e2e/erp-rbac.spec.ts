import { expect, test } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import {
  E2E_STAFF_EMAIL,
  E2E_STAFF_PASSWORD,
  hasStaffCredentials,
} from './fixtures/env';

test.describe('ERP RBAC Browser Enforcement', () => {
  test('restricted user sees permission-denied state and cannot manage roles', async ({
    page,
  }) => {
    test.skip(
      !hasStaffCredentials(),
      'Requires dedicated non-admin test account via E2E_STAFF_EMAIL and E2E_STAFF_PASSWORD.'
    );

    await loginAs(page, E2E_STAFF_EMAIL, E2E_STAFF_PASSWORD);
    await page.goto('/erp/roles');
    await expect(page.getByText(/restricted|permission/i).first()).toBeVisible();
  });
});
