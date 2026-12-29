# F15.4 — FINAL SECURITY & PRODUCTION READINESS AUDIT REPORT

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Audit Mode:** Strictly Read-Only (no code/config modifications, no migrations, no database writes, no deployments, no commits/pushes, no secrets exposed)  
**Audit Date:** 2026-12-29  
**Audited Commit:** `2c63883e72209c4c08e8f075d9d9bbff99f63874` (`main`)

---

## 1. Executive Summary

An independent, read-only security and production-readiness audit was performed across the FastAPI backend, Next.js 16 frontend, PostgreSQL/Supabase pooling configuration, GitHub Actions CI run #11, and live production endpoints (safe `GET` requests only).

- **Critical Findings:** `0`
- **High Findings:** `0`
- **Medium Findings:** `2` (operational / architectural: serverless in-memory rate limiting, Next.js CSP unsafe directives)
- **Low Findings:** `2` (publicly exposed `/api/v1/docs` Swagger UI in production; unverified Vercel dashboard env vars)
- **Informational Findings:** `2` (HSTS `includeSubDomains` HTTPS hygiene; `refresh_token` remains in JSON body only for non-browser API clients)

**Final Production Readiness Decision:** **`READY WITH ACCEPTED RISKS`**

---

## 2. Git and CI Verification

