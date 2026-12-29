# Employee Management — Stage 3.1 Review (Persistence, Migration & Security)

**Date**: 2026-12-29  
**Scope**: Read-only audit + 3 minimal safe defect fixes (no migrations executed, no DB connections, no commits/pushes, no E6/frontend work).  
**Migration Status**: `a7b8c9d0e1f2` (`down_revision = f6a7b8c9d0e1`) is the single Alembic head (`alembic heads` verified offline) and remains **unexecuted**.

---

## 1. Executive Summary

- **SQL Persistence Status**: **Implemented** (`SqlAlchemyEmployeeExtendedRepository` exists for identity, bank accounts, documents, and employment history), **but NOT yet tested against real PostgreSQL** because migration `a7b8c9d0e1f2` has not been executed.
- **Migration Readiness for Isolated Test PostgreSQL**: **READY (with noted follow-up recommendations)** — all ORM column names, types, nullability, lengths, FKs, `ON DELETE` rules, unique/check constraints, and revision linkage match `a7b8c9d0e1f2`.
- **Production Readiness**: **NOT READY yet** — requires:
  1. Isolated PostgreSQL 16 migration + integration tests for the 4 new SQLAlchemy repositories.
  2. Partial unique index + concurrency protection for `is_primary=True` on `employee_bank_accounts`.
  3. Cloud private document storage backend (Supabase Storage / S3) for Vercel serverless (current `LocalPrivateDocumentStorage` is ephemeral on serverless).
  4. Provisioning `FIELD_ENCRYPTION_KEY` in deployment environments.

---

## 2. Real Database Persistence & Production Route Wiring

- `extended_routes.py` wires `get_employee_ext_repo()` to `SqlAlchemyEmployeeExtendedRepository(uow.session)` whenever `uow` is a `SqlAlchemyUnitOfWork` (which is always the case when `DATABASE_URL` is configured).
- `_in_memory_ext_repo` is used **only** when `get_session_factory()` returns `None` (DB-less unit tests / local dev).
- **Fixed Defect (H-1)**: Previously, `get_employee_ext_repo()` did **not** fail closed when `settings.is_production` was `True` (unlike `get_employee_repository()` in `dependencies.py`). Fixed to raise `AppError` with `DATABASE_UNAVAILABLE`.
- **Fixed Defect (M-1)**: `SqlAlchemyEmployeeExtendedRepository.save_document()` previously omitted `created_by=document.created_by`, so uploader identity would have been `NULL` in PostgreSQL. Fixed.
- **Remaining Persistence Caveat (H-2)**: `SqlAlchemyEmployeeExtendedRepository.save_bank_account()` uses a read-then-update pattern to clear existing `is_primary=True` rows, with no PostgreSQL partial unique index (`UNIQUE (employee_id) WHERE is_primary = true`) and no `SELECT ... FOR UPDATE`. Concurrent requests can create two primary bank accounts.
- **Remaining Persistence Caveat (L-1)**: `upsert_identity()` does a `SELECT` then `INSERT`/`UPDATE`; two concurrent first-time inserts can raise `IntegrityError` on `uq_employee_identities_employee_id`.

---

## 3. ORM & Migration Consistency (`a7b8c9d0e1f2`)

- **Alembic revision graph**: `alembic heads` confirms single linear head `a7b8c9d0e1f2 (head)` with `down_revision = f6a7b8c9d0e1`.
- **Table & column parity**: Verified 1:1 parity between `employee_model.py` and `a7b8c9d0e1f2`:
  - `employees` (7 additive nullable columns: `blood_group` `VARCHAR(12)`, `marital_status` `VARCHAR(24)`, `work_location` `VARCHAR(120)`, `probation_period_months` `INTEGER`, `confirmation_date` `DATE`, `current_address_line1` `VARCHAR(255)`, `permanent_address_line1` `VARCHAR(255)`).
  - `employee_identities` (`employee_id` unique FK `employees.id ON DELETE RESTRICT`, masked + `Text` ciphertext columns, `verified_at`/`verified_by`).
  - `employee_bank_accounts` (FK `employees.id ON DELETE RESTRICT`, masked `VARCHAR(32)` + `Text` ciphertext, `ifsc_code` `VARCHAR(16)`, `is_primary`, `is_active`).
  - `employee_documents` (FK `employees.id ON DELETE RESTRICT`, unique `storage_key` `VARCHAR(500)`, `CHECK (size_bytes > 0)`, `sha256_checksum` `VARCHAR(64)`, `is_archived`).
  - `employee_employment_history` (FK `employees.id ON DELETE RESTRICT`, append-only JSON `previous_data`/`new_data`, `effective_date`, `reason`, `changed_by`, `created_at`).
  - `account_setup_tokens` (FK `users.id ON DELETE CASCADE`, unique `token_hash` `VARCHAR(64)`, `expires_at` indexed, `used_at`, `revoked_at`, `created_by`, `created_at`) — schema ready for future E6; E6 not implemented.
- **Model registry**: All 4 new ORM models are imported and exported in `model_registry.py`.
- **Downgrade order**: Reverse creation order (child tables dropped before columns on `employees`). **Note**: Downgrade permanently drops all E2 data and should not be run on populated production DBs.
- **Minor Finding (L-2)**: `employee_identities.employee_id` and `account_setup_tokens.token_hash` each define both a `UniqueConstraint` and a `unique=True` index, creating redundant B-tree indexes. Harmless functionally.

---

## 4. Security Review

