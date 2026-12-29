# Email Queue & Delivery Tracking — Report (Step 12)

**Date**: 2026-12-29  
**Status**: Complete and verified locally (mocked sender in tests; zero real bulk emails sent).  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Delivery Records & Reliability

- **Table**: `email_deliveries` (`idempotency_key` unique, `template_id`, `template_version_number`, `subject_snapshot`, `recipient_source_type`, `recipient_source_id`, `recipient_email`, `provider_id`, `provider_message_id`, `status`, `attempt_count`, sanitized `error_details`).
- **Statuses**: `pending`, `queued`, `sent`, `failed`, `bounced`, `suppressed`.
- **Idempotency**: Duplicate calls with the same `idempotency_key` return the existing record without re-sending.
- **Bounded Retry (`POST /api/v1/email/deliveries/{id}/retry`)**:
  - Added in Step 12 (`MAX_DELIVERY_ATTEMPTS = 3`).
  - Only retries `failed` deliveries; revalidates suppression before sending.
- **UI**: `/erp/emails/deliveries` (`EmailDeliveriesPage.tsx`) gated by `emails:read` / `emails:send`.
