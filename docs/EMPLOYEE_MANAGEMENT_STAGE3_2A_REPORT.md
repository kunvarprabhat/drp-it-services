# Employee Management — Stage 3.2-A (PostgreSQL 16 CI Integration Test Preparation) Report

**Status**: Prepared & locally verified (**live PostgreSQL 16 execution is PENDING GitHub Actions CI run**).  
**Production DB Accessed**: **NO**.  
**Migrations Executed**: **NO** (`a7b8c9d0e1f2` remains unexecuted).  
**Commits / Pushes / Deploys**: **NONE**.

---

## 1. Changes Made

1. **H-2 — Partial Unique Index & Locking for Single Primary Bank Account**
   - `backend-fastapi/migrations/versions/a7b8c9d0e1f2_extend_employee_management.py`: Added `uq_employee_bank_accounts_single_primary` (`UNIQUE (employee_id) WHERE is_primary = true`) in `upgrade()` and dropped it in `downgrade()`.
   - `backend-fastapi/src/drp/modules/employees/infrastructure/models/employee_model.py`: Added matching `Index(..., unique=True, postgresql_where=text("is_primary = true"))` on `EmployeeBankAccountModel.__table_args__`.
   - `backend-fastapi/src/drp/modules/employees/infrastructure/repositories/employee_extended_repository.py`: In `SqlAlchemyEmployeeExtendedRepository.save_bank_account()`, added row-level locking (`SELECT employees.id ... FOR UPDATE`) before clearing existing `is_primary=True` rows and inserting the new primary row.

2. **L-1 — Race-Free Identity Upsert**
   - `backend-fastapi/src/drp/modules/employees/infrastructure/repositories/employee_extended_repository.py`: Replaced read-then-insert/update in `SqlAlchemyEmployeeExtendedRepository.upsert_identity()` with atomic PostgreSQL `INSERT ... ON CONFLICT (employee_id) DO UPDATE ... RETURNING`.

3. **CI Workflow Ephemeral Encryption Key**
   - `.github/workflows/erp-e2e-ci.yml`: Added stdlib generation + `::add-mask::` for `FIELD_ENCRYPTION_KEY` (`base64.urlsafe_b64encode(os.urandom(32)).decode("ascii")`), requiring no external dependency before `pip install`.

4. **Dedicated PostgreSQL 16 Integration Test Suite**
   - `backend-fastapi/tests/integration/test_postgres_employee_e2.py`: Added 3 isolated PostgreSQL 16 integration tests guarded by `assert_safe_test_database_url(TEST_DATABASE_URL, production_url=DATABASE_URL)`:
     - `test_postgres_e2_schema_indexes_and_head` — Verifies all 5 new E2 tables, `uq_employee_bank_accounts_single_primary` partial unique index, and `alembic_version == 'a7b8c9d0e1f2'`.
     - `test_postgres_e2_persistence_encryption_rollback_and_constraints` — Verifies cross-session persistence, Fernet encryption at rest (no plaintext), `created_by` persistence on documents, `CHECK (size_bytes > 0)`, `UNIQUE (storage_key)`, history JSON persistence & rollback, and `ON DELETE RESTRICT` on `employees`.
     - `test_postgres_e2_concurrent_primary_bank_and_identity_upsert` — Runs 5 concurrent `upsert_identity` calls (asserting 1 row, zero `IntegrityError`) and 5 concurrent `save_bank_account(is_primary=True)` calls (asserting 5 rows, exactly 1 primary).

---

## 2. CI PostgreSQL 16 Configuration Review

Verified `.github/workflows/erp-e2e-ci.yml`:
- Ephemeral `postgres:16` service container (`drp_test` / `drp_erp_test`) with `pg_isready` health check.
- `TEST_DATABASE_URL=postgresql+asyncpg://drp_test:drp_test_password@127.0.0.1:5432/drp_erp_test` and `USE_TEST_DATABASE_URL: "true"`.
- Runs `alembic upgrade head` (which automatically executes through `a7b8c9d0e1f2`), `python scripts/seed_test_env.py`, `ruff check src tests`, `pytest -q` (executes all 4 PostgreSQL integration tests), frontend checks, and Playwright E2E.
- Zero production credentials, zero Supabase references.

---

## 3. Local Verification Results

Executed in `e:\GIT\Drpits.com\backend-fastapi`:
- **pytest**: `98 passed, 4 skipped, 3 warnings in 20.87s`
  - Skipped: 1 existing `test_postgres_website.py` test + 3 new `test_postgres_employee_e2.py` tests (because `TEST_DATABASE_URL` is not set locally).
- **Ruff**: `All checks passed!` (`src`, `tests`, `scripts/seed_test_env.py`, `migrations/env.py`)
- **pip check**: `No broken requirements found.`
- **alembic heads**: `a7b8c9d0e1f2 (head)`

---

## 4. CI Execution Status

- **Live PostgreSQL 16 execution**: **PENDING** (not yet pushed/run in GitHub Actions; approval required to commit/push).
- **Local claim**: Do **not** treat the 3 new PostgreSQL tests as passed until GitHub Actions CI executes them against live PostgreSQL 16.

---

## 5. Remaining Open Findings

- **M-3 (Medium)**: Replace relative `LocalPrivateDocumentStorage` with a private cloud backend (Supabase Storage / S3) before Vercel production deployment.
- **L-2 (Low)**: Optional cleanup of redundant unique indexes on `employee_identities.employee_id` and `account_setup_tokens.token_hash`.
- **L-4 (Low)**: Stream/cap document upload reads at `MAX_DOCUMENT_SIZE_BYTES + 1`.
- **L-5 (Low)**: Pass `company_id` / `department_id` in `extended_routes.py` audit events.
