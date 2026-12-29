# F17 — Production Security Remediation Report

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Date:** 2026-12-29  
**Source Audit:** `docs/F16_COMPREHENSIVE_PRODUCTION_SECURITY_AUDIT.md`  
**Git Status:** Local working tree changes only (**NOT committed, NOT pushed**, **NOT deployed**)

> **Safety Confirmations:** Zero production migrations executed, zero production env vars changed, zero real emails sent, zero production document uploads, zero secrets exposed, zero commits or pushes performed.

---

## 1. F16 Finding Remediation Status

| F16 ID | Severity | Title | Status | Implementation |
|---|---|---|---|---|
| **F16-H1** | High | `FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET` validation | **REMEDIATED (Code)** · **ACTION REQUIRED (Env Provisioning)** | Added `validate_fernet_key_format()`, `email_queue_cron_secret`, and `require_strict_prod_secrets` in `core/config.py`. Validates Fernet key format and scheduler secret min length (`24+`) when present, and fails startup when `REQUIRE_STRICT_PROD_SECRETS=true`. Runtime endpoints continue to fail closed (`503`). |
| **F16-H2** | High | Ephemeral local document storage on Vercel | **REMEDIATED (Code)** · **ACTION REQUIRED (Bucket + Env)** | Implemented `SupabasePrivateStorageBackend` (private bucket only, `https://` required, `save`, `read`, `delete`, `create_signed_url` bounded `60..3600s`, strict `validate_storage_key()` traversal check). `get_document_storage()` fails closed (`503 STORAGE_NOT_CONFIGURED`) in production/serverless if Supabase storage env vars are unset — never falls back to ephemeral local disk. |
| **F16-M1** | Medium | SMTP SSRF / private IP & plaintext `NONE` mode | **REMEDIATED** | Added `validate_smtp_target()` in `smtp_adapter.py`: blocks loopback (`127.0.0.1`, `::1`, `localhost`), RFC1918 private, link-local (`169.254.169.254`), multicast, reserved, and unspecified IPs in production; blocks `encryption_mode="NONE"` in production; preserves Gmail SMTP (`smtp.gmail.com:587`, `STARTTLS`) and bounded timeouts (`1..120s`). |
| **F16-M2** | Medium | Per-instance in-memory rate limiting | **OPEN (Accepted Risk)** | Remains bounded sliding-window in-memory (`max_keys=10_000`). Migrate to distributed store (e.g., Upstash Redis) when scaling traffic. |
| **F16-M3** | Medium | Unrate-limited `/deliveries/process-queue` | **REMEDIATED** | Added `dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))]` while keeping constant-time `hmac.compare_digest` and bounded `batch_size` / `MAX_DELIVERY_ATTEMPTS = 3`. Also reads `settings.email_queue_cron_secret` fallback. |
| **F16-M4** | Medium | Permissive Next.js CSP `script-src` | **OPEN (Accepted Risk)** | Requires nonce-based Next.js middleware in a dedicated hardening cycle. |
| **F16-L1** | Low | Public Swagger/OpenAPI in production | **REMEDIATED** | `main.py` sets `docs_url=None`, `redoc_url=None`, `openapi_url=None` when `settings.is_production` is true. |
| **F16-L2** | Low | Missing `Permissions-Policy` & API CSP | **REMEDIATED** | `SecurityHeadersMiddleware` now adds `Permissions-Policy: camera=(), microphone=(), geolocation=()` and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on non-docs routes. |
| **F16-L3** | Low | Liveness-only `/api/v1/health` | **REMEDIATED** | Preserved lightweight `GET /api/v1/health` and added `GET /api/v1/health/ready` executing `SELECT 1` with sanitized `200 ok` / `503 degraded` response. |
| **F16-L4** | Low | Unverified Vercel env vars (`TRUST_PROXY_HEADERS`, `CORS_ORIGINS`) | **MANUAL ACTION** | Verify in Vercel Dashboard backend project settings. |

---

## 2. Exact Files Changed

