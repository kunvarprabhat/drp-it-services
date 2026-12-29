# Production CI/CD Deployment Pipeline Audit — DRP IT Services ERP

**Audit Date**: 2026-12-29  
**Mode**: Read-Only Audit (no source edits, commits, pushes, deployments, migrations, env changes, or emails)  
**Repository**: `E:\GIT\Drpits.com`  
**Current Branch**: `main`  
**Current HEAD Commit**: `a3674f0` (`test(ci): align table count, alembic head, and encryption key assertions`)  
**Untracked Local File**: `docs/EMAIL_EMPLOYEE_GITHUB_CI_REPORT.md`  
**Latest Verified CI Run**: GitHub Actions `ERP CI & E2E Verification` **#14** — **SUCCESS** (`2m 38s`, Run ID `52474446176`, Job `162333654361`)

---

## Executive Summary

| Question | Finding |
|---|---|
| **GitHub Actions workflows** | Only 1 workflow: `.github/workflows/erp-e2e-ci.yml` (CI verification only; **no deploy step**). |
| **Exact production deploy trigger** | External Vercel GitHub integration (not defined in repo). Push to `main` triggers CI in GitHub Actions and **may independently trigger Vercel deploys** if connected in Vercel Dashboard. |
| **Frontend deployment** | Next.js `16.5.3` (`frontend/`). No `frontend/vercel.json` in repo; relies on Vercel Dashboard zero-config Next.js settings. |
| **Backend deployment** | FastAPI serverless via `backend-fastapi/vercel.json` (`@vercel/python` → `api/index.py` → `drp.main:app`). Alternative container config also exists (`Dockerfile` + `docker-compose.prod.yml`). |
| **Do migrations run automatically?** | **NO on Vercel** (manual execution required). **YES in `docker-compose.prod.yml`** via the `migrate` init service. |
| **Can frontend & backend fail independently?** | **YES** — separate deployments/runtimes (`www.drpits.com` vs `api.drpits.com`). |
| **Safe to push current `main` again?** | **Conditionally YES for code/CI** (CI #14 is 100% green). **CAUTION for production**: if Vercel auto-deploys `main`, pushing before applying pending DB migrations & env vars risks runtime errors on new Email/Employee E2 routes. |

---

## 1. Git & Latest CI Verification

Recent commits on `main`:
- `a3674f0` — `test(ci): align table count, alembic head, and encryption key assertions` *(HEAD)*
- `9486b3d` — `docs: add F15.4 final security and production readiness audit report`
- `b7cfa9c` — `feat(erp): complete email management and employee extensions`
- `2c63883` — `test(security): add F15.3 ERP security regression coverage`
- `2d4fc15` — `test: add end-to-end CRUD and workflow tests for ERP features`

Latest GitHub Actions **CI #14** (`a3674f0`):
- **Overall**: `success` (`2m 38s`, 1 non-blocking annotation warning)
- **PostgreSQL 16 service**: `postgres:16` ephemeral container initialized (`19s`)
- **Alembic migrations on isolated test DB**: `PASS` (`1s`) — includes `a7b8c9d0e1f2` & `b8c9d0e1f2a3`
- **Seed isolated test env**: `PASS` (`1s`)
- **Backend Ruff & Pytest**: `PASS` (`14s`) — `120 passed, 0 failed, 0 skipped` (incl. 6 live PostgreSQL 16 tests)
- **Frontend lint, unit tests, tsc & build**: `PASS` (`35s`) — `44 passed`, `47/47` routes
- **Playwright E2E**: `PASS` (`34s`) — `18 passed, 0 failed, 0 skipped`

---

## 2. All GitHub Actions Workflow Files

Only **one** workflow file exists in `.github/workflows/`:

### `.github/workflows/erp-e2e-ci.yml`
- **Triggers**:
  - `pull_request` on branch `[main]`
  - `push` on branch `[main]`
  - `workflow_dispatch` (manual)
- **Permissions**: `contents: read` (minimal, read-only)
- **Deployment actions**: **NONE** — no Vercel CLI deploy, no SSH/Docker push, no production DB access, no production secrets.
- **Database safety**: Uses ephemeral `postgres:16` service container with `TEST_DATABASE_URL` and `USE_TEST_DATABASE_URL="true"`. Ephemeral `JWT_SECRET_KEY`, `E2E_ADMIN_PASSWORD`, `E2E_STAFF_PASSWORD`, and `FIELD_ENCRYPTION_KEY` are generated per run and masked with `::add-mask::`.

---

## 3. Vercel Configuration & Deployment Integrations

Tracked Vercel/deployment files found in repo:
- `backend-fastapi/vercel.json` — **present**
- `backend-fastapi/api/index.py` — **present**
- `backend-fastapi/Dockerfile` — **present**
- `backend-fastapi/docker-compose.prod.yml` — **present**
- Root `vercel.json` — **absent**
- `frontend/vercel.json` — **absent**
- `.vercel/`, `frontend/.vercel/`, `backend-fastapi/.vercel/` — **absent / untracked**

> **Visibility Note (Read-Only Repo Audit)**: Vercel project linking, Root Directory overrides, production branch settings, Ignored Build Step rules, Cron Jobs, and Deployment Protection toggles live in the **Vercel Dashboard**, not in this repository. They could not be inspected directly without Vercel dashboard/CLI access.

---

## 4. Exact Production Deployment Trigger

1. **GitHub Actions** does **not** deploy anything; it only verifies `main` (and PRs to `main`).
2. **Production deployments** rely on Vercel's GitHub App integration watching the `main` branch.
3. Unless GitHub **branch protection / required status checks** or Vercel **Deployment Checks** are configured in dashboard settings, a push to `main` can trigger Vercel production deployments **in parallel with** (rather than gated by) GitHub Actions CI.

---

## 5. Frontend Deployment Behavior (`frontend/`)

- **Framework**: Next.js `16.5.3`, React `19.3.1`, TypeScript strict, Tailwind CSS `4.3.3`
- **Config**: `frontend/next.config.ts`
  - `cacheComponents: true`
  - `partialPrefetching: true`
  - AVIF/WebP image optimization enabled
  - Global security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `Content-Security-Policy`)
  - CSP `connect-src` allows `'self' https: http://127.0.0.1:8000 http://localhost:8000`
