import assert from 'node:assert/strict';
import test from 'node:test';
import { setErpAuthFailureHandler } from '../api/erpClient.ts';
import { tokenStore } from '../auth/tokenStore.ts';
import { computeActiveUsersMetric, fetchDashboardData } from './dashboardService.ts';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('computeActiveUsersMetric returns exact active count when total <= items.length', () => {
  const metric = computeActiveUsersMetric({
    items: [
      { id: 'u1', email: 'a@drpits.com', is_active: true, employee_id: null, roles: [], created_at: '2026-01-01T00:00:00Z' },
      { id: 'u2', email: 'b@drpits.com', is_active: false, employee_id: null, roles: [], created_at: '2026-01-01T00:00:00Z' },
      { id: 'u3', email: 'c@drpits.com', is_active: true, employee_id: null, roles: [], created_at: '2026-01-01T00:00:00Z' },
    ],
    total: 3,
    page: 1,
    page_size: 100,
    total_pages: 1,
  });

  assert.equal(metric.state, 'ok');
  assert.equal(metric.value, 2);
});

test('computeActiveUsersMetric returns unavailable when total > items.length', () => {
  const metric = computeActiveUsersMetric({
    items: [
      { id: 'u1', email: 'a@drpits.com', is_active: true, employee_id: null, roles: [], created_at: '2026-01-01T00:00:00Z' },
    ],
    total: 105,
    page: 1,
    page_size: 100,
    total_pages: 2,
  });

  assert.equal(metric.state, 'unavailable');
  assert.equal(metric.value, null);
  assert.match(metric.note ?? '', /105 total users/);
});

