# F16 — Comprehensive Production Security Audit

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Audit Date:** 2026-12-29  
**Audit Mode:** Strictly Read-Only (zero source edits, zero production migrations, zero emails sent, zero secrets exposed, zero commits/pushes)  
**Audited Branch / HEAD:** `main` (`69ffcd9` — `feat(erp-ui): add tabbed settings, action icons, email submenu, and dashboard charts`)  
**Live Database Revision:** `b8c9d0e1f2a3 (head)` (`a7b8c9d0e1f2` & `b8c9d0e1f2a3` applied earlier in session)  
**Previous Audit Baseline:** `F15_4_SECURITY_AUDIT_REPORT.md` (commit `2c63883`)

> **Disclaimer:** This is an engineering source-code and configuration security audit. It is **not** a formal compliance certification (ISO 27001, SOC 2, DPDP) or an independent third-party penetration test.

---

## 1. Executive Summary

A comprehensive, evidence-based security audit was performed across all 18 requested domains covering the FastAPI backend, Next.js 16 frontend, PostgreSQL/Supabase models & migrations, Employee E2 extensions, Dynamic Email Management, SMTP adapters, document storage, export utilities, CI/CD, and Vercel deployment configuration.

| Severity | Count | Production Blocking? |
|---|---:|---|
| **Critical** | `0` | — |
| **High** | `2` | Conditional (blocks enabling sensitive Employee E2 / Document Upload features until resolved) |
| **Medium** | `4` | No for core ERP; **recommended before scaling / enabling SMTP & Email automation** |
| **Low** | `4` | No |
| **Informational** | `3` | No |

### Security Score: **79 / 100** *(Good Foundation, Targeted Hardening Needed)*

**Transparent Scoring Methodology:**
- Base score: `100`
- Critical (`-15` each): `0 × 15 = 0`
- High (`-5` each): `2 × 5 = -10`
- Medium (`-2` each): `4 × 2 = -8`
- Low (`-0.75` each): `4 × 0.75 = -3`
- **Total:** `100 - 0 - 10 - 8 - 3 = 79 / 100`

### Final Decision: **`CONDITIONAL GO (CORE ERP) / NO-GO FOR EMPLOYEE DOCUMENT UPLOADS & ENCRYPTED SMTP UNTIL H1 & H2 ARE RESOLVED`**

- **Core ERP** (Auth, RBAC, Organization, Employees read/list, Users, Roles, Audit Logs, Settings, Email Dashboard/Templates UI): **Verified working on live production (`41/41` HTTP `200`)** with zero Critical issues.
- **Conditional blockers before full E2 & Email production activation:** Configure `FIELD_ENCRYPTION_KEY` + `EMAIL_QUEUE_CRON_SECRET` in Vercel production env vars (`F16-H1`), and replace `LocalPrivateDocumentStorage` with persistent private object storage (Supabase Storage / S3) before enabling Employee document uploads (`F16-H2`).

---

## 2. Findings by Severity

### High (`2`)

#### F16-H1 — `FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET` Not Enforced at Startup / Missing Locally
- **Location:**
  - `backend-fastapi/src/drp/core/config.py:38, 69-82`
  - `backend-fastapi/src/drp/core/sensitive_data.py:63-80`
  - `backend-fastapi/src/drp/modules/emails/presentation/routes.py:2182-2189`
- **Evidence:** Both variables are missing from local `.env` (presence check only; no values printed). `validate_production_readiness()` checks `JWT_SECRET_KEY` and `DATABASE_URL` at startup, but does **not** check `FIELD_ENCRYPTION_KEY` or `EMAIL_QUEUE_CRON_SECRET`. Endpoints fail closed with HTTP `503` at runtime when invoked.
- **Impact:** Fail-closed design prevents plaintext storage (good), **however** production Employee E2 identity/bank encryption and Email provider password storage/queue processing remain unusable until explicitly provisioned in Vercel production environment variables.
- **Remediation:** Generate and configure a dedicated 32-byte urlsafe base64 `FIELD_ENCRYPTION_KEY` and strong random `EMAIL_QUEUE_CRON_SECRET` in Vercel backend env vars (and keep offline encrypted backup of `FIELD_ENCRYPTION_KEY` — losing it renders encrypted Aadhaar/PAN/bank/SMTP fields unrecoverable).