- **API target resolution** (`frontend/src/lib/api/httpClient.ts`):
  - Uses `process.env.NEXT_PUBLIC_API_URL` if set
  - Otherwise falls back to `https://api.drpits.com/api/v1` when `NODE_ENV === 'production'`, or `http://127.0.0.1:8000/api/v1` in development
- **Minor discrepancy**: `frontend/src/lib/cachedCatalog.ts` uses `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'` (legacy Node backend port fallback if `NEXT_PUBLIC_API_URL` is unset).
- **Migrations**: None.

---

## 6. Backend Deployment Behavior (`backend-fastapi/`)

### Primary: Vercel Serverless (`backend-fastapi/vercel.json`)
```json
{
  "version": 2,
  "builds": [{ "src": "api/index.py", "use": "@vercel/python" }],
  "routes": [{ "src": "/(.*)", "dest": "api/index.py" }]
}
```
- `api/index.py` adds `backend-fastapi/src` to `sys.path` and exports `drp.main.app`.
- `src/drp/main.py` calls `settings.validate_production_readiness()` at import/startup (fails fast if `ENVIRONMENT=production` and `JWT_SECRET_KEY` or `DATABASE_URL` is invalid/missing).
- `src/drp/shared/database/session.py` sets:
  - `NullPool` automatically when `DB_POOL_MODE=auto` and `VERCEL` or `VERCEL_ENV` is present
  - `ssl="require"` for `supabase.` / `neon.tech`
  - `statement_cache_size=0` for `pooler.supabase.com` / `:6543/` (transaction pooler compatibility)
  - `timeout=15`, `command_timeout=20`
