import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, fetchWithRetry } from './httpClient.ts';

test('fetchWithRetry returns parsed JSON on 200 OK', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  try {
    const res = await fetchWithRetry<{ ok: boolean }>('https://example.com/api');
    assert.equal(res.ok, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchWithRetry retries once on 500 and succeeds on second attempt', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) {
      return new Response(JSON.stringify({ error: 'Temporary' }), { status: 500 });
    }
    return new Response(JSON.stringify({ recovered: true }), { status: 200 });
  };

  try {
    const res = await fetchWithRetry<{ recovered: boolean }>(
      'https://example.com/api',
      { retries: 1 }
    );
    assert.equal(calls, 2);
    assert.equal(res.recovered, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchWithRetry throws ApiError on 400 without retrying', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({ error: 'Bad request' }), { status: 400 });
  };

  try {
    await assert.rejects(
      () => fetchWithRetry('https://example.com/api', { retries: 1 }),
      (err: unknown) => err instanceof ApiError && err.status === 400
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchWithRetry extracts FastAPI nested error.message envelope', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Request validation failed.' },
      }),
      { status: 422 }
    );

  try {
    await assert.rejects(
      () => fetchWithRetry('https://example.com/api', { retries: 0 }),
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 422 &&
        err.message === 'Request validation failed.'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
