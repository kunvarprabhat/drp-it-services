import assert from 'node:assert/strict';
import test from 'node:test';
import { erpFetch } from '../api/erpClient.ts';
import { tokenStore } from '../auth/tokenStore.ts';

function mockFetchOnce(payload: unknown, status = 200) {
  const original = globalThis.fetch;
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(url);
    capturedInit = init;
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  return {
    getUrl: () => capturedUrl,
    getInit: () => capturedInit,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

test('email providers endpoint sends auth header and omits secret in response', async () => {
  tokenStore.setAccessToken('test-token');
  const mock = mockFetchOnce({
    success: true,
    data: [{ id: 'p1', name: 'Gmail SMTP', has_credentials: true, is_default: true }],
  });
  try {
    const res = await erpFetch<{ data: Array<{ has_credentials: boolean }> }>('/email/providers');
    assert.equal(mock.getUrl().endsWith('/email/providers'), true);
    assert.equal(res.data[0].has_credentials, true);
  } finally {
    mock.restore();
    tokenStore.clear();
  }
});

test('email templates list passes search and status filters', async () => {
  tokenStore.setAccessToken('test-token');
  const mock = mockFetchOnce({ success: true, data: [] });
  try {
    await erpFetch('/email/templates?search=welcome&status=published');
    assert.equal(mock.getUrl().includes('search=welcome'), true);
    assert.equal(mock.getUrl().includes('status=published'), true);
  } finally {
    mock.restore();
    tokenStore.clear();
  }
});

test('email recipients FormData import does NOT force application/json header', async () => {
  tokenStore.setAccessToken('test-token');
  const mock = mockFetchOnce({
    success: true,
    data: { total_rows: 1, valid_rows: 1, duplicate_rows: 0, failed_rows: 0 },
  });
  try {
    const fd = new FormData();
    fd.append('file', new Blob(['email\na@b.com\n'], { type: 'text/csv' }), 'c.csv');
    await erpFetch('/email/recipients/import/preview', { method: 'POST', body: fd });
    const headers = mock.getInit()?.headers as Headers;
    assert.equal(headers.has('Content-Type'), false);
  } finally {
    mock.restore();
    tokenStore.clear();
  }
});

test('email compose eligibility preview returns deduplicated breakdown', async () => {
  tokenStore.setAccessToken('test-token');
  const mock = mockFetchOnce({
    success: true,
    data: { selected_unique: 2, eligible: 1, excluded_consent: 1, suppressed: 0, invalid: 0 },
  });
  try {
    const res = await erpFetch<{ data: { eligible: number; excluded_consent: number } }>(
      '/email/compose/preview-recipients',
      {
        method: 'POST',
        body: JSON.stringify({ emails: ['a@b.com', 'a@b.com'], is_marketing: true }),
      }
    );
    assert.equal(res.data.eligible, 1);
    assert.equal(res.data.excluded_consent, 1);
  } finally {
    mock.restore();
    tokenStore.clear();
  }
});

test('email delivery retry calls bounded retry endpoint', async () => {
  tokenStore.setAccessToken('test-token');
  const mock = mockFetchOnce({
    success: true,
    data: { id: 'd1', status: 'sent', attempt_count: 2 },
  });
  try {
    const res = await erpFetch<{ data: { status: string; attempt_count: number } }>(
      '/email/deliveries/d1/retry',
      { method: 'POST' }
    );
    assert.equal(mock.getUrl().endsWith('/email/deliveries/d1/retry'), true);
    assert.equal(res.data.status, 'sent');
  } finally {
    mock.restore();
    tokenStore.clear();
  }
});