- **Cron Jobs**: None declared in `backend-fastapi/vercel.json`.

### Alternative: Docker Compose (`backend-fastapi/docker-compose.prod.yml`)
- `migrate` service runs `alembic upgrade head` with `DB_POOL_MODE: null`, `ENVIRONMENT: production`, `restart: "no"`.
- `api` service runs `uvicorn drp.main:app --host 0.0.0.0 --port 8000 --proxy-headers` with `DB_POOL_MODE: queue`, `TRUST_PROXY_HEADERS: "true"`, waiting on `migrate` (`service_completed_successfully`).
- Includes Docker `HEALTHCHECK` polling `http://127.0.0.1:8000/api/v1/health`.

---

## 7. Independent Frontend / Backend Deployment Behavior

- **YES — completely decoupled**: Frontend (`frontend/`) and Backend (`backend-fastapi/`) build, deploy, succeed, and fail **independently**.
- **Implication**: A frontend release can go live before a backend release (or vice versa), or backend code can go live before database migrations are applied.

---

## 8. Migration Execution Behavior

| Target | Automatic? | Detail |
|---|---|---|
| **Vercel production** | **NO** | Neither `vercel.json`, `api/index.py`, `main.py`, nor `session.py` runs Alembic. |
| **Docker Compose prod** | **YES** | `migrate` container executes `alembic upgrade head` before `api` starts. |
| **GitHub Actions CI** | **YES (isolated only)** | Runs `alembic upgrade head` strictly against ephemeral `postgres:16` service. |

### Pending Migration Files in Repo (`backend-fastapi/migrations/versions/`)
1. `dbb377311f0b_initial_website_tables.py`
2. `a1b2c3d4e5f6_add_organization_tables.py`
3. `b2c3d4e5f6a7_add_organization_audit_columns.py`
4. `c3d4e5f6a7b8_add_employees_table.py`
5. `d4e5f6a7b8c9_add_auth_and_rbac_tables.py`
6. `e5f6a7b8c9d0_add_audit_logs_table.py`
7. `f6a7b8c9d0e1_add_geography_master_tables.py`
8. `a7b8c9d0e1f2_extend_employee_management.py` *(Employee E2 — not yet run on prod)*
9. `b8c9d0e1f2a3_add_dynamic_email_management.py` *(Dynamic Email 20 tables — head; not yet run on prod)*

> `migrations/env.py` uses `pool.NullPool` and `_build_connect_args(db_url)` for safe execution against Supabase poolers. Note: for DDL migrations against Supabase, prefer a direct/session connection if transaction pooler restrictions apply.

---

## 9. Required Production Environment Variables

### Backend (`backend-fastapi`)

| Variable | Requirement | Verified Source | Behavior if Missing in Production |
|---|---|---|---|
| `ENVIRONMENT` | **Required** | `core/config.py` | Must be `production` (or `prod`) to enforce production guards. |
| `DATABASE_URL` | **Required** | `core/config.py` | Startup raises `ValueError` (`validate_production_readiness`). |
| `JWT_SECRET_KEY` | **Required** (32+ chars, non-default) | `core/config.py` | Startup raises `ValueError` if default or `< 32` chars. |
| `FIELD_ENCRYPTION_KEY` | **Required for Employee E2 & Email credentials** | `core/sensitive_data.py` | Fail-closed error / HTTP `503` when encrypting/decrypting Aadhaar, PAN, bank accounts, or SMTP passwords. |
| `EMAIL_QUEUE_CRON_SECRET` | **Required for scheduled email queue** | `modules/emails/presentation/routes.py:2182` | `POST /api/v1/email/deliveries/process-queue` fails closed (`503` / `EmailProviderNotConfiguredError`). |
| `CORS_ORIGINS` | **Recommended** | `core/config.py` | Defaults to `http://localhost:3000,https://drpits.com,https://www.drpits.com` (remove `localhost` in prod). |
| `TRUST_PROXY_HEADERS` | **Recommended (`true`)** | `core/config.py` | Defaults to `false`; should be `true` behind Vercel/Nginx for accurate client IPs / rate limiting. |
| `DB_POOL_MODE` | **Recommended (`auto` or `null`)** | `shared/database/session.py` | `auto` selects `NullPool` on Vercel (`VERCEL` / `VERCEL_ENV` set), `QueuePool` on Docker. |
| `DB_POOL_SIZE` / `DB_MAX_OVERFLOW` / `DB_POOL_RECYCLE` | Optional (Docker only) | `core/config.py` | Ignored when `NullPool` is active. |
| `LOG_LEVEL` | Optional | `core/config.py` | Defaults to `INFO`. |
| `RESEND_API_KEY` / `ALERT_EMAIL_TO` / `ALERT_EMAIL_FROM` / `LEAD_WEBHOOK_URL` | Optional | `core/config.py` | Lead notifications only (`config.py` defaults `ALERT_EMAIL_TO` to `contactdrpits@gmail.com`). |
| `ERP_ADMIN_EMAIL` / `ERP_ADMIN_PASSWORD` (or `BOOTSTRAP_*`) | One-time bootstrap only | `rbac_seed.py` | Not needed for normal runtime. |

