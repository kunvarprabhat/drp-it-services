# Employee Management Module — Phase E1 Existing Code Audit

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Phase:** E1 — Read-Only Existing Code Audit  
**Date:** 2026-12-29  
**Architecture:** Single-Company Modular Monolith (Clean Architecture), FastAPI + SQLAlchemy 2.x Async + PostgreSQL, Next.js 16 + React 19 + TypeScript strict + Tailwind CSS 4.

> **Important:** Zero source code was modified and zero database migrations were created or executed in E1.

---

## 1. Existing Implementation Inventory

### Backend (`backend-fastapi/src/drp/modules/employees/`)
- **Domain Entity:** `domain/entities/employee.py` — `Employee` dataclass with `Gender` (`male`, `female`, `non_binary`, `prefer_not_to_say`), `EmploymentType` (`full_time`, `part_time`, `contract`, `intern`), and `EmploymentStatus` (`active`, `inactive`, `terminated`).
- **ORM Model:** `infrastructure/models/employee_model.py` — single table `employees` (`BaseEntityMixin`):
  - **Identity / Personal:** `id` (UUID), `company_id`, `employee_code` (unique, auto-generated `DRP-EMP-XXXX`), `first_name`, `middle_name`, `last_name`, `work_email` (unique, nullable), `personal_email`, `phone`, `alternate_phone`, `date_of_birth`, `gender`, `profile_photo_ref`.
  - **Employment:** `joining_date`, `employment_type`, `employment_status`, `primary_branch_id` (FK `branches.id`), `department_id` (FK `departments.id`), `designation_id` (FK `designations.id`), `manager_id` (self-FK `employees.id`), `termination_date`, `termination_reason`, `is_active`.
  - **Contact / Address / Emergency:** `address_line1`, `city`, `state`, `country`, `postal_code`, `emergency_contact_name`, `emergency_contact_phone`, `emergency_contact_relation`.
  - **Audit Mixins:** `created_at`, `created_by`, `updated_at`, `updated_by`.
- **Existing APIs (`presentation/routes.py`):**
  - `GET /api/v1/employees` (paginated, `search`, `branch_id`, `department_id`, `designation_id`, `employment_status`, branch & department scope enforced)
  - `POST /api/v1/employees` (`employees:create`, branch scope enforced)
  - `GET /api/v1/employees/{employee_id}` (`employees:read`, `_assert_employee_scope`)
  - `PATCH /api/v1/employees/{employee_id}` (`employees:update`, `_assert_employee_scope`)
  - `POST /api/v1/employees/{employee_id}/deactivate` (`employees:manage`)
  - `POST /api/v1/employees/{employee_id}/reactivate` (`employees:manage`)
  - `POST /api/v1/employees/{employee_id}/terminate` (`employees:manage`)
