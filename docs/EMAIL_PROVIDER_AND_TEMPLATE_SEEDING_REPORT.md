# Gmail Provider & System Email Template Seeding Report

**Date**: 2026-12-29  
**Status**: Complete and verified locally (no migrations executed, zero real emails sent, no commits/pushes).

---

## 1. Provider Seed (`email_seed.py`)

Idempotent `seed_email_defaults(repo, uow)` creates the default Gmail SMTP provider **only if missing**:
- **Name**: `Gmail`
- **Type**: `gmail_smtp`
- **Host / Port / Security**: `smtp.gmail.com` / `587` / `STARTTLS`
- **Username / From email**: `contactdrpits@gmail.com`
- **From name**: `DRP IT Services`
- **Password**: `None` (**never** seeded, hardcoded, or given a placeholder)
- **Initial state**: `is_active = False`, `is_default = False`
- **Activation guard**: `POST /api/v1/email/providers/{id}/activate` rejects activation without configured credentials (`422`).
- **UI Help**: Added concise Gmail App Password setup notice in `EmailProvidersPage.tsx`.

---

## 2. System Email Templates Seeded (Expanded to 30 — see `ERP_COMPLETE_EMAIL_TEMPLATE_CATALOG.md`)

Created **only if slug does not exist**; never overwrites customized templates or published versions.

1. `welcome` (`welcome`)
2. `employee_onboarding` (`employee_onboarding`)
3. `employee_account_setup` (`account_setup`)
4. `password_reset` (`password_reset`)
5. `password_changed` (`password_changed`)
6. `leave_request_submitted` (`leave_management`)
7. `leave_request_approved` (`leave_management`)
8. `leave_request_rejected` (`leave_management`)
9. `attendance_notification` (`attendance`)
10. `invoice_created` (`invoice`)
11. `payment_received` (`payment`)
12. `payment_reminder` (`payment`)
13. `contact_inquiry_admin_notification` (`contact_form`)
14. `contact_inquiry_acknowledgement` (`contact_form`)
15. `newsletter_welcome` (`newsletter`)
16. `marketing_campaign_default` (`marketing`)

---

## 3. Idempotency & Verification Results

- **Unit Test**: `backend-fastapi/tests/unit/test_email_seed.py`:
  - First seed: `providers_created == 1`, `templates_created == 16`, `templates_preserved == 0`.
  - Second seed (after setting password + customizing `welcome` subject): `providers_created == 0`, `templates_created == 0`, `templates_preserved == 16`, password & custom subject preserved intact.
- **Backend Suite**: **`113 passed, 6 skipped, 3 warnings in 36.40s`** (`PYTEST_EXIT=0`), `pip check` **`No broken requirements found.`** (`PIP_CHECK_EXIT=0`).
- **Ruff**: verified clean after wrapping 8 long lines in `email_seed.py`.
- **Migration Required**: None beyond existing unexecuted `b8c9d0e1f2a3`.

---

## 4. Remaining Manual Setup Steps

1. Commit & push to run PostgreSQL 16 CI (`6` integration tests).
2. Provision `FIELD_ENCRYPTION_KEY` & `EMAIL_QUEUE_CRON_SECRET`.
3. Approve & run Alembic migrations against production only after CI is green and backup verified.
4. Run `PYTHONPATH=src python -m drp.modules.emails.infrastructure.seed.email_seed` once against the migrated DB.
5. Enter the real Gmail App Password via `/erp/emails/providers` UI and activate Gmail.
