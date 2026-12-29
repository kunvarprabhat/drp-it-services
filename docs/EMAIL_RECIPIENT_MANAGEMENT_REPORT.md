# Internal & External Email Recipient Management — Report (Step 7)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Internal ERP Recipients (`GET /api/v1/email/recipients/internal`)

- Queries existing `EmployeeRepository` directly (**never** duplicates employee data into `email_contacts`).
- Enforces `emails:read`, `require_branch_access`, active-only filtering, server-side search, and server-side pagination.
- Returns minimal fields (`source_type`, `source_id`, `name`, `email`, `employee_code`, `branch_id`, `is_active`).
- **Note**: Customer, Vendor, and Lead ERP repositories do not yet exist in the repository; they will plug into this endpoint once implemented.

---

## 2. External Contacts (`/api/v1/email/recipients`)

- Full lifecycle: `GET` (search/filter/group/tag/pagination), `POST` (email normalization & duplicate `409` protection), `GET/{id}`, `PATCH/{id}`, `POST/{id}/archive`, and **`POST/{id}/restore`** (added in Step 7).
- Never silently overwrites duplicate contacts (`uq_email_contacts_email`).

---

## 3. Frontend UI (`/erp/emails/recipients`)

- Added **All Contacts** tab combining Internal ERP recipients and External contacts.
- Existing **Internal Recipients**, **External Contacts** (with Archive/Restore toggle), **Groups**, **Tags**, **Segments**, and **Suppression List** tabs all backed by real APIs.
