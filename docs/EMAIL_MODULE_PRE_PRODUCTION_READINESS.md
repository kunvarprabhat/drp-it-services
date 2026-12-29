# Email Module — Final Pre-Production Readiness Review

**Date**: 2026-12-29  
**Overall Verdict**: **NOT READY FOR PRODUCTION** — Ready for commit/push to run PostgreSQL 16 CI, with 2 explicit pre-production blockers (`get_email_sender()` production wiring and queue worker scheduling) documented below.  
**Safety**: Zero production DB writes, zero migrations executed, zero real emails sent, zero env vars modified, zero commits/pushes/deploys.

---

## 1. Readiness Checklist

| # | Check | Status | Actual Evidence / Notes |
| --- | --- | --- | --- |
| 1 | Git status & current branch | **PASS** | Branch `main`, HEAD `2c63883`, 38 uncommitted entries (no `.env` or secrets staged) |
| 2 | GitHub Actions PostgreSQL 16 workflow | **PASS** | `.github/workflows/erp-e2e-ci.yml` uses ephemeral `postgres:16`, `USE_TEST_DATABASE_URL: "true"`, masked ephemeral `FIELD_ENCRYPTION_KEY` |
| 3 | All 6 PG integration tests collected in CI | **PASS** | `pytest --collect-only tests/integration/ -q` collected **6 tests** (`email`: 2, `employee_e2`: 3, `website`: 1) |
| 4 | Pending migrations (`a7b8c9d0e1f2`, `b8c9d0e1f2a3`) & downgrade paths | **BLOCKED** | Linear chain verified offline (`b8c9d0e1f2a3 (head)`); live PG 16 execution awaits CI push |
| 5 | `FIELD_ENCRYPTION_KEY` deployment config | **PASS (config required)** | `sensitive_data.py` reads `os.getenv("FIELD_ENCRYPTION_KEY") or settings.field_encryption_key` and fails closed (`503`) if missing/invalid |
| 6 | Gmail SMTP activation procedure | **NOT VERIFIED (manual)** | `GmailSmtpAdapter` mocked only; real App Password entry via `/erp/emails/providers` + explicit test email send require manual approval |
| 7 | Background queue worker startup & shutdown | **NOT IMPLEMENTED** | `process_pending_deliveries()` exists and is tested, but is not wired to a FastAPI lifespan loop or Vercel Cron schedule |
| 8 | Queue recovery after process restart | **PASS (DB design) / NOT VERIFIED (live)** | Deliveries persist in `email_deliveries` with `status` + `idempotency_key`; needs live PG 16 CI + scheduled runner verification |
| 9 | No production `MockEmailSender` usage | **FAIL (Pre-Prod Blocker)** | `queue_worker.assert_production_sender_allowed()` blocks `MockEmailSender` in prod, **but** `get_email_sender()` in `routes.py` still returns `_mock_sender` |
| 10 | No secrets in source code / logs / bundles | **PASS** | Zero hardcoded passwords/tokens; `ProviderResponse` masks credentials; `FIELD_ENCRYPTION_KEY` generated & masked in CI |
| 11 | Production migration & rollback procedure | **PASS (documented)** | Backup first → CI green → approve → `alembic upgrade head` → smoke test; **never** run `alembic downgrade` on populated prod DB |
| 12 | Public website unaffected | **PASS** | `test_v1_website.py` passed; `next build` generated all `47/47` routes cleanly |

---

## 2. Pre-Production Blockers (Must Resolve Before Going Live)

1. **Wire `get_email_sender()` in `routes.py`** so production requests resolve the active `EmailProvider` via `build_provider_adapter(...)` (or fail closed with `503` if none configured), instead of returning `_mock_sender`.
2. **Schedule `process_pending_deliveries()`** using a Vercel Cron / scheduled endpoint (serverless-safe) rather than an in-process infinite loop.
3. **Run GitHub Actions PostgreSQL 16 CI** (commit & push on an approved branch) to verify all 6 skipped integration tests + both migrations (`a7b8c9d0e1f2`, `b8c9d0e1f2a3`).
4. **Provision `FIELD_ENCRYPTION_KEY`** in production environment variables and configure Gmail App Password via `/erp/emails/providers` UI only.
