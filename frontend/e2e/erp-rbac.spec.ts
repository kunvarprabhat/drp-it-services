import { expect, test } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import {
  E2E_API_URL,
  E2E_STAFF_EMAIL,
  E2E_STAFF_PASSWORD,
  hasStaffCredentials,
} from './fixtures/env';

test.describe('ERP RBAC Browser Enforcement', () => {
  test('restricted user sees permission-denied state and backend rejects forbidden API calls', async ({
    page,
    request,
  }) => {
    test.skip(
      !hasStaffCredentials(),
      'Requires dedicated non-admin test account via E2E_STAFF_EMAIL and E2E_STAFF_PASSWORD.'
    );

    await loginAs(page, E2E_STAFF_EMAIL, E2E_STAFF_PASSWORD);
    await page.goto('/erp/roles');
    await expect(page.getByText(/restricted|permission/i).first()).toBeVisible();

    // Direct backend check: restricted user must receive 403 on /roles
    const loginRes = await request.post(`${E2E_API_URL}/auth/login`, {
      data: { email: E2E_STAFF_EMAIL, password: E2E_STAFF_PASSWORD },
    });
    expect(loginRes.ok()).toBe(true);
    const body = (await loginRes.json()) as { data: { access_token: string } };
    const forbiddenRoles = await request.get(`${E2E_API_URL}/roles`, {
      headers: { Authorization: `Bearer ${body.data.access_token}` },
    });
    expect(forbiddenRoles.status()).toBe(403);
  });
});