test('fetchDashboardData maps company, branches, employees, users, and audit logs', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/erp/company')) {
      return jsonResponse({
        success: true,
        data: { id: 'c1', name: 'DRP IT Services', code: 'DRP', legal_name: 'DRP IT Services Pvt Ltd', is_active: true },
      });
    }
    if (url.includes('/branches')) {
      return jsonResponse({ success: true, data: { items: [], total: 4, page: 1, page_size: 1, total_pages: 4 } });
    }
    if (url.includes('/employees') && url.includes('employment_status=active')) {
      return jsonResponse({ success: true, data: { items: [], total: 18, page: 1, page_size: 1, total_pages: 18 } });
    }
    if (url.includes('/employees')) {
      return jsonResponse({
        success: true,
        data: {
          items: [
            {
              id: 'e1',
              employee_code: 'EMP-001',
              first_name: 'Aarav',
              last_name: 'Sharma',
              work_email: 'aarav@drpits.com',
              employment_status: 'active',
              employment_type: 'full_time',
              joining_date: '2026-01-10',
              primary_branch_id: 'b1',
              department_id: null,
              designation_id: null,
              is_active: true,
            },
          ],
          total: 22,
          page: 1,
          page_size: 5,
          total_pages: 5,
        },
      });
    }
    if (url.includes('/users')) {
      return jsonResponse({
        success: true,
        data: {
          items: [
            { id: 'u1', email: 'a@drpits.com', is_active: true, employee_id: 'e1', roles: [], created_at: '2026-01-01T00:00:00Z' },
          ],
          total: 1,
          page: 1,
          page_size: 100,
          total_pages: 1,
        },
      });
    }
    if (url.includes('/audit-logs')) {
      return jsonResponse({
        success: true,
        data: {
          items: [
            {
              id: 'a1',
              actor_user_id: 'u1',
              action: 'employee.create',
              resource_type: 'employee',
              resource_id: 'e1',
              branch_id: 'b1',
              created_at: '2026-02-01T10:00:00Z',
            },
          ],
          total: 1,
          page: 1,
          page_size: 6,
          total_pages: 1,
        },
      });
    }
    throw new Error(`Unexpected URL: ${url}`);
  }) as typeof fetch;

  try {
    const data = await fetchDashboardData({
      user: { is_company_admin: true, permissions: [] },
      branchId: 'ALL',
    });

    assert.equal(data.company?.name, 'DRP IT Services');
    assert.deepEqual(data.totalBranches, { value: 4, state: 'ok', note: 'Active company branches' });
    assert.deepEqual(data.totalEmployees, { value: 22, state: 'ok', note: 'Company-wide' });
    assert.deepEqual(data.activeEmployees, { value: 18, state: 'ok', note: 'Active company-wide' });
    assert.equal(data.activeUsers.value, 1);
    assert.equal(data.recentEmployees.length, 1);
    assert.equal(data.recentEmployees[0]?.employee_code, 'EMP-001');
    assert.equal(data.recentActivities.length, 1);
    assert.equal(data.recentActivities[0]?.action, 'employee.create');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('fetchDashboardData sends branch_id and X-Branch-Id when branch is selected and omits for ALL', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;
  const seenCalls: Array<{ url: string; branchHeader: string | null }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    seenCalls.push({ url: String(input), branchHeader: headers.get('X-Branch-Id') });
    return jsonResponse({ success: true, data: { items: [], total: 0, page: 1, page_size: 5, total_pages: 0 } });
  }) as typeof fetch;

  try {
    await fetchDashboardData({
      user: { is_company_admin: false, permissions: ['employees:read', 'audit:read'] },
      branchId: 'branch-1',
    });

    assert.equal(seenCalls.length, 3);
    for (const call of seenCalls) {
      assert.match(call.url, /branch_id=branch-1/);
      assert.equal(call.branchHeader, 'branch-1');
    }

    seenCalls.length = 0;
    await fetchDashboardData({
      user: { is_company_admin: false, permissions: ['employees:read'] },
      branchId: 'ALL',
    });

    assert.equal(seenCalls.length, 2);
    for (const call of seenCalls) {
      assert.doesNotMatch(call.url, /branch_id=/);
      assert.equal(call.branchHeader, null);
    }
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('fetchDashboardData skips unauthorized endpoints and handles partial API failures + empty states', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.includes('/audit-logs')) {
      return jsonResponse({ detail: 'Audit service unavailable' }, 500);
    }
    return jsonResponse({ success: true, data: { items: [], total: 0, page: 1, page_size: 5, total_pages: 0 } });
  }) as typeof fetch;

  try {
    const data = await fetchDashboardData({
      user: { is_company_admin: false, permissions: ['employees:read', 'audit:read'] },
      branchId: null,
    });

    assert.equal(calledUrls.some((u) => u.includes('/erp/company')), false);
    assert.equal(calledUrls.some((u) => u.includes('/branches')), false);
    assert.equal(calledUrls.some((u) => u.includes('/users')), false);

    assert.equal(data.totalBranches.state, 'forbidden');
    assert.equal(data.activeUsers.state, 'forbidden');
    assert.equal(data.totalEmployees.value, 0);
    assert.equal(data.employeesState, 'ok');
    assert.equal(data.recentEmployees.length, 0);
    assert.equal(data.activitiesState, 'error');
    assert.match(data.activitiesError ?? '', /Audit service unavailable/);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('fetchDashboardData triggers auth failure handler on unrecoverable 401', async () => {
  tokenStore.setTokens('expired', 'ref-expired');
  const originalFetch = globalThis.fetch;
  let authFailureTriggered = false;
  setErpAuthFailureHandler(() => {
    authFailureTriggered = true;
  });

  globalThis.fetch = (async () => {
    return jsonResponse({ detail: 'Invalid or expired token' }, 401);
  }) as typeof fetch;

  try {
    const data = await fetchDashboardData({
      user: { is_company_admin: false, permissions: ['employees:read'] },
      branchId: null,
    });

    assert.equal(authFailureTriggered, true);
    assert.equal(data.employeesState, 'error');
    assert.match(data.employeesError ?? '', /Session expired|Invalid or expired token/);
  } finally {
    setErpAuthFailureHandler(null);
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