- **Existing Employee–User Relationship:** `users.employee_id` (`FK employees.id ON DELETE RESTRICT`, nullable, unique one-to-one). **No duplicate employee or user table exists.**
- **Existing Migrations (`migrations/versions/`):**
  - `dbb377311f0b` initial website tables
  - `a1b2c3d4e5f6` organization tables
  - `b2c3d4e5f6a7` organization audit columns
  - `c3d4e5f6a7b8` `employees` table
  - `d4e5f6a7b8c9` auth & RBAC tables (`users`, `refresh_tokens`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_branch_access`)
  - `e5f6a7b8c9d0` `audit_logs` table
  - `f6a7b8c9d0e1` geography masters (`countries`, `states`, `cities`)
- **Existing RBAC Permissions (`rbac_seed.py` — `resource:action` format):**
  - `employees:read`, `employees:create`, `employees:update`, `employees:manage`
  - `users:read`, `users:manage`, `branches:assign`, `roles:manage`, `audit:read`
  - Note: Existing project uses **colon** notation (`resource:action`), not dot notation. New permissions must follow `employees:<action>` to stay consistent.

### Frontend (`frontend/src/features/erp/employees/`)
- **Route:** `/erp/employees` (`src/app/(erp)/erp/employees/page.tsx`)
- **Files:**
  - `pages/ErpEmployeesPage.tsx` — Directory table with search, branch/department/designation/status filters, pagination, create/edit/view/deactivate actions.
  - `components/EmployeeForm.tsx` — Add/Edit form with geography master dropdowns.
  - `components/EmployeeDetailsPanel.tsx` — Details drawer/panel.
  - `api/employeeService.ts` — Typed API client using `erpFetch`.
  - `types/employee.types.ts`, `validation/employeeValidation.ts`, `employees.test.ts`.

---

## 2. Gap Analysis (What Is Missing for E2–E8)

| Area | Current State | Missing for E2–E8 |
|---|---|---|
| **Personal / Employment Fields (E2)** | Basic fields present | `blood_group`, `marital_status`, `work_location`, `probation_period_months`, `confirmation_date`, `permanent_address`, `current_address` split. |
| **Extended Employment Status (E8)** | `active`, `inactive`, `terminated` | `probation`, `confirmed`, `notice_period`, `resigned` (consistent single enum; avoid duplicate status fields). |
| **Sensitive Identity & Bank Info (E2)** | Not present | Separate encrypted/protected `employee_identities` (`aadhaar_masked`, `aadhaar_encrypted`, `pan_masked`, `pan_encrypted`) and `employee_bank_accounts` (`account_holder_name`, `bank_name`, `account_number_masked`, `account_number_encrypted`, `ifsc`, `bank_branch`), strictly masked in API/UI and gated by dedicated RBAC permissions. |
| **Documents Storage (E2/E5)** | Only `profile_photo_ref` string | `employee_documents` metadata table + private storage abstraction + MIME/size/content validation + authorized download endpoint. **Note:** No cloud object storage (S3/Supabase Storage) is currently wired in backend code. |
| **Automatic ERP Login Provisioning (E6)** | Manual separate `POST /users` | Atomic single-transaction Employee + User creation + role + branch access + audit log. **Note:** Resend email service exists for lead alerts, but **no password-setup invitation token table/flow exists yet**; we must create `account_setup_tokens` (hashed single-use token, short expiry) or pending-activation workflow. |
| **Deactivate/Reactivate Sync (E6)** | Deactivating Employee does NOT disable linked User | `DeactivateEmployeeUseCase` should also set linked `users.is_active = False` and revoke refresh tokens atomically. |
| **Employment History (E7)** | Only generic `audit_logs` | Dedicated `employee_employment_history` append-only table tracking `change_type`, `field_name`, `previous_value`, `new_value`, `effective_date`, `reason`, `changed_by`, `created_at`. |
| **Directory Filters & Export (E4)** | Search + basic filters + pagination | `employment_type` filter, `joining_date_from`/`to` range, sorting, server-side **PDF** and **Excel/CSV** export endpoints (streaming/bounded). |
| **Employee Profile Page (E5)** | Inline `EmployeeDetailsPanel` | Dedicated `/erp/employees/[id]` route with tabbed UI (Overview, Personal, Employment, Contact, Documents, Bank, Login & Permissions, Employment History, Activity History + cleanly marked future-ready tabs). |
| **Reporting Dashboard (E8)** | Basic total/active employee counts | Dedicated `GET /api/v1/employees/analytics` (headcount by branch, department, employment type, status, recent joinings). |

---

## 3. Proposed New RBAC Permissions (Following Existing `resource:action` Convention)

- `employees:sensitive_read` — View masked/authorized identity & bank fields (no raw logging)
- `employees:sensitive_manage` — Create/update identity & bank details
- `employees:documents_read` — View/download employee documents
- `employees:documents_manage` — Upload/archive employee documents
- `employees:history_read` — View employment history timeline
- `employees:export` — Export employee directory (CSV/Excel/PDF)
- `employees:login_manage` — Provision/manage linked ERP login account during onboarding

---

## 4. Proposed Database Changes (Additive Only — NOT Executed Yet)

**Existing `employees` table (additive nullable columns):**
- `blood_group`, `marital_status`, `work_location`, `probation_period_months`, `confirmation_date`, `current_address_line1`, `permanent_address_line1` (all nullable for full backward compatibility).

**New tables:**
1. `employee_identities` (`employee_id` unique FK `RESTRICT`, encrypted + masked Aadhaar/PAN fields, `verified_at`, audit columns).
2. `employee_bank_accounts` (`employee_id` FK `RESTRICT`, `account_holder_name`, `bank_name`, encrypted + masked `account_number`, `ifsc_code`, `bank_branch`, `is_primary`, audit columns).
3. `employee_documents` (`employee_id` FK `RESTRICT`, `document_type`, `original_filename`, `storage_key`, `mime_type`, `size_bytes`, `sha256_checksum`, `is_archived`, audit columns).
4. `employee_employment_history` (append-only: `employee_id` FK `RESTRICT`, `event_type`, `previous_data` JSONB, `new_data` JSONB, `effective_date`, `reason`, `changed_by`, `created_at`).
5. `account_setup_tokens` (`user_id` FK `CASCADE`, `token_hash` unique, `expires_at`, `used_at`, `created_at`) — enables secure single-use password setup without predictable default passwords.

**No multi-tenancy / no `tenant_id`. Zero changes to public website tables.**

---

## 5. Security Concerns & Design Safeguards

1. **Encryption at Rest for Aadhaar/PAN/Bank Account Numbers**: Do NOT store raw Aadhaar, PAN, or bank account numbers in plaintext or `audit_logs`. Use authenticated encryption (e.g., Fernet/AES-GCM via an env key `FIELD_ENCRYPTION_KEY`) and return masked values (`XXXX-XXXX-1234`) by default.
2. **Never Auto-Grant Company Admin or Predictable Passwords (E6)**: Auto-provisioned ERP logins must start safely (random unusable password hash or pending setup token), require explicit assignable role validation, and never grant `company_admin`.
3. **Private Document Storage**: Do not expose uploaded files as public static URLs. Serve via authenticated `GET /api/v1/employees/{id}/documents/{doc_id}/download` with RBAC + branch scope checks + `Content-Disposition: attachment`.
4. **No Unapproved Production Migrations**: Migration files will be prepared for review and tested offline (`alembic upgrade --sql`) or against isolated CI PostgreSQL 16 only.

---

## 6. Recommended Implementation Sequence (Pending Approval)

1. **Stage 2 — Design & Migration File Prep:** Define exact Alembic migration (unexecuted), Fernet masking helper, new RBAC permissions, and API contracts for review.
2. **Stage 3 — E2 Backend:** Extended Employee Master, Identity/Bank masking, Documents metadata & private storage interface, tests.
3. **Stage 4 — E6 Atomic Login Provisioning:** Single-transaction Employee + User + Role + BranchAccess + `account_setup_tokens` + deactivate/reactivate sync, tests.
4. **Stage 5 — E7 & E8 Backend:** Employment History table/APIs, extended status enum, Directory filters/sorting/export (CSV/Excel/PDF), Analytics endpoint, tests.
5. **Stage 6 — E3, E4, E5 Frontend:** Multi-section Add/Edit form, enhanced Directory with filters/export, dedicated `/erp/employees/[id]` tabbed Profile page.
6. **Stage 7 — Full Verification:** Backend pytest/Ruff/pip check, Frontend lint/tests/tsc/build, Playwright E2E against isolated PostgreSQL 16, and `docs/EMPLOYEE_MANAGEMENT_IMPLEMENTATION_REPORT.md`.