#### F16-H2 — Ephemeral Local Filesystem Used for Private Employee Document Storage on Vercel
- **Location:**
  - `backend-fastapi/src/drp/modules/employees/presentation/extended_routes.py:58-60`
  - `backend-fastapi/src/drp/shared/storage/document_storage.py:62-101`
- **Evidence:**
  ```python
  _default_storage: DocumentStorageBackend = LocalPrivateDocumentStorage(
      Path("private_uploads").resolve()
  )
  ```
- **Impact:** While `LocalPrivateDocumentStorage` properly validates magic bytes, MIME type, 5 MB size cap, and path traversal, Vercel serverless filesystems are **ephemeral and read-only** outside `/tmp`. Uploaded employee documents will either fail to write or disappear across function invocations/instances.
- **Remediation:** Implement a `SupabasePrivateStorageBackend` or `S3PrivateStorageBackend` adhering to `DocumentStorageBackend` and select it automatically when `settings.is_production` or `settings.is_serverless` is true.

---

### Medium (`4`)

#### F16-M1 — Missing SSRF / Private-IP Validation & Plaintext `NONE` Mode in SMTP Adapter
- **Location:** `backend-fastapi/src/drp/modules/emails/application/services/smtp_adapter.py:50-70`
- **Evidence:** `BaseSmtpAdapter._open_client()` passes `self._provider.smtp_host` and `smtp_port` directly to `smtplib.SMTP` / `SMTP_SSL` without blocking loopback (`127.0.0.1`/`::1`), link-local/metadata (`169.254.169.254`), or RFC1918 private networks. It also permits `encryption_mode == "NONE"` without rejecting it in production.
- **Impact:** An authenticated admin with `emails:manage` permission could perform internal TCP port/service probing via **Test Connection**, or accidentally transmit SMTP credentials in plaintext if `NONE` encryption is selected.
- **Remediation:** Resolve DNS and reject loopback/private/link-local/multicast/reserved IPs in production before opening sockets; reject `encryption_mode == "NONE"` when `settings.is_production` is true.

#### F16-M2 — Per-Instance In-Memory Rate Limiting *(Carried forward from F15.4-M1)*
- **Location:** `backend-fastapi/src/drp/shared/middleware/rate_limit.py:20-61`
- **Evidence:** `InMemoryRateLimiter` (`max_keys=10_000`) resets on Vercel cold starts and is not shared across concurrent serverless instances.
- **Impact:** Distributed brute-force attacks spanning multiple Vercel instances or cold starts can exceed configured `10/min` login limits.
- **Remediation:** Add a distributed backend (e.g., Upstash Redis) implementing `RateLimiterBackend` when traffic scales.

#### F16-M3 — Unrate-Limited Queue Trigger Endpoint
- **Location:** `backend-fastapi/src/drp/modules/emails/presentation/routes.py:2170-2190`
- **Evidence:** `POST /api/v1/email/deliveries/process-queue` verifies `X-Scheduler-Secret` via constant-time `hmac.compare_digest` (good), but has **no `rate_limit(...)`** dependency.
- **Impact:** Increases exposure to request flooding / brute-force attempts against `X-Scheduler-Secret` (though mitigated by strong secret entropy and constant-time comparison).
- **Remediation:** Add `dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))]`.

#### F16-M4 — Permissive Frontend CSP `script-src` *(Carried forward from F15.4-M2)*
- **Location:** `frontend/next.config.ts:24-27`
- **Evidence:** `Content-Security-Policy` includes `'unsafe-inline' 'unsafe-eval'` in `script-src` for Next.js runtime compatibility.
- **Impact:** Weakens defense-in-depth if an XSS vulnerability is ever introduced in frontend code (currently mitigated by strict React escaping, in-memory access tokens, and `HttpOnly` refresh cookies).
- **Remediation:** Evaluate nonce-based CSP middleware in Next.js in a future hardening cycle.