### Frontend (`frontend`)

| Variable | Requirement | Verified Source | Behavior if Missing |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Required** | `frontend/.env.example`, `httpClient.ts`, `cachedCatalog.ts` | `httpClient.ts` falls back to `https://api.drpits.com/api/v1` in prod; `cachedCatalog.ts` falls back to `http://localhost:5000/api`. |
| `NEXT_PUBLIC_SITE_URL` | **Recommended** | `frontend/.env.example`, `robots.ts`, `sitemap.ts`, `site-config.ts` | Falls back to `https://drpits.com` (canonical prod is `https://www.drpits.com`). |

---

## 10. Health Checks & Rollback Procedure

### Health Endpoint (`GET /api/v1/health`)
Defined in `backend-fastapi/src/drp/api/v1/router.py:19-28`:
- Returns: `status`, `service`, `version`, `environment`, `databaseConfigured`, `timestamp`.
- **Limitation**: This is a **liveness check only**. It does **not** run a database query (`SELECT 1`), does **not** verify Alembic migration revision, and does **not** check `FIELD_ENCRYPTION_KEY` or `EMAIL_QUEUE_CRON_SECRET`.

### Rollback Procedure
- **Vercel Frontend / Backend**: Use **Vercel Dashboard → Deployments → Instant Rollback** on the affected project to re-promote the previous known-good deployment immediately. (Because frontend and backend are independent, roll back whichever project regressed—or both if an API contract changed.)
- **Docker Compose**: Re-deploy previous image tag and restart `api`.
- **Database Schema**: Before applying production migrations, take a **Supabase backup/snapshot**. Both new migrations (`a7b8c9d0e1f2`, `b8c9d0e1f2a3`) implement `downgrade()` and were tested in CI #14, **however** downgrading in production after live rows are written will drop new tables/columns and lose that data. Prefer forward-fix patches or restoring from snapshot if data exists.

---

## 11. Risks of Deploying Current `main`

1. **HIGH — Pending Production Migrations (`a7b8c9d0e1f2`, `b8c9d0e1f2a3`)**: Vercel does not run migrations automatically. If `main` deploys to production backend before these migrations execute on Supabase, new Employee E2 and Dynamic Email endpoints will fail due to missing tables/columns. *(Existing public website APIs remain unaffected.)*
2. **HIGH — Missing `FIELD_ENCRYPTION_KEY` / `EMAIL_QUEUE_CRON_SECRET`**: Without them in Vercel production env vars, Employee E2 identity/bank encryption, Email provider credential encryption, and the scheduled queue trigger fail closed (`503`).
3. **HIGH — Ephemeral Local Document Storage on Vercel Serverless**: `backend-fastapi/src/drp/modules/employees/presentation/extended_routes.py:55-57` initializes:
   ```python
   _default_storage: DocumentStorageBackend = LocalPrivateDocumentStorage(
       Path("private_uploads").resolve()
   )
   ```
   On Vercel serverless, the local filesystem is ephemeral (and often read-only outside `/tmp`). Employee document uploads will **not** persist reliably until a Supabase Storage or S3 implementation of `DocumentStorageBackend` is wired for production.
