# Email Compose & Recipient Resolution — Report (Step 11)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Implemented Route & Features (`/erp/emails/compose`)

- **UI**: `frontend/src/features/erp/emails/pages/EmailComposePage.tsx` + route `src/app/(erp)/erp/emails/compose/page.tsx`.
- **Navigation**: Added `Compose Email` link in `navigation.ts` gated by `emails:send`.
- **Capabilities**:
  - Select published template (version locked on queue).
  - Enter direct emails and/or select recipient groups.
  - Toggle **Marketing** vs **Transactional/Operational** consent policy.
  - **Check Eligibility** (`POST /api/v1/email/compose/preview-recipients`): shows `selected_unique`, `eligible`, `excluded_consent`, `suppressed`, and `invalid`.
  - **Preview Template** (`POST /api/v1/email/templates/{id}/preview`) inside `<iframe sandbox="" />`.
  - **Explicit confirmation checkbox** required before **Queue Email** (`POST /api/v1/email/compose/queue`) is enabled.
  - Zero real emails sent in tests/dev (uses `MockEmailSender`).