---

### Low (`4`)

#### F16-L1 — Public Swagger / OpenAPI Schema Enabled in Production *(Carried forward from F15.4-L1)*
- **Location:** `backend-fastapi/src/drp/main.py:19-24`
- **Evidence:** `docs_url`, `redoc_url`, and `openapi_url` remain active when `settings.is_production` is true.
- **Impact:** Exposes full API surface (136 endpoints) for reconnaissance.
- **Remediation:** Set `docs_url=None, redoc_url=None, openapi_url=None` in production (or gate behind internal access).

#### F16-L2 — Missing `Permissions-Policy` & `Content-Security-Policy` on FastAPI Responses
- **Location:** `backend-fastapi/src/drp/shared/middleware/security_headers.py:10-19`
- **Evidence:** Emits `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Strict-Transport-Security` (prod), but omits `Permissions-Policy` and `Content-Security-Policy` (which Next.js sets).
- **Remediation:** Add `Permissions-Policy: camera=(), microphone=(), geolocation=()` and a strict API CSP (`default-src 'none'; frame-ancestors 'none'`) for non-docs routes.

#### F16-L3 — Liveness-Only `/api/v1/health` Endpoint
- **Location:** `backend-fastapi/src/drp/api/v1/router.py:19-28`
- **Evidence:** Returns `databaseConfigured: settings.is_database_configured` without executing a live `SELECT 1` or checking Alembic revision.
- **Remediation:** Keep `/health` as lightweight liveness and add an optional `/health/ready` readiness check (returning sanitized `ok`/`degraded` status).

#### F16-L4 — Unverified `TRUST_PROXY_HEADERS` & `CORS_ORIGINS` in Vercel Dashboard *(Carried forward from F15.4-L2)*
- **Location:** `backend-fastapi/src/drp/core/config.py:19-20`
- **Evidence:** Vercel Dashboard environment variable values cannot be audited from the local repo.
- **Remediation:** Confirm `TRUST_PROXY_HEADERS=true` and confirm `CORS_ORIGINS` excludes `http://localhost:3000` in production.

---

### Informational (`3`)

- **F16-I1 — `pyproject.toml` vs `requirements.txt` Drift Risk**: Fixed earlier in commit `d465394` (after `api.drpits.com` crashed with `500 FUNCTION_INVOCATION_FAILED` when 3 deps were only in `requirements.txt`). Consider adding a CI check ensuring dependency parity between both files.
- **F16-I2 — Non-Browser `refresh_token` JSON Response**: Returned only when neither `Origin` nor `X-Client-Type: browser` is present (`auth/presentation/routes.py:114-169`). Accepted for API client compatibility (F15.4-I2).
- **F16-I3 — `sessionStorage` Usage on Public Contact Form**: `frontend/src/` uses `sessionStorage` strictly for non-sensitive marketing prefill (`drp_prefill_contact`). Zero auth tokens are ever stored in `localStorage` or `sessionStorage`.

---

## 3. Verified Existing Security Controls (All 18 Areas)