4. **MEDIUM — No Scheduled Email Queue Trigger Configured**: `backend-fastapi/vercel.json` contains no cron configuration. Queued emails will remain pending until an external scheduler or Vercel Cron is configured to call `POST /api/v1/email/deliveries/process-queue` with `X-Scheduler-Secret`.
5. **MEDIUM — CI Does Not Explicitly Gate Vercel Deploys in Repo**: Because Vercel integration settings are outside the repo, confirm in GitHub/Vercel dashboards that Deployment Checks or branch protection require `ERP CI & E2E Verification` to pass before promoting to production.
6. **LOW — Liveness-Only Health Check**: `/api/v1/health` returns `200 ok` even if Supabase is unreachable or schema is behind.
7. **LOW — Minor Config/Doc Drift**:
   - `frontend/src/lib/cachedCatalog.ts` fallback is `http://localhost:5000/api` (legacy Node API port).
   - `backend-fastapi/.env.example` still lists `ALERT_EMAIL_TO=contact@drpits.com` instead of `contactdrpits@gmail.com`.
   - Root `README.md` still references legacy `backend/` (Node/Express on port 5000).

---

## 12. Recommended Safe Deployment Sequence

> Execute only with explicit user approval and verified Supabase backup.

1. **Verify Vercel Dashboard settings**: Confirm frontend Root Directory = `frontend`, backend Root Directory = `backend-fastapi`, `production` branch = `main`, and whether Deployment Checks gate on CI.
2. **Provision production backend env vars**: Ensure `FIELD_ENCRYPTION_KEY`, `EMAIL_QUEUE_CRON_SECRET`, `TRUST_PROXY_HEADERS=true`, and clean `CORS_ORIGINS` (no `localhost`) are set in Vercel backend project. Confirm `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL=https://www.drpits.com` in Vercel frontend project.
3. **Backup Supabase database** and confirm rollback point.
4. **Apply additive Alembic migrations** (`alembic upgrade head`: `a7b8c9d0e1f2`, `b8c9d0e1f2a3`) against production database (use direct/session URL if needed for DDL).
5. **Deploy / promote backend** (`api.drpits.com`) and verify `GET /api/v1/health` plus read-only checks on public website & ERP login.
6. **Deploy / promote frontend** (`www.drpits.com`) and verify `/erp/emails` and public site routes.
7. **Seed Email defaults once** (run `email_seed.py` or click **Seed Defaults** in `/erp/emails/templates`), then enter Gmail App Password securely through `/erp/emails/providers` UI and activate.
8. **Configure external scheduler / Vercel Cron** to `POST https://api.drpits.com/api/v1/email/deliveries/process-queue` with header `X-Scheduler-Secret`.
9. **Before enabling Employee Document Uploads in production**, replace `LocalPrivateDocumentStorage` with a persistent `SupabaseStorage` / S3 backend.

---

## 13. Verdict: Is Current Code Safe to Push Again?

- **For CI & Git hygiene**: **YES** — `main` (`a3674f0`) passed **100%** of checks in CI #14 (`120/120` backend incl. live PG 16 migrations & tests, `44/44` frontend, `47/47` Next.js routes, `18/18` Playwright E2E).
- **For automatic production deployment**: **Do NOT rely on a blind push to `main` until** production env vars (`FIELD_ENCRYPTION_KEY`, `EMAIL_QUEUE_CRON_SECRET`) and pending migrations (`a7b8c9d0e1f2`, `b8c9d0e1f2a3`) are applied, and document uploads remain unused until persistent object storage replaces `LocalPrivateDocumentStorage`.
