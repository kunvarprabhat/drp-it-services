import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenStore } from '../auth/tokenStore.ts';
import {
  auditLogService,
  formatAuditMetadata,
  normalizeDateBoundary,
} from './api/auditLogService.ts';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('normalizeDateBoundary and formatAuditMetadata handle dates, nulls, and sensitive keys', () => {
  assert.equal(normalizeDateBoundary('2026-12-01', 'start'), '2026-12-01T00:00:00Z');
  assert.equal(normalizeDateBoundary('2026-12-31', 'end'), '2026-12-31T23:59:59Z');
  assert.equal(normalizeDateBoundary('', 'start'), null);

  assert.equal(formatAuditMetadata(null), '—');
  assert.equal(formatAuditMetadata({}), '—');

  const formatted = formatAuditMetadata({
    first_name: 'Aarav',
    password_hash: 'secret-hash',
    nested: { refresh_token: 'raw-token' },
  });
  assert.match(formatted, /Aarav/);
  assert.match(formatted, /\[REDACTED\]/);
  assert.doesNotMatch(formatted, /secret-hash/);
  assert.doesNotMatch(formatted, /raw-token/);
});

test('listAuditLogs constructs server-side query params, X-Branch-Id, and maps null fields', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.match(url, /page=2/);
    assert.match(url, /page_size=20/);
    assert.match(url, /actor_user_id=u-1/);
    assert.match(url, /action=auth.login/);
    assert.match(url, /resource_type=user/);
    assert.match(url, /branch_id=b-1/);
    assert.match(url, /date_from=2026-12-01T00%3A00%3A00Z/);
    assert.match(url, /date_to=2026-12-31T23%3A59%3A59Z/);
    assert.equal(headers.get('X-Branch-Id'), 'b-1');

    return jsonResponse({
      success: true,
      data: {
        items: [
          {
            id: 'log-1',
            actor_user_id: null,
            action: 'auth.login',
            resource_type: 'user',
            resource_id: null,
            company_id: 'c-1',
            branch_id: null,
            department_id: null,
            before_data: null,
            after_data: { email: 'admin@drpits.com' },
            ip_address: null,
            user_agent: null,
            correlation_id: null,
            created_at: '2026-12-15T10:00:00Z',
          },
        ],
        total: 42,
        page: 2,
        page_size: 20,
        total_pages: 3,
      },
    });
  }) as typeof fetch;

  try {
    const res = await auditLogService.listAuditLogs({
      page: 2,
      pageSize: 20,
      actorUserId: 'u-1',
      action: 'auth.login',
      resourceType: 'user',
      branchId: 'b-1',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
      activeBranchId: 'b-1',
    });

    assert.equal(res.total, 42);
    assert.equal(res.total_pages, 3);
    assert.equal(res.items[0]?.actor_user_id, null);
    assert.equal(res.items[0]?.before_data, null);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('listAuditLogs omits branch_id and X-Branch-Id for ALL and surfaces 403 error', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.doesNotMatch(url, /branch_id=/);
    assert.equal(headers.get('X-Branch-Id'), null);
    return jsonResponse({ detail: 'Missing audit:read permission' }, 403);
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => auditLogService.listAuditLogs({ activeBranchId: 'ALL' }),
      /Missing audit:read permission/
    );
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('F12.1 listAuditLogs passes search query parameter to backend', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    assert.match(url, /search=login_success/);
    return jsonResponse({
      success: true,
      data: { items: [], total: 0, page: 1, page_size: 20, total_pages: 0 },
    });
  }) as typeof fetch;

  try {
    const res = await auditLogService.listAuditLogs({ search: 'login_success' });
    assert.equal(res.total, 0);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
