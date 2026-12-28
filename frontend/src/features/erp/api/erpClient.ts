import { API_BASE_URL, ApiError } from '../../../lib/api/httpClient.ts';
import { tokenStore } from '../auth/tokenStore.ts';
import type { ApiEnvelope, TokenPair } from '../auth/types.ts';

export interface ErpRequestOptions extends RequestInit {
  timeoutMs?: number;
  branchId?: string | null;
  skipAuth?: boolean;
  suppressErrorToast?: boolean;
  _retried?: boolean;
}

let _refreshInFlight: Promise<string | null> | null = null;
let _onAuthFailure: (() => void) | null = null;
let _onApiError: ((message: string) => void) | null = null;

export function setErpAuthFailureHandler(handler: (() => void) | null): void {
  _onAuthFailure = handler;
}

export function setErpApiErrorHandler(handler: ((message: string) => void) | null): void {
  _onApiError = handler;
}

function parseErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const rec = body as { error?: { message?: string } | string; detail?: string; message?: string };
    if (rec.error && typeof rec.error === 'object' && rec.error.message) {
      return rec.error.message;
    }
    if (typeof rec.error === 'string' && rec.error) return rec.error;
    if (typeof rec.detail === 'string' && rec.detail) return rec.detail;
    if (typeof rec.message === 'string' && rec.message) return rec.message;
  }
  return `Request failed (${status})`;
}

async function performSingleFlightRefresh(
  options: { notifyFailure?: boolean; allowCookieOnly?: boolean } = {}
): Promise<string | null> {
  const { notifyFailure = true, allowCookieOnly = false } = options;
  if (_refreshInFlight) {
    return _refreshInFlight;
  }

  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken && !allowCookieOnly) {
    return null;
  }

  _refreshInFlight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
        signal: controller.signal,
      });
      if (!res.ok) {
        tokenStore.clear();
        if (notifyFailure) _onAuthFailure?.();
        return null;
      }
      const envelope = (await res.json()) as ApiEnvelope<TokenPair>;
      tokenStore.setTokens(envelope.data.access_token, envelope.data.refresh_token);
      return envelope.data.access_token;
    } catch {
      tokenStore.clear();
      if (notifyFailure) _onAuthFailure?.();
      return null;
    } finally {
      clearTimeout(timer);
      _refreshInFlight = null;
    }
  })();

  return _refreshInFlight;
}

export async function refreshSessionSilent(): Promise<boolean> {
  const token = await performSingleFlightRefresh({
    notifyFailure: false,
    allowCookieOnly: true,
  });
  return token !== null;
}

export async function erpFetch<T>(
  path: string,
  options: ErpRequestOptions = {}
): Promise<T> {
  const {
    timeoutMs = 8000,
    branchId,
    skipAuth = false,
    suppressErrorToast = false,
    _retried = false,
    headers: customHeaders,
    ...fetchInit
  } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has('Content-Type') && fetchInit.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const accessToken = tokenStore.getAccessToken();
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    if (branchId && branchId !== 'ALL') {
      headers.set('X-Branch-Id', branchId);
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchInit,
      credentials: fetchInit.credentials ?? 'include',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 401 && !skipAuth && !_retried) {
      const nextAccess = await performSingleFlightRefresh();
      if (nextAccess) {
        return erpFetch<T>(path, { ...options, _retried: true });
      }
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg = parseErrorMessage(errBody, res.status);
      if (!suppressErrorToast) _onApiError?.(msg);
      throw new ApiError(msg, res.status);
    }

    return (await res.json()) as T;
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof ApiError) {
      throw err;
    }
    const networkErr =
      err instanceof Error ? err : new Error('Network request failed');
    if (!suppressErrorToast) _onApiError?.(networkErr.message);
    throw networkErr;
  }
}
