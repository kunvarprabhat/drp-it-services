/**
 * Strictly in-memory access token store for ERP sessions.
 *
 * Security note: Refresh tokens are managed exclusively by FastAPI inside an
 * HttpOnly cookie (drp_refresh_token) and are never stored in JavaScript memory,
 * localStorage, or sessionStorage.
 */
let _accessToken: string | null = null;

export const tokenStore = {
  getAccessToken(): string | null {
    return _accessToken;
  },
  setAccessToken(accessToken: string): void {
    _accessToken = accessToken;
  },
  // Backward-compatible helper for callers/tests; ignores any second argument.
  setTokens(accessToken: string, _ignoredRefreshToken?: string): void {
    void _ignoredRefreshToken;
    _accessToken = accessToken;
  },
  clear(): void {
    _accessToken = null;
  },
};
