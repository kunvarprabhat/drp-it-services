# Email Consent & Suppression Management — Report (Step 10)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Separate Communication Preferences (`email_contact_preferences`)

- `marketing_consent_status` (`unknown` / `subscribed` / `unsubscribed`)
- `newsletter_consent_status` (`unknown` / `subscribed` / `unsubscribed`)
- `transactional_enabled` (`bool`, default `True`)
- `operational_enabled` (`bool`, default `True`)
- Tracks `consent_source`, `consent_recorded_at`, `consent_withdrawn_at`, `updated_at`.

## 2. Suppression Types & Policy

- Supported types: `unsubscribe`, `bounce`, `complaint`, `manual`.
- **Policy Enforcement Fix (Step 10)**: In `POST /api/v1/email/compose/queue`, marketing unsubscribes (`SuppressionType.UNSUBSCRIBE`) block **marketing** sends (`is_marketing=True`) without blocking necessary **transactional/operational** sends (`is_marketing=False`). Hard bounces, complaints, and manual suppressions continue to block all sends.
- Re-importing a contact via CSV never removes suppression or auto-grants marketing consent.

## 3. Secure Public Unsubscribe (`POST /api/v1/email/public/unsubscribe`)

- Unauthenticated, rate-limited (`20 req / 60s`).
- Accepts unpredictable 32-byte URL-safe opaque token; stores only SHA-256 hash (`email_unsubscribe_tokens.token_hash`).
- Checks expiry (`30 days`), does not expose internal IDs, and is **idempotent** (does not duplicate suppression rows).

## 4. Frontend UI

- Available under `/erp/emails/recipients` (**External Contacts** consent actions + **Suppression List** tab with manual add/remove gated by `emails:manage`).
