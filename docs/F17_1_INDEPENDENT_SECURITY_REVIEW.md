# F17.1 — Independent Security Review of F17 Remediation

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Review Date:** 2026-12-29  
**Mode:** Strictly Read-Only (zero source edits, zero migrations, zero commits/pushes/deploys, zero secrets exposed)  
**Baseline Reviewed:** Working tree diff on top of `main` (`69ffcd9`) — `docs/F17_PRODUCTION_SECURITY_REMEDIATION_REPORT.md`

---

## 1. Executive Verdict

**Final Recommendation: `CONDITIONAL GO (CORE ERP) / NOT YET PRODUCTION-CERTIFIED FOR E2 STORAGE & SMTP UNTIL MANUAL ENV SETUP & F17.1 GAPS ARE CLOSED`**

F17 materially improved the codebase's security posture across config validation, private storage abstraction, SMTP SSRF/TLS defenses, queue rate limiting, API headers, production docs disabling, readiness probing, and CI audit visibility. **However**, this independent review identified **6 genuine residual gaps** (1 Medium, 4 Low, 1 Informational) plus **34 unintended deleted `docs/*.md` files** currently in the local working tree that must **not** be accidentally committed.

---

## 2. Area-by-Area Independent Verification

| # | Area | Status | Evidence & Notes |
|---:|---|---|---|
| 1 | **F16-H1** (`FIELD_ENCRYPTION_KEY`, `EMAIL_QUEUE_CRON_SECRET`, fail-closed) | **PASS (with Low gap)** | `core/config.py` implements `validate_fernet_key_format()` (32-byte urlsafe base64 check, never prints key), validates `EMAIL_QUEUE_CRON_SECRET >= 24` chars when set, and fails startup when `REQUIRE_STRICT_PROD_SECRETS=true`. Runtime endpoints continue failing closed (`503`). **Gap (F17.1-GAP2):** `require_strict_prod_secrets` defaults to `False`, so startup enforcement is opt-in until Vercel env vars are provisioned. |
| 2 | **F16-H2** (`SupabasePrivateStorageBackend`, traversal, signed URL, fallback prevention) | **PASS (with Low gaps)** | `shared/storage/document_storage.py` enforces `https://` URL, `validate_storage_key()` strict regex (blocks `..`, `\`, leading `/`, unexpected prefixes), MIME/magic-byte/5 MB validation, bounded signed URL expiry (`60..3600s`). `extended_routes.py:get_document_storage()` fails closed with `503 STORAGE_NOT_CONFIGURED` in production/serverless (never falls back to local disk). **Gap (F17.1-GAP3):** Bucket name itself is not regex-validated in `__init__`; `save`/`read`/`delete` HTTP error paths lack dedicated unit tests; bucket `public=false` flag is not API-verified (operator responsibility). |
| 3 | **F16-M1** (SMTP DNS/SSRF/TLS/Gmail STARTTLS) | **PARTIAL PASS (Medium gap)** | `smtp_adapter.py:validate_smtp_target()` rejects `localhost`, loopback, RFC1918 private, link-local (`169.254.169.254`), multicast, reserved, and unspecified IPs in production; rejects `encryption_mode="NONE"` in production; preserves `smtp.gmail.com:587` `STARTTLS` and bounded timeouts (`1..120s`). **Gap (F17.1-GAP1):** Classic **DNS rebinding TOCTOU** — `validate_smtp_target()` resolves DNS once, then `smtplib.SMTP(host, port)` performs a second unpinned DNS lookup. |
| 4 | **F16-M3** (Queue rate limit & secret comparison) | **PASS (with Low gap)** | `routes.py:2170-2190` adds `rate_limit(10, 60)` while preserving constant-time `hmac.compare_digest` and bounded `batch_size` (`1..100`) / `MAX_DELIVERY_ATTEMPTS = 3`. **Gap (F17.1-GAP5):** Uses `InMemoryRateLimiter` (per-instance on Vercel serverless, resets on cold starts). |
| 5 | **Production Hardening** (Docs, Headers, `/health/ready`) | **VERIFIED PASS** | `main.py` disables `docs_url`, `redoc_url`, `openapi_url` when `settings.is_production`. `SecurityHeadersMiddleware` emits `Permissions-Policy: camera=(), microphone=(), geolocation=()` and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on non-docs routes. `router.py` preserves lightweight `/api/v1/health` and adds sanitized `/api/v1/health/ready` (`SELECT 1` → `200`/`503`). |
| 6 | **CI Security** (Parity, `pip-audit`, `npm audit`, PG 16, Playwright) | **PASS (with Low gap)** | `.github/workflows/erp-e2e-ci.yml` includes `pyproject.toml`/`requirements.txt` parity check (fails CI on mismatch — verified locally `14 packages`), `pip-audit`, `npm audit --audit-level=high`, ephemeral PG 16 integration suite, and Playwright E2E. **Gap (F17.1-GAP4):** `pip-audit` and `npm audit` use `|| echo "::warning::..."` (advisory only, do not block CI merges). |
| 7 | **Regression** (Public website & existing ERP APIs) | **VERIFIED PASS (local)** | Zero public website source files modified; zero Alembic migrations added; backend Ruff clean (`All checks passed!`), `pip check` clean, `pytest -q` `126 passed, 6 skipped, 0 failed` (from F17 execution). Live production CI run not yet triggered because F17 is intentionally uncommitted/unpushed. |

---

## 3. Verified PASS Items
- Fail-closed Fernet key format validation without printing secret values (`core/config.py`).
- Fail-closed `EMAIL_QUEUE_CRON_SECRET` check using constant-time `hmac.compare_digest` (`emails/presentation/routes.py`).
- Fail-closed production storage resolution (zero silent fallback to ephemeral local disk) (`employees/presentation/extended_routes.py`).
- Strict storage key regex & traversal rejection (`shared/storage/document_storage.py`).
- Signed URL expiry clamped to `[60, 3600]` seconds (`shared/storage/document_storage.py`).
- SMTP plaintext `NONE` rejection and private/loopback/link-local IP rejection in production (`emails/application/services/smtp_adapter.py`).
- Queue endpoint rate limiting (`10/min`) verified returning HTTP `429` (`tests/api/test_f17_security_remediation.py`).
- Production Swagger/ReDoc/OpenAPI disabled (`404`) when `settings.is_production` (`main.py`).
- `Permissions-Policy` and strict API `Content-Security-Policy` headers verified (`security_headers.py`).
- Sanitized `/api/v1/health/ready` readiness endpoint (`api/v1/router.py`).
- Dependency parity check verified: **`PARITY OK: 14 packages`**.

---

## 4. Verified FAIL / Gaps Requiring Attention

| ID | Severity | Finding | Exact File | Recommended Fix |
|---|---|---|---|---|
| **F17.1-GAP1** | **Medium** | **SMTP DNS Rebinding (TOCTOU):** `validate_smtp_target()` resolves DNS, then `smtplib.SMTP(host, port)` resolves DNS a second time without pinning the validated IP. | `backend-fastapi/src/drp/modules/emails/application/services/smtp_adapter.py:55-120` | Connect via validated IP socket while preserving TLS `server_hostname` SNI & certificate verification. |
| **F17.1-GAP2** | **Low** | `require_strict_prod_secrets` defaults to `False` (opt-in). | `backend-fastapi/src/drp/core/config.py:60` | Enable `REQUIRE_STRICT_PROD_SECRETS=true` in Vercel immediately after setting `FIELD_ENCRYPTION_KEY` and `EMAIL_QUEUE_CRON_SECRET`. |
| **F17.1-GAP3** | **Low** | `SupabasePrivateStorageBackend` does not regex-validate `bucket` name in `__init__`; `save`/`read`/`delete` failure paths lack unit tests. | `backend-fastapi/src/drp/shared/storage/document_storage.py:132-192` | Validate `bucket` against `^[a-z0-9][a-z0-9-_]{1,62}$` and add mocked tests for `save`, `read`, `delete` error paths. |
| **F17.1-GAP4** | **Low** | `pip-audit` and `npm audit` are non-blocking warnings (`\|\| echo "::warning::..."`). | `.github/workflows/erp-e2e-ci.yml:126,141` | Transition to blocking gates once existing advisories (if any) are triaged. |
| **F17.1-GAP5** | **Low** | Queue endpoint rate limit relies on per-instance `InMemoryRateLimiter`. | `backend-fastapi/src/drp/shared/middleware/rate_limit.py:20-61` | Migrate to shared Redis/Upstash backend when scaling serverless concurrency. |
| **F17.1-GAP6** | **Info** | Private bucket flag (`public=false`) is not queried from Supabase API at runtime. | `backend-fastapi/src/drp/shared/storage/document_storage.py:125-131` | Verify bucket is strictly **PRIVATE** when creating it in Supabase Dashboard. |

---

## 5. NOT VERIFIED Items (Requires CI / Vercel Dashboard / Live Setup)
- Live PostgreSQL 16 integration tests (`6` tests skipped locally; require GitHub Actions CI run after approved push).
- Actual `pip-audit` and `npm audit` advisory output (runs in GitHub Actions CI with network access).
- Vercel Dashboard environment variables (`FIELD_ENCRYPTION_KEY`, `EMAIL_QUEUE_CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `TRUST_PROXY_HEADERS`, `CORS_ORIGINS`).
- Live Supabase private bucket upload/download/delete/signed URL round-trip.

---

## 6. Working Tree Hygiene Warning

`git status -s` currently shows **34 pre-existing tracked files under `docs/` marked deleted (`D`)** in the local working tree (unrelated to F17 source changes). **Before any future commit/push**, inspect and restore any unintentionally deleted docs, and stage only explicit F17 files.

---

## 7. Final Recommendation

**`CONDITIONAL GO`**
- F17 code changes are **sound and safe to push to CI** once `docs/` deletions are reviewed and excluded.
- **Do NOT declare full E2/SMTP production readiness** until:
  1. GitHub Actions CI (PostgreSQL 16 + `pip-audit` + `npm audit` + Playwright) runs green on the pushed commit.
  2. Vercel backend environment variables & private Supabase bucket are configured.
  3. `F17.1-GAP1` (SMTP DNS rebinding IP pinning) and `F17.1-GAP3` (bucket regex + mocked CRUD tests) are addressed in the next hardening pass.