| # | Security Area | Status | Code Evidence |
|---:|---|---|---|
| 1 | Authentication & JWT cookies | **STRONG** | Argon2id (`core/security.py`); `HS256` with `iss`/`aud`/`iat`/`exp`/`jti`; 15m access / 7d refresh; `HttpOnly` + `Secure` + `SameSite=none` (prod) refresh cookie; SHA-256 hashed rotation with `FOR UPDATE` locking & family revocation on reuse; access token strictly in-memory (`tokenStore.ts`). |
| 2 | Authorization & IDOR/BOLA | **STRONG** | Default-deny `require_permissions(...)` with live DB resolution; branch/department isolation verified on `employees`, `branches`, `departments`, `users`, `audit-logs`; system roles protected; privilege escalation blocked. |
| 3 | SQL Injection | **STRONG** | Zero dynamic SQL (`execute(f`, raw string interpolation); only static `text("is_primary = true")` partial unique index predicate in `employee_model.py:127`. |
| 4 | XSS & CSRF | **STRONG** | `_verify_csrf_origin` rejects malicious origins, `Origin: null`, and missing `Origin` on cookie auth (`auth/presentation/routes.py:80-97`). Frontend `exportTable.ts` escapes all HTML (`escapeHtml`) and sanitizes Excel formulas. Only `dangerouslySetInnerHTML` is static `JSON.stringify` in `JsonLd.tsx:118`. |
| 5 | SSRF | **GAP (F16-M1)** | `smtp_adapter.py` lacks private/loopback/metadata IP blocking; `resend_alert_service.py` uses `httpx` with `8.0s` timeout. |
| 6 | File Upload & Path Traversal | **STRONG (storage backend GAP F16-H2)** | `document_storage.py` enforces magic-byte signature validation, MIME allowlist (PDF/JPEG/PNG), 5 MB limit, UUID filenames, and `base_dir not in candidate.parents` traversal protection. |
| 7 | Sensitive Data Encryption | **STRONG (config GAP F16-H1)** | Authenticated Fernet (`AES-128-CBC + HMAC-SHA256`), fresh IV per call, masked API responses only, fail-closed `503` if key missing (`sensitive_data.py`). |
| 8 | Secret Exposure | **STRONG** | Zero hardcoded credentials, passwords, or API keys in tracked source; CI generates and masks ephemeral credentials with `::add-mask::`; validation errors strip `input`. |
| 9 | Rate Limiting | **PARTIAL (F16-M2, F16-M3)** | Login (`10/min`), Refresh (`20/min`), Change Password (`10/min`), Public Unsubscribe (`20/min`), Admin mutations (`20/min`). Bounded in-memory only; `/deliveries/process-queue` lacks rate limit. |
| 10 | CORS, CSP, HSTS & Headers | **GOOD (F16-M4, F16-L2)** | Restricted CORS list (no `*`), HSTS `max-age=31536000; includeSubDomains`, `nosniff`, `DENY`, `Referrer-Policy` verified live. |
| 11 | Email Abuse & SMTP Security | **GOOD (F16-M1)** | Separate consent categories, opaque SHA-256 hashed unsubscribe tokens (30-day expiry, rate-limited), idempotent deliveries, `MAX_DELIVERY_ATTEMPTS = 3`, fail-closed `get_email_sender()` (never `MockEmailSender` in prod). |
| 12 | Database Security | **STRONG** | `NullPool` on Vercel, `ssl="require"` for Supabase/Neon, `statement_cache_size=0` for pooler, `timeout=15`, `command_timeout=20`, sanitized `503 DATABASE_UNAVAILABLE` responses. |
| 13 | Audit Log Integrity | **STRONG** | Append-only `AuditRepository` (no update/delete); captures actor, branch, IP, user-agent, correlation ID. |
| 14 | Dependency Vulnerabilities | **VERIFIED (`pip check`)** | Zero broken Python requirements; `pyproject.toml` synced with `requirements.txt` (`d465394`). Full CVE scan (`pip-audit` / `npm audit`) recommended in CI. |
| 15 | Backup & Disaster Recovery | **NOT AUTOMATED IN REPO** | Relies on Supabase managed backups; no automated restore drill or `FIELD_ENCRYPTION_KEY` recovery playbook in repo. |
| 16 | Production Deployment Security | **GOOD** | `.github/workflows/erp-e2e-ci.yml` uses minimal `contents: read` permissions and isolated `postgres:16`. Vercel env vars & Deployment Checks must be verified in dashboard. |
| 17 | Logging & Monitoring | **PARTIAL** | Structured DB error classification without leaking credentials (`exception_handlers.py`); no external APM/Sentry error-tracking or alerting wired yet. |
| 18 | Multi-User & Concurrency | **STRONG** | Refresh token `FOR UPDATE` locking, partial unique index `uq_employee_bank_accounts_single_primary` + `FOR UPDATE`, atomic `ON CONFLICT DO UPDATE` identity upsert, email `idempotency_key` uniqueness (all verified on live PG 16 in CI #14). |

---

## 4. Missing Security Controls (Recommended Backlog)

1. **Multi-Factor Authentication (MFA / TOTP)** for Company Admin accounts.
2. **Automated CVE scanning** (`pip-audit` + `npm audit --audit-level=high`) in GitHub Actions CI.
3. **CI parity check** ensuring `backend-fastapi/pyproject.toml` and `requirements.txt` stay in sync.
4. **Centralized error monitoring & alerting** (e.g., Sentry) for `500`/`503` spikes and failed login bursts.
5. **Distributed rate limiting** (Upstash Redis) + **Vercel Deployment Checks** gating auto-deploy on CI.
6. **Active session management UI** (view active devices/sessions & revoke all).

---

## 5. Test Evidence (Executed Read-Only)

| Suite / Tool | Result | Notes |
|---|---|---|
| Backend Security Pytest (`test_f15_3_security_regression.py`, `test_stage2_1_security_and_storage.py`, `test_email_renderer.py`, `test_test_guard.py`, `test_foundation_hardening.py`) | **`30 passed, 0 failed, 1 warning`** (`7.57s`) | Includes Auth, CSRF, RBAC, Branch Isolation, Encryption fail-closed, Storage traversal/magic-bytes, Renderer sanitization, DB test guard. |
| Backend Ruff (`ruff check src tests`) | **`All checks passed!`** | Zero lint issues. |
| Backend `pip check` | **`No broken requirements found.`** | Clean dependency graph. |
| Frontend ESLint (`npm run lint`) | **`0 errors`** | Verified in current session. |
| Frontend Unit Tests (`npm test`) | **`44 / 44 passed`** | Verified in current session. |
| Frontend Production Build (`next build`) | **`47 / 47 routes generated`** | Verified in current session. |
| Live Production Read-Only Walkthrough | **`41 / 41` API requests `HTTP 200`, `0` console errors** | Verified earlier in session on `https://www.drpits.com/erp` + `https://api.drpits.com`. |

---

## 6. Recommended Remediation Roadmap

### Immediate (Before Enabling Employee E2 / SMTP Sending)
1. Provision `FIELD_ENCRYPTION_KEY`, `EMAIL_QUEUE_CRON_SECRET`, and confirm `TRUST_PROXY_HEADERS=true` in Vercel backend env vars (`F16-H1`, `F16-L4`).
2. Wire persistent private object storage (Supabase Storage / S3) for `DocumentStorageBackend` (`F16-H2`).
3. Add SSRF private/loopback/metadata IP blocking and block `encryption_mode == "NONE"` in production inside `smtp_adapter.py` (`F16-M1`).
4. Add `rate_limit(...)` to `POST /api/v1/email/deliveries/process-queue` (`F16-M3`).

### Short-Term Hardening
5. Disable `/api/v1/docs`, `/api/v1/redoc`, and `/api/v1/openapi.json` in production (`F16-L1`).
6. Add `Permissions-Policy` and API `Content-Security-Policy` to `SecurityHeadersMiddleware` (`F16-L2`).
7. Add `/api/v1/health/ready` readiness probe (`F16-L3`).
8. Add `pip-audit`, `npm audit`, and `pyproject.toml`/`requirements.txt` parity check to CI.

### Long-Term Scale & Defense-in-Depth
9. Replace `InMemoryRateLimiter` with Redis/Upstash (`F16-M2`).
10. Evaluate nonce-based Next.js CSP (`F16-M4`).
11. Add TOTP MFA for Company Admin accounts and external error monitoring.

---

## 7. Final GO / NO-GO Recommendation

- **Core ERP & Public Website:** **GO** (zero Critical issues, strong auth/cookie/CSRF/RBAC/branch isolation/DB pooling, live verified `41/41` HTTP `200`).
- **Employee Document Uploads (E2):** **NO-GO** until `F16-H2` (persistent private storage) is implemented.
- **Encrypted E2 Fields & Production SMTP Sending:** **NO-GO** until `F16-H1` (`FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET` provisioned in Vercel) and `F16-M1` (SMTP SSRF/TLS guard) are complete.
