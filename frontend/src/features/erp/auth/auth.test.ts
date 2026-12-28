import assert from 'node:assert/strict';
import test from 'node:test';
import { erpFetch, setErpAuthFailureHandler } from '../api/erpClient.ts';
import { ERP_NAV_ITEMS, filterNavItemsForUser } from '../navigation.ts';
import { loginRequest, logoutRequest, validateLoginInput } from './authService.ts';
import { tokenStore } from './tokenStore.ts';

test('validateLoginInput rejects invalid email and empty password', () => {
  assert.match(validateLoginInput('not-an-email', 'secret') ?? '', /valid work email/i);
  assert.match(validateLoginInput('user@drpits.com', '') ?? '', /password/i);
  assert.equal(validateLoginInput('user@drpits.com', 'StrongPass#2026'), null);
});

test('filterNavItemsForUser enforces RBAC permissions and company admin bypass', () => {
  assert.equal(filterNavItemsForUser(ERP_NAV_ITEMS, null).length, 0);

  const adminNav = filterNavItemsForUser(ERP_NAV_ITEMS, {
    is_company_admin: true,
    permissions: [],
  });
  assert.equal(adminNav.length, ERP_NAV_ITEMS.length);

  const hrNav = filterNavItemsForUser(ERP_NAV_ITEMS, {
    is_company_admin: false,
    permissions: ['employees:read'],
  });
  assert.deepEqual(
    hrNav.map((i) => i.id),
    ['dashboard', 'employees', 'settings']
  );
});

test('loginRequest stores tokens in memory, fetches /auth/me, and logoutRequest clears tokens', async () => {
  tokenStore.clear();
  const originalFetch = globalThis.fetch;
  let logoutCalled = false;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/auth/login')) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            access_token: 'acc-1',
            refresh_token: 'ref-1',
            token_type: 'bearer',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.endsWith('/auth/me')) {
      const headers = new Headers(init?.headers);
      assert.equal(headers.get('Authorization'), 'Bearer acc-1');
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            user_id: 'u-1',
            email: 'admin@drpits.com',
            is_company_admin: true,
            is_company_wide: true,
            roles: ['company_admin'],
            permissions: [],
            branch_ids: [],
            department_ids: [],
            default_branch_id: null,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.endsWith('/auth/logout')) {
      logoutCalled = true;
      return new Response(JSON.stringify({ success: true, data: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('{}', { status: 404 });
  }) as typeof fetch;

  try {
    const me = await loginRequest({ email: 'admin@drpits.com', password: 'Secret' });
    assert.equal(me.email, 'admin@drpits.com');
    assert.equal(tokenStore.getAccessToken(), 'acc-1');
    assert.equal(tokenStore.getRefreshToken(), 'ref-1');

    await logoutRequest();
    assert.equal(logoutCalled, true);
    assert.equal(tokenStore.getAccessToken(), null);
    assert.equal(tokenStore.getRefreshToken(), null);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('erpFetch performs single-flight refresh on concurrent 401s and avoids infinite loops', async () => {
  tokenStore.setTokens('expired-acc', 'ref-valid');
  const originalFetch = globalThis.fetch;
  let refreshCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/auth/refresh')) {
      refreshCount += 1;
      await new Promise((r) => setTimeout(r, 15));
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            access_token: 'acc-fresh',
            refresh_token: 'ref-fresh',
            token_type: 'bearer',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === 'Bearer acc-fresh') {
      assert.equal(headers.get('X-Branch-Id'), 'branch-1');
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: { message: 'Unauthorized' } }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const [r1, r2] = await Promise.all([
      erpFetch<{ ok: boolean }>('/employees', { branchId: 'branch-1' }),
      erpFetch<{ ok: boolean }>('/employees', { branchId: 'branch-1' }),
    ]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(refreshCount, 1);
    assert.equal(tokenStore.getRefreshToken(), 'ref-fresh');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('erpFetch clears tokens and invokes auth failure handler when refresh fails', async () => {
  tokenStore.setTokens('expired-acc', 'revoked-ref');
  const originalFetch = globalThis.fetch;
  let failureHandled = false;
  setErpAuthFailureHandler(() => {
    failureHandled = true;
  });

  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: { message: 'Unauthorized' } }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    await assert.rejects(() => erpFetch('/auth/me'), /Unauthorized/);
    assert.equal(failureHandled, true);
    assert.equal(tokenStore.getAccessToken(), null);
    assert.equal(tokenStore.getRefreshToken(), null);
  } finally {
    setErpAuthFailureHandler(null);
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
