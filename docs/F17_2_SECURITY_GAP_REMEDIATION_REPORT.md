# F17.2 — Targeted Security Gap Remediation Report

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Date:** 2026-12-29  
**Source Reports:** `docs/F17_PRODUCTION_SECURITY_REMEDIATION_REPORT.md`, `docs/F17_1_INDEPENDENT_SECURITY_REVIEW.md`  
**Git Status:** Local working tree changes only (**zero commits, zero pushes, zero deployments**)

> **Safety & Working Tree Confirmations:** Zero production migrations executed, zero production DB modifications, zero Vercel env var changes, zero real emails sent, zero secrets printed. The **34 pre-existing deleted `docs/*.md` files** reported in `git status` were **NOT** restored, staged, discarded, or modified.

---

## 1. F17.1 Gap Remediation Status

| F17.1 ID | Severity | Title | Status | Exact Evidence |
|---|---|---|---|---|
| **F17.1-GAP1** | Medium | SMTP DNS rebinding (TOCTOU) | **FIXED** | `smtp_adapter.py`: `validate_smtp_target()` resolves **all** candidate DNS records (IPv4 & IPv6) and rejects the host if **any** IP is loopback, private, link-local, multicast, reserved, or unspecified. `_connect_pinned_socket()` opens the TCP socket directly to a validated IP (`socket.create_connection((ip_str, port), timeout=timeout)`), eliminating the second DNS lookup. Preserves original hostname (`client._host`) and `ssl.create_default_context()` SNI/cert verification for `STARTTLS` and `SSL`. |
| **F17.1-GAP2** | Low | `REQUIRE_STRICT_PROD_SECRETS` defaulted to `False` | **FIXED** | `core/config.py`: `validate_production_readiness()` now **always** enforces `FIELD_ENCRYPTION_KEY` (valid 32-byte Fernet key) and `EMAIL_QUEUE_CRON_SECRET` (`>= 24` chars) when `ENVIRONMENT=production` — cannot be bypassed by leaving `REQUIRE_STRICT_PROD_SECRETS` unset or setting it to `false`. |
| **F17.1-GAP3** | Low | Bucket name validation & CRUD error tests | **FIXED** | `shared/storage/document_storage.py`: added `_SAFE_BUCKET_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{1,62}$")` validated in `SupabasePrivateStorageBackend.__init__`. Added unit tests covering invalid bucket names and `save`/`read`/`delete` `403` error sanitization (confirming service role key is never leaked). |
| **F17.1-GAP4** | Low | CI `pip-audit` & `npm audit` non-blocking warnings | **FIXED** | `.github/workflows/erp-e2e-ci.yml`: removed `\|\| echo "::warning::..."` from both `pip-audit -r requirements.txt --strict` and `npm audit --audit-level=high` so confirmed high/critical vulnerabilities block CI merges. Zero dependencies auto-upgraded. |
| **F17.1-GAP5** | Low | Per-instance `InMemoryRateLimiter` | **OPEN (Documented)** | Remains bounded sliding-window in-memory (`max_keys=10_000`) with fail-safe behavior. Distributed limiter (e.g., Upstash Redis) deferred to a dedicated future task with explicit config & tests. |
| **F17.1-GAP6** | Info | Private bucket flag (`public=false`) not runtime-verified | **OPEN (Operator Action)** | Explicitly documented: deployment operators must create a **PRIVATE** Supabase bucket and verify `public=false` in Supabase Dashboard. Not claimed as runtime-verified. |

---

## 2. Exact Files Changed (F17.2)

- `backend-fastapi/src/drp/modules/emails/application/services/smtp_adapter.py` — `_connect_pinned_socket()`, pinned IP connection with TLS SNI & certificate verification preserved, mixed-DNS rejection, deduplicated IP list.
- `backend-fastapi/src/drp/core/config.py` — unconditional strict production enforcement of `FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET`.
- `backend-fastapi/src/drp/shared/storage/document_storage.py` — `_SAFE_BUCKET_RE` bucket allowlist validation.
- `.github/workflows/erp-e2e-ci.yml` — blocking `pip-audit -r requirements.txt --strict` and `npm audit --audit-level=high`.
- `backend-fastapi/tests/api/test_f17_security_remediation.py` — added tests for strict-default bypass rejection, mixed safe/unsafe DNS rejection, `gaierror` handling, invalid bucket rejection, and sanitized `save`/`read`/`delete` error paths.
- `backend-fastapi/tests/api/test_dynamic_email_module.py` — mocked `_connect_pinned_socket` alongside `socket.getaddrinfo` for offline fake SMTP testing.
- `backend-fastapi/tests/unit/test_foundation_hardening.py` — updated positive production `Settings(...)` test to supply ephemeral valid Fernet key & scheduler secret.

---

## 3. Test & Verification Evidence

| Check | Result | Notes |
|---|---|---|
| Backend Ruff (`ruff check src tests`) | **`All checks passed!`** | Zero lint errors |
| Backend Pytest (`ENVIRONMENT=development pytest -q`) | **`128 passed, 6 skipped, 0 failed, 3 warnings`** (`39.91s`) | 6 skipped = live PG 16 integration tests (run in CI) |
| Backend `pip check` | **`No broken requirements found.`** | Clean dependency graph |
| Strict prod fail-closed proof | **Verified** | Running `pytest` against local `.env` (`ENVIRONMENT=production`, missing `FIELD_ENCRYPTION_KEY`) immediately failed closed with `ValueError: FIELD_ENCRYPTION_KEY must be configured in production.` |
| Dependency Parity (`pyproject.toml` vs `requirements.txt`) | **`PARITY OK: 14 packages`** | Verified earlier in F17 |
| Frontend (`eslint`, `npm test`, `tsc`, `next build`) | **PASS** | `eslint` 0 errors, `44/44` tests passed, `tsc` 0 errors, `47/47` routes generated |

---

## 4. Production Configuration Still Required (CRITICAL BEFORE NEXT DEPLOY)

> **IMPORTANT:** Because `F17.1-GAP2` makes `FIELD_ENCRYPTION_KEY` and `EMAIL_QUEUE_CRON_SECRET` **mandatory at startup in production**, **do NOT deploy this commit to Vercel until BOTH variables are added in Vercel Dashboard → Backend Project → Environment Variables** (otherwise `api.drpits.com` will intentionally fail closed at startup!).

Required Vercel Backend Env Vars:
1. `FIELD_ENCRYPTION_KEY` — valid 32-byte urlsafe base64 Fernet key (keep offline encrypted backup!).
2. `EMAIL_QUEUE_CRON_SECRET` — random string `>= 24` chars.
3. `SUPABASE_URL` — `https://<project-ref>.supabase.co`
4. `SUPABASE_SERVICE_ROLE_KEY` — server-side service role key (never expose to frontend).
5. `SUPABASE_STORAGE_BUCKET` — **PRIVATE** bucket name (verify `public=false` in Supabase Dashboard).
6. `TRUST_PROXY_HEADERS=true`

---

## 5. Final Recommendation

**`CONDITIONAL GO`**
- Code-level security posture is now **strong across all F16/F17/F17.1 remediable items**.
- **Prerequisite before pushing/deploying to production:**
  1. Add `FIELD_ENCRYPTION_KEY` and `EMAIL_QUEUE_CRON_SECRET` to **both** Vercel Backend env vars and local `.env`.
  2. Review the 34 pre-existing deleted `docs/*.md` files in `git status` so they are not accidentally committed.
  3. Run GitHub Actions CI after user-approved push to confirm live PG 16 tests, blocking `pip-audit`, blocking `npm audit`, and Playwright E2E all pass green.
