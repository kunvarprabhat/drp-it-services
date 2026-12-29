# Database-Driven Email Template Management — Report (Step 4)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Migration**: `b8c9d0e1f2a3` (unexecuted; zero production DB access, no commits/pushes).

---

## 1. Template Lifecycle & Versioning

All operations load/persist through backend APIs (`drp/modules/emails/`):
- **CRUD**: `GET/POST /api/v1/email/templates`, `GET/PATCH /api/v1/email/templates/{id}`.
- **Duplicate / Archive**: `POST /templates/{id}/duplicate`, `POST /templates/{id}/archive` (system templates protected against archiving/deletion).
- **Publish & Immutable Versioning**: `POST /templates/{id}/publish` increments `current_version`, writes an immutable `EmailTemplateVersion` snapshot, and updates `published_*` columns separately from draft edits.
- **Draft/Published Separation**: `PATCH /templates/{id}` updates draft fields only; `published_subject`/`published_html`/`published_plain_text`/`published_builder_json` remain unchanged until next publish.
- **Restore**: `POST /templates/{id}/versions/{version_id}/restore` creates a **new** version (`current_version + 1`) rather than rewriting history.
- **Historical Delivery Safety**: `email_deliveries` stores `template_version_number` and `subject_snapshot`.

---

## 2. Categories (All 15 Database-Driven)

Updated `DEFAULT_CATEGORIES` in `variable_registry.py` to include all 15 categories:
`General`, `Welcome`, `Employee Onboarding`, `Account Setup`, `Password Reset`, `Password Changed`, `Leave Management`, `Attendance`, `Invoice`, `Payment`, `Contact Form`, `Newsletter`, `Marketing`, `Transactional`, `Custom`.

---

## 3. Frontend UI (`/erp/emails/templates`)

- Search, category filter, status filter.
- Table columns: **Name**, **Category**, **Status**, **Version**, **Last Updated**, **Actions** (`Edit`, `History`, `Duplicate`, `Archive`).
- 13-block visual drag-and-drop builder, properties & variable copy panel, desktop/mobile/HTML/text preview (`sandbox=""`), version history & restore, brand settings.
- Real backend APIs via `emailApi.ts` / `erpFetch` (zero hardcoded template data).

---

## 4. Security & Verification

- Enforces RBAC (`emails:read`, `emails:manage`, `emails:send`), HTML/URL sanitization, and audit logging.
- Covered by `tests/api/test_dynamic_email_module.py` (`test_template_lifecycle_versioning_sanitization_and_test_send`).
- Local verification: backend `pytest` + Ruff and frontend `eslint` + `tsc` + `npm test` + `next build` green.