| Check | Status | Evidence |
|---|---|---|
| Current branch | **VERIFIED** | `main` |
| Latest commit | **VERIFIED** | `2c63883e72209c4c08e8f075d9d9bbff99f63874` (`test(security): add F15.3 ERP security regression coverage`) |
| Git working tree | **VERIFIED** | Clean (no source modifications; only untracked `frontend/debug.log` ignored from commits) |
| GitHub Actions CI Run | **VERIFIED** | Workflow `ERP CI & E2E Verification` (#11) — **Success** (`2m 28s` total / `2m 20s` job) — https://github.com/kunvarprabhat/drp-it-services/actions/runs/52366679296 |
| Backend Ruff | **VERIFIED** | `All checks passed!` |
| Backend Pytest (PostgreSQL 16) | **VERIFIED** | `88 passed, 0 failed, 0 skipped, 3 warnings in 8.35s` |
| Frontend Unit Tests (Node 22) | **VERIFIED** | `39 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo` |
| Frontend ESLint, TypeScript & Build | **VERIFIED** | Passed in CI and locally (`41/41` static pages) |
| Playwright E2E (Chromium) | **VERIFIED** | `18 passed, 0 failed, 0 skipped (30.5s)` against isolated FastAPI + PostgreSQL 16 |

---

## 3. Backend Security Audit

| Control | Status | Evidence |
|---|---|---|
| Argon2id password hashing | **VERIFIED** | `backend-fastapi/src/drp/core/security.py` (`argon2.PasswordHasher`) |
| JWT signature, algo, exp & claims | **VERIFIED** | `HS256`, `iss`, `aud`, `iat`, `exp`, `jti`, `sub`, `type` enforced on decode |
| Access & refresh expiry | **VERIFIED** | `15 min` access / `7 days` refresh (`core/config.py:33-34`) |
| SQL injection protection | **VERIFIED** | Zero raw SQL `text(`, `execute(f`, `eval(`, `exec(`, `pickle`, or `subprocess` in `src/` |
| Input validation & pagination | **VERIFIED** | Strictly typed `UUID`, Pydantic v2 models, bounded `PaginationParams` |
| Error sanitization | **VERIFIED** | `exception_handlers.py` strips `"input"` from `422` validation errors and omits internal `reason` from HTTP `503` responses |
| Generic login errors | **VERIFIED** | Inactive users return `"Invalid email or password."` (`auth_use_cases.py:50-60`) |
| Append-only audit logging | **VERIFIED** | No update/delete methods on `AuditRepository`; captures `ip_address`, `user_agent`, `correlation_id` |

---

## 4. Frontend Security Audit

| Control | Status | Evidence |
|---|---|---|
| Access token storage | **VERIFIED** | Strictly in-memory (`frontend/src/features/erp/auth/tokenStore.ts`) |
| Refresh token handling | **VERIFIED** | Removed from `tokenStore.ts`, `authService.ts`, and `erpClient.ts`; browser relies exclusively on `HttpOnly` cookie |
| API client credentials | **VERIFIED** | `credentials: 'include'` and `X-Client-Type: browser` in `erpClient.ts` |
| Protected ERP routes | **VERIFIED** | All 7 ERP routes redirect unauthenticated users to `/erp/login` (verified in Chromium E2E) |
| XSS / Storage hygiene | **VERIFIED** | Zero auth tokens in `localStorage`/`sessionStorage`/`document.cookie`; single `dangerouslySetInnerHTML` in `JsonLd.tsx:118` uses `JSON.stringify` on static data |
| Public/ERP isolation | **VERIFIED** | Public routes (`/`, `/terms-and-conditions`, etc.) completely isolated from ERP auth state |

---

## 5. Authentication and Cookie Security

- **Login (`POST /api/v1/auth/login`)**: **VERIFIED** — Sets `drp_refresh_token` with `HttpOnly`, `Secure` (prod), `SameSite=none` (prod) / `lax` (dev), `Path=/api/v1/auth`. Omits `refresh_token` from browser JSON responses (`response_model_exclude_none=True`).
- **Refresh (`POST /api/v1/auth/refresh`)**: **VERIFIED** — Rotates SHA-256 hashed tokens with `with_for_update()` locking; reuse triggers full token family revocation (`401`).
- **Logout & Password Change**: **VERIFIED** — Clears `drp_refresh_token` cookie; password change revokes all refresh tokens and invalidates prior access JWTs via `token_iat < password_changed_at`.

---

## 6. RBAC and Branch Isolation

- **Default-deny enforcement**: **VERIFIED** — All 9 protected ERP route groups return `401` when unauthenticated (confirmed on live production and in tests).
- **Live DB resolution**: **VERIFIED** — Roles, permissions, and branch/department scopes are loaded fresh from PostgreSQL on every request (no stale JWT claims).
- **Branch & department isolation**: **VERIFIED** — Enforced across `employees`, `audit-logs`, `PATCH /branches/{id}`, `GET/POST/PATCH/deactivate/reactivate /departments`, and `GET/PATCH/status /users/{id}`, including company-wide (`branch_id=None`) protections and Company Admin account protection.
- **Privilege escalation protections**: **VERIFIED** — System roles cannot be edited or deactivated (`403`); non-admins cannot grant permissions they do not hold or assign company-wide roles.

---

## 7. Rate Limiting Assessment

- **Login (`10/min`), Refresh (`20/min`), Change Password (`10/min`), Admin mutations (`20/min`)**: **VERIFIED** — Tested locally (`429` assertions in `test_f15_3_security_regression.py`).
- **Serverless limitation (M-2)**: **PARTIALLY VERIFIED** — `InMemoryRateLimiter` is bounded (`max_keys=10_000`) and validates `X-Forwarded-For` IPs when `TRUST_PROXY_HEADERS=true`, but state is per-instance and resets on Vercel cold starts.

---

## 8. CSRF, CORS and Security Headers

- **CSRF Origin validation**: **VERIFIED** — `_verify_csrf_origin` accepts only configured origins (`cors_origin_list`), rejects malicious origins and `Origin: null` (`403`), and rejects missing `Origin` when relying on the `HttpOnly` refresh cookie (`403`).
- **CORS**: **VERIFIED** — Restricted origin list with `allow_credentials=True`; no `*` wildcard.
- **HSTS**: **VERIFIED LIVE** — `Strict-Transport-Security: max-age=31536000; includeSubDomains` returned on both `www.drpits.com` and `api.drpits.com`.
- **X-Content-Type-Options / X-Frame-Options**: **VERIFIED LIVE** — `nosniff` and `DENY` on every live response checked.
- **CSP**: **PARTIALLY VERIFIED** — Present on `www.drpits.com`, includes `'unsafe-inline' 'unsafe-eval'` in `script-src` for Next.js runtime compatibility.

---

## 9. Production Environment Verification

| Setting | Status | Notes |
|---|---|---|
| `ENVIRONMENT=production` | **VERIFIED** | Inferred from live `Strict-Transport-Security` header (emitted only when `settings.is_production` is true) |
| `JWT_SECRET_KEY` strong & non-default | **VERIFIED** | App startup fails in production otherwise (`validate_production_readiness`) |
| `DATABASE_URL` configured | **VERIFIED** | Live `/api/v1/health` and `/api/v1/company` return `200` |
| `CORS_ORIGINS` | **PARTIALLY VERIFIED** | Works with `www.drpits.com`; exact Vercel dashboard list not directly inspected |
| `TRUST_PROXY_HEADERS=true` | **NOT VERIFIED** | Vercel dashboard access unavailable during read-only audit; confirm manually in Vercel settings |

---

## 10. Live Production Smoke Tests (Safe `GET` Only)

| Endpoint | HTTP | HSTS | XCTO | XFO | CSP |
|---|---|---|---|---|---|
| `https://www.drpits.com/` | **200** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | PRESENT |
| `https://www.drpits.com/terms-and-conditions` | **200** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | PRESENT |
| `https://api.drpits.com/api/v1/health` | **200** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | ABSENT |
| `https://api.drpits.com/api/v1/docs` | **200** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | ABSENT |
| `https://api.drpits.com/api/v1/company` | **200** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | ABSENT |
| `https://api.drpits.com/api/v1/erp/company` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/branches` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/departments` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/designations` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/employees` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/users` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/roles` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/permissions` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |
| `https://api.drpits.com/api/v1/audit-logs` | **401** | `max-age=31536000; includeSubDomains` | `nosniff` | `DENY` | — |

Zero unexpected HTTP `5xx` responses observed.

---

## 11. Public Website Regression

- **Homepage (`https://www.drpits.com/`)**: **VERIFIED** (`200 OK`, security headers present, mobile/desktop verified in Playwright E2E).
- **Legal/Payment Gateway Page (`https://www.drpits.com/terms-and-conditions`)**: **VERIFIED** (`200 OK`).
- **Public Company API (`GET /api/v1/company`)**: **VERIFIED** (`200 OK`, unauthenticated access preserved).
- **ERP Auth Isolation**: **VERIFIED** (no ERP auth leakage into public routes).

---

## 12. Database and Operational Readiness

- **Serverless pooling**: **VERIFIED** — `should_use_null_pool()` selects `NullPool` on Vercel (`VERCEL` / `VERCEL_ENV`), sets `statement_cache_size=0` for Supabase pooler (`:6543` / `pooler.supabase.com`), `ssl="require"` for Supabase/Neon, and bounded `timeout=15`, `command_timeout=20` (`session.py:19-60`).
- **Session lifecycle**: **VERIFIED** — Async generators ensure sessions close cleanly; write-tracking avoids unnecessary commits on read-only requests.
- **Database unavailability handling**: **VERIFIED** — Returns sanitized HTTP `503 DATABASE_UNAVAILABLE` without leaking SQL or credentials.
- **Dependencies**: **VERIFIED** — `pip check` reports no broken requirements.

---

## 13. Findings by Severity

### Critical (`0`) / High (`0`)
None identified.

### Medium (`2`)
- **F15.4-M1 — Per-Instance Serverless Rate Limiting** (`backend-fastapi/src/drp/shared/middleware/rate_limit.py:20-61`): Resets on Vercel cold starts and is not shared across concurrent instances. *Blocks Production:* **No** (acceptable risk at initial company scale; migrate to distributed store when traffic grows).
- **F15.4-M2 — Permissive CSP `script-src`** (`frontend/next.config.ts:24-27`): Contains `'unsafe-inline' 'unsafe-eval'` for Next.js runtime compatibility without nonce middleware. *Blocks Production:* **No** (mitigated by strict React escaping, in-memory access token, and `HttpOnly` refresh cookie).

### Low (`2`)
- **F15.4-L1 — Public Swagger UI in Production** (`https://api.drpits.com/api/v1/docs`, `backend-fastapi/src/drp/main.py:20-23`): Exposes complete API schema publicly (`200 OK`). *Remediation:* Disable `docs_url`/`redoc_url`/`openapi_url` when `settings.is_production`. *Blocks Production:* **No**.
- **F15.4-L2 — `TRUST_PROXY_HEADERS` Unverified in Vercel Dashboard** (`backend-fastapi/src/drp/core/config.py:20`): Cannot verify live Vercel dashboard env value from a read-only local audit. *Remediation:* Confirm `TRUST_PROXY_HEADERS=true` in Vercel backend project settings. *Blocks Production:* **No**.

### Informational (`2`)
- **F15.4-I1 — HSTS `includeSubDomains`**: Confirm every subdomain under `drpits.com` serves valid HTTPS.
- **F15.4-I2 — Non-Browser `refresh_token` JSON Compatibility**: Returned only when no `Origin` and no `X-Client-Type: browser` header is present (`auth/presentation/routes.py`).

---

## 14. Recommended Remediation Roadmap

1. Confirm `TRUST_PROXY_HEADERS=true` in Vercel backend environment variables.
2. Disable `/api/v1/docs`, `/api/v1/redoc`, and `/api/v1/openapi.json` when `ENVIRONMENT=production` (if public API discovery is not desired).
3. Introduce distributed rate limiting (e.g., Upstash Redis) if brute-force attempts or concurrent user volume increase.
4. Evaluate nonce-based Next.js CSP middleware to remove `'unsafe-inline' 'unsafe-eval'` in a future hardening cycle.

---

## 15. Final Production Readiness Decision

**`READY WITH ACCEPTED RISKS`**

All core authentication, `HttpOnly` cookie refresh rotation/reuse detection, CSRF `Origin` protection, live DB RBAC, branch/department isolation, error sanitization, HSTS/security headers, serverless database pooling, public website isolation, and full CI checks (`88/88` backend, `39/39` frontend, `18/18` Playwright E2E) are verified passing with zero Critical or High findings.