### Backend
- `backend-fastapi/src/drp/core/config.py` — `validate_fernet_key_format()`, `email_queue_cron_secret`, `require_strict_prod_secrets`, `supabase_url`, `supabase_service_role_key`, `supabase_storage_bucket`, `is_supabase_storage_configured`.
- `backend-fastapi/src/drp/shared/storage/document_storage.py` — `StorageNotConfiguredError`, `validate_storage_key()`, `SupabasePrivateStorageBackend` (with bounded signed URL expiry `60..3600s`).
- `backend-fastapi/src/drp/modules/employees/presentation/extended_routes.py` — fail-closed `get_document_storage()` selecting `SupabasePrivateStorageBackend` in production/serverless.
- `backend-fastapi/src/drp/modules/emails/application/services/smtp_adapter.py` — `validate_smtp_target()` (SSRF IP blocking + TLS enforcement in production).
- `backend-fastapi/src/drp/modules/emails/presentation/routes.py` — rate limiting on `POST /api/v1/email/deliveries/process-queue`.
- `backend-fastapi/src/drp/main.py` — disabled `docs_url`, `redoc_url`, `openapi_url` in production.
- `backend-fastapi/src/drp/shared/middleware/security_headers.py` — added `Permissions-Policy` and API `Content-Security-Policy`.
- `backend-fastapi/src/drp/api/v1/router.py` — added sanitized `GET /api/v1/health/ready`.

### CI/CD
- `.github/workflows/erp-e2e-ci.yml` — added `pyproject.toml` / `requirements.txt` parity check, `pip-audit`, and `npm audit --audit-level=high` (non-auto-upgrading advisory checks).

### Tests
- `backend-fastapi/tests/api/test_f17_security_remediation.py` *(new — 11 regression tests covering H1, H2, M1, M3, L1, L2, L3)*
- `backend-fastapi/tests/api/test_dynamic_email_module.py` — mocked `socket.getaddrinfo` for fake SMTP connection test so tests never touch DNS/network.

---

## 3. Database & Migration Changes

- **None required.** Zero new Alembic migrations created and zero existing tables/encrypted data modified.

---

## 4. Test Evidence (Local Verified)

| Check | Result |
|---|---|
| Backend Ruff (`ruff check src tests`) | **`All checks passed!`** |
| Backend Pytest (`pytest -q`) | **`126 passed, 6 skipped, 0 failed, 3 warnings`** (`25.82s`) |
| Backend `pip check` | **`No broken requirements found.`** |
| `pyproject.toml` / `requirements.txt` Parity | **`PARITY OK: 14 packages`** |
| Live PostgreSQL 16 integration tests (`6` tests) | **Skipped locally** (requires isolated `TEST_DATABASE_URL`; runs in GitHub Actions CI after user approves push) |

---

## 5. Production Configuration Instructions (User Action Required)

Set these in **Vercel Dashboard → Backend Project → Environment Variables** (never commit to Git):
1. `FIELD_ENCRYPTION_KEY` — generate locally with:
   `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`  
   *(Store an offline encrypted backup — losing this key makes encrypted Aadhaar/PAN/bank/SMTP passwords unrecoverable.)*
2. `EMAIL_QUEUE_CRON_SECRET` — strong random string (`>= 24` chars, e.g. `secrets.token_urlsafe(32)`).
3. `SUPABASE_URL` — `https://<project-ref>.supabase.co`
4. `SUPABASE_SERVICE_ROLE_KEY` — server-side service role key (never expose to frontend).
5. `SUPABASE_STORAGE_BUCKET` — name of a **PRIVATE** bucket (e.g., `employee-documents-private`).
6. `TRUST_PROXY_HEADERS=true`
7. *(Optional, recommended once #1 and #2 are set)* `REQUIRE_STRICT_PROD_SECRETS=true` to enforce hard startup validation.

---

## 6. Per-Feature GO / NO-GO Decision

| Feature | Decision | Condition |
|---|---|---|
| Core ERP & Public Website | **GO** | Production verified & F17 hardened. |
| SMTP Sending & Email Queue | **GO after env setup** | Set `FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET` in Vercel. |
| Employee Document Uploads (E2) | **GO after bucket setup** | Create private Supabase bucket & set `SUPABASE_*` env vars in Vercel. |
| Employee Encrypted Identity / Bank | **GO after env setup** | Set `FIELD_ENCRYPTION_KEY` in Vercel (keep offline backup). |
