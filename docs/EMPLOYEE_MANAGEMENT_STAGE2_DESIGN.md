# Employee Management Module — Stage 2 Architecture & Design Report

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Phase:** Stage 2 — Database Design, Unexecuted Migration & Security Contracts  
**Date:** 2026-12-29

> **Strict Safety Confirmation:** Zero migrations were executed, zero databases were written, zero secrets/keys were hardcoded, and zero existing APIs or public website files were modified.

---

## 1. Exact Database Schema Proposal & Unexecuted Migration

- **Migration File (UNEXECUTED):** [a7b8c9d0e1f2_extend_employee_management.py](file:///e:/GIT/Drpits.com/backend-fastapi/migrations/versions/a7b8c9d0e1f2_extend_employee_management.py) (`down_revision = f6a7b8c9d0e1`)
- **Existing `employees` table (7 additive nullable columns):** `blood_group`, `marital_status`, `work_location`, `probation_period_months`, `confirmation_date`, `current_address_line1`, `permanent_address_line1`.
- **5 New Tables (all FK `ON DELETE RESTRICT`, except `account_setup_tokens` `ON DELETE CASCADE`):**
  1. `employee_identities` (`employee_id` unique, `aadhaar_masked`, `aadhaar_encrypted`, `pan_masked`, `pan_encrypted`, `verified_at`, `verified_by`, audit columns)
  2. `employee_bank_accounts` (`employee_id`, `account_holder_name`, `bank_name`, `account_number_masked`, `account_number_encrypted`, `ifsc_code`, `bank_branch`, `is_primary`, `is_active`, audit columns)
  3. `employee_documents` (`employee_id`, `document_type`, `original_filename`, `storage_key` unique, `mime_type`, `size_bytes`, `sha256_checksum`, `is_archived`, audit columns)
  4. `employee_employment_history` (append-only: `employee_id`, `event_type`, `previous_data`, `new_data`, `effective_date`, `reason`, `changed_by`, `created_at`)
  5. `account_setup_tokens` (`user_id`, `token_hash` unique, `expires_at`, `used_at`, `revoked_at`, `created_by`, `created_at`)
- **Downgrade Review:** Cleanly drops all indexes and the 5 new tables in reverse FK order, then drops the 7 added columns from `employees`. Zero existing data destroyed on upgrade.

---

## 2. API Endpoint Contracts (Planned for Stages 3–5)

| Method & Path | Permission | Purpose |
|---|---|---|
| `GET /api/v1/employees` | `employees:read` | Enhanced filters: `employment_type`, `joining_date_from`, `joining_date_to`, `sort_by`, `sort_order` |
| `POST /api/v1/employees` | `employees:create` (+ `employees:login_manage` if provisioning login) | Atomic Employee + optional/auto User + Role + BranchAccess + pending setup token |
| `GET/PUT /api/v1/employees/{id}/identity` | `employees:sensitive_read` / `employees:sensitive_manage` | Masked Aadhaar/PAN view & encrypted save |
| `GET/POST/PATCH /api/v1/employees/{id}/bank-accounts` | `employees:sensitive_read` / `employees:sensitive_manage` | Masked bank details view & encrypted save |
| `GET/POST /api/v1/employees/{id}/documents` | `employees:documents_read` / `employees:documents_manage` | List & upload private documents |
| `GET /api/v1/employees/{id}/documents/{doc_id}/download` | `employees:documents_read` | Authenticated download (`Content-Disposition: attachment`) |
| `GET /api/v1/employees/{id}/history` | `employees:history_read` | Append-only employment timeline |
| `GET /api/v1/employees/export?format=csv\|xlsx\|pdf` | `employees:export` | Bounded server-side export (branch/dept scoped) |
| `GET /api/v1/employees/analytics` | `employees:read` | Headcount by branch, dept, type, status, recent joinings |
| `POST /api/v1/auth/setup-password` | Public (rate-limited, valid setup token) | Consume single-use hashed setup token & activate pending account |

---

## 3. Permission Matrix (Existing `resource:action` Convention)

| Permission | Company Admin | HR Manager | Branch Manager | Dept Manager |
|---|:---:|:---:|:---:|:---:|
| `employees:sensitive_read` | ✓ | ✓ | — | — |
| `employees:sensitive_manage` | ✓ | ✓ | — | — |
| `employees:documents_read` | ✓ | ✓ | Branch-scoped | — |
| `employees:documents_manage` | ✓ | ✓ | — | — |
| `employees:history_read` | ✓ | ✓ | Branch-scoped | — |
| `employees:export` | ✓ | ✓ | — | — |
| `employees:login_manage` | ✓ | ✓ | — | — |

---

## 4. Document Storage & Sensitive Data Security Design

- **Storage Abstraction:** [document_storage.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/shared/storage/document_storage.py)
  - `DocumentStorageBackend` Protocol (pluggable for local dev, Supabase Storage, S3).
  - `LocalPrivateDocumentStorage` enforces resolved path-traversal protection (`base_dir not in candidate.parents`).
  - Validates max size (`5 MB`), allowed MIME (`application/pdf`, `image/jpeg`, `image/png`), and **leading magic bytes** (`%PDF-`, JPEG SOI, PNG signature).
  - Computes `sha256_checksum`; **never** serves public URLs.
- **Masking & Encryption Contract:** [sensitive_data.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/core/sensitive_data.py)
  - `mask_aadhaar`, `mask_pan`, `mask_bank_account`, `validate_ifsc`.
  - `encrypt_sensitive_value` / `decrypt_sensitive_value` **fail closed** (`503 ENCRYPTION_NOT_CONFIGURED`) if `FIELD_ENCRYPTION_KEY` or `cryptography` is missing.
- **Blocker Documented:** `cryptography` is **not** yet installed in `requirements.txt` and `FIELD_ENCRYPTION_KEY` is not yet configured in production env. Approve adding `cryptography>=43.0.0,<46.0.0` before implementing encrypted persistence in Stage 3.

---

## 5. Atomic Employee + ERP Login Provisioning Flow (E6)

Inside a single `UnitOfWork` transaction:
1. Validate employee fields, company, branch, department, designation, manager cycle check.
2. Validate login email uniqueness and assignable role (never `company_admin`, never permissions beyond acting user's authority).
3. Insert `employees` row (auto `DRP-EMP-XXXX`).
4. Insert `users` row with `employee_id`, **random unusable Argon2 hash** (never predictable default password), and `is_active = False` (pending setup) until activation completes.
5. Insert `user_roles` & `user_branch_access` rows.
6. Insert `account_setup_tokens` row with **SHA-256 hash** of a `secrets.token_urlsafe(32)` token (`expires_at = now + 24h`, single-use).
7. Record append-only `employee_employment_history` + `audit_logs` (no raw token/password logged).
8. Commit once — any failure rolls back the entire transaction.
9. **Deactivate Employee** atomically disables linked `users.is_active = False` and revokes all refresh tokens.
10. **No email sent yet** — activation flow exposes a secure admin-triggered pending state until email templates are approved.

---

## 6. Test Plan for Stages 3–7

- **Unit**: Masking/validation helpers, storage path-traversal & magic-byte rejection, fail-closed encryption error.
- **API**: Identity/bank RBAC (`403` without `employees:sensitive_read`), private document upload/download auth, atomic Employee+User rollback on duplicate email or unauthorized role, setup token single-use/expiry/revocation, deactivate/reactivate sync, employment history immutability, bounded exports.
- **Frontend**: Multi-section form validation, directory filters/sorting, tabbed `/erp/employees/[id]` profile, permission-gated tabs.
- **Playwright (Isolated Postgres 16)**: Create employee with linked login, verify User + role + branch access, deactivate & verify login blocked, reactivate.

---

## 7. Files Created in Stage 2 (Review & Approval Required)

1. [a7b8c9d0e1f2_extend_employee_management.py](file:///e:/GIT/Drpits.com/backend-fastapi/migrations/versions/a7b8c9d0e1f2_extend_employee_management.py) *(unexecuted)*
2. [document_storage.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/shared/storage/document_storage.py)
3. [sensitive_data.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/core/sensitive_data.py)
4. [EMPLOYEE_MANAGEMENT_STAGE2_DESIGN.md](file:///e:/GIT/Drpits.com/docs/EMPLOYEE_MANAGEMENT_STAGE2_DESIGN.md)

**Stopped after Stage 2 for your review.** Please approve:
1. Adding `cryptography` to `requirements.txt` (`pyproject.toml`) for Fernet field encryption (with `FIELD_ENCRYPTION_KEY` from env).
2. Proceeding to **Stage 3 (E2 Backend implementation + unit/API tests)** while keeping the Alembic migration unexecuted against production.
