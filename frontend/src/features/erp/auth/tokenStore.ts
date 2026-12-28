/**
 * Strictly in-memory token store for ERP sessions.
 *
 * Security note: The FastAPI backend returns JWTs in JSON bodies rather than
 * HttpOnly cookies. To avoid exposing refresh tokens to XSS via localStorage or
 * sessionStorage, tokens are held only in JavaScript memory.
 */
let _accessToken: string | null = null;
let _refreshToken: string | null = null;

export const tokenStore = {
  getAccessToken(): string | null {
    return _accessToken;
  },
  getRefreshToken(): string | null {
    return _refreshToken;
  },
  setTokens(accessToken: string, refreshToken: string): void {
    _accessToken = accessToken;
    _refreshToken = refreshToken;
  },
  clear(): void {
    _accessToken = null;
    _refreshToken = null;
  },
};