- **Fernet Encryption**: Authenticated encryption (`AES-128-CBC + HMAC-SHA256`) with random IV per call; fails closed with HTTP `503` when key missing/invalid and HTTP `500` on tampered ciphertext.
- **Fixed Defect (M-2)**: `drp/core/sensitive_data.py` read `os.getenv("FIELD_ENCRYPTION_KEY")` directly, ignoring `settings.field_encryption_key` loaded from `.env`. Fixed to check `(os.getenv("FIELD_ENCRYPTION_KEY") or settings.field_encryption_key).strip()`.
- **Plaintext / Ciphertext Exposure**: API schemas expose only `aadhaar_masked`, `pan_masked`, and `account_number_masked`; `storage_key` is excluded from `DocumentMetadataResponse`; audit entries log only masked values / metadata.
- **RBAC & Branch Isolation**: Every E2 route enforces `get_current_principal`, granular permissions (`employees:sensitive_read`/`manage`, `employees:documents_read`/`manage`, `employees:history_read`, `employees:manage`), and `_assert_employee_scope`.
- **Document Storage Security**:
  - `validate_document_upload` enforces allowed MIME (`PDF`, `JPEG`, `PNG`), magic-byte prefix check, non-empty, and `<= 5 MB`.
  - `LocalPrivateDocumentStorage._safe_path()` uses `.resolve()` and verifies `self._base_dir in candidate.parents`, blocking path traversal and symlink escapes.
  - Failed DB writes delete the uploaded blob (`await storage.delete(stored.storage_key)`).
  - **Fixed Defect (L-3)**: `download_employee_document` now strips `\r` and `\n` in addition to `"` from the `Content-Disposition` filename.
  - **Remaining Security/Ops Caveat (M-3)**: `LocalPrivateDocumentStorage` uses relative `Path("private_uploads").resolve()`, which is unsuitable for Vercel serverless (ephemeral, non-shared filesystem). Must use an env-configured private cloud backend before production deployment.
  - **Remaining Caveat (L-4)**: `upload_employee_document` reads the full file body into memory (`await file.read()`) before checking `MAX_DOCUMENT_SIZE_BYTES`.
  - **Remaining Caveat (L-5)**: `extended_routes.py` audit events omit `company_id` and `department_id` (only `branch_id` is passed).

---

## 5. API & Backward Compatibility

- All 7 new master fields on `Employee` are optional/nullable (`None` default). Existing create/update/list/get callers work unchanged.
- Existing employee CRUD routes, error envelopes, pagination, RBAC, and public website APIs are completely untouched.

---

## 6. Findings Summary

| ID | Severity | Status | Summary |
| --- | --- | --- | --- |
| H-1 | **High** | **Fixed** | `get_employee_ext_repo()` failed open to `_in_memory_ext_repo` in production instead of raising `DATABASE_UNAVAILABLE`. |
| H-2 | **High** | Open (next phase) | Missing PostgreSQL partial unique index + locking for `employee_bank_accounts.is_primary`. |
| M-1 | **Medium** | **Fixed** | `SqlAlchemyEmployeeExtendedRepository.save_document()` dropped `created_by`. |
| M-2 | **Medium** | **Fixed** | `sensitive_data.py` ignored `settings.field_encryption_key` loaded from `.env`. |
| M-3 | **Medium** | Open (before prod) | `LocalPrivateDocumentStorage` uses relative CWD path; unsuitable for Vercel serverless. |
| L-1 | Low | Open | `upsert_identity()` race condition on concurrent first-time inserts. |
| L-2 | Low | Open | Redundant duplicate unique indexes on `employee_identities.employee_id` and `account_setup_tokens.token_hash`. |
| L-3 | Low | **Fixed** | Strip CR/LF from `Content-Disposition` filename. |
| L-4 | Low | Open | Full upload read into memory prior to size check. |
| L-5 | Low | Open | Audit events in `extended_routes.py` omit `company_id` / `department_id`. |

---

## 7. Test Coverage Gaps

All 7 tests in `tests/api/test_stage3_employee_e2.py` currently run against **in-memory repositories** and a temporary local directory. Missing **real PostgreSQL 16 integration tests** (against `TEST_DATABASE_URL` guarded by `test_guard.py`):
1. Migration `a7b8c9d0e1f2` upgrade/verify/downgrade cycle on isolated PostgreSQL 16.
2. SQLAlchemy persistence across separate sessions for identity, bank accounts, documents (`created_by` non-null), and history (JSON round-trip).
3. Transaction rollback on failed writes (verifying zero partial rows and deleted storage blob).
4. FK `ON DELETE RESTRICT` enforcement when deleting an employee with child rows.
5. `CHECK (size_bytes > 0)` and `UNIQUE (storage_key)` / `UNIQUE (employee_id)` DB constraint enforcement.
6. Concurrent primary bank account switching and concurrent identity upsert behavior.

---

## 8. Verification After Stage 3.1 Fixes

Executed in `e:\GIT\Drpits.com\backend-fastapi`:
- **pytest**: `98 passed, 1 skipped, 3 warnings in 33.82s`
- **Ruff**: `All checks passed!` (`src`, `tests`, `scripts/seed_test_env.py`, `migrations/env.py`)

---

## 9. Recommended Next Phase

1. **Stage 3.2 — Isolated PostgreSQL 16 Integration Test Run**: Run `alembic upgrade head` against an isolated `TEST_DATABASE_URL` PostgreSQL 16 database (never production Supabase) and execute SQLAlchemy integration tests for all 4 new repositories + constraints.
2. Optionally harden `H-2` (partial unique index + `SELECT ... FOR UPDATE`) and `L-2` (drop redundant unique indexes) before any production migration approval.
3. Configure a private cloud `DocumentStorageBackend` (Supabase Storage / S3) and `FIELD_ENCRYPTION_KEY` before production rollout.
