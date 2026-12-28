export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://api.drpits.com/api/v1'
    : 'http://127.0.0.1:8000/api/v1');

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface FetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

function extractErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const record = body as {
      error?: string | { message?: string };
      detail?: string;
      message?: string;
    };
    if (typeof record.error === 'string' && record.error) return record.error;
    if (record.error && typeof record.error === 'object' && record.error.message) {
      return record.error.message;
    }
    if (typeof record.detail === 'string' && record.detail) return record.detail;
    if (typeof record.message === 'string' && record.message) return record.message;
  }
  return `Request failed (${status})`;
}

export async function fetchWithRetry<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const { timeoutMs = 5000, retries = 1, ...fetchInit } = options;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        ...fetchInit,
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!res.ok) {
        if (res.status >= 500 && attempt < retries) {
          continue;
        }
        const errBody = await res.json().catch(() => ({}));
        throw new ApiError(extractErrorMessage(errBody, res.status), res.status);
      }

      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt === retries || err instanceof ApiError) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}
