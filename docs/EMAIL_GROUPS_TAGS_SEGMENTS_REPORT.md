# Email Groups, Tags & Dynamic Segments — Report (Step 8)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Groups (`/api/v1/email/groups`)
- `GET/POST /groups`, `PATCH /groups/{id}` (update/archive via `status`), `POST /groups/{id}/members` (bulk assign), `DELETE /groups/{id}/members/{contact_id}`.
- Live member counts computed from `email_contact_group_members`.

## 2. Tags (`/api/v1/email/tags`)
- `GET/POST /tags`, `POST /recipients/{id}/tags` (assign tags to contacts).

## 3. Dynamic Segments (`/api/v1/email/segments`)
- `GET/POST /segments`, `POST /segments/estimate`.
- Explicit backend filter allowlist (`contact_type`, `status`, `group_id`, `tag_id`, `search`) — unknown keys or raw SQL rejected with `422`.
- Added **Create Segment** + **Estimate Count** controls inside the **Segments** tab in `EmailRecipientsPage.tsx`.

## 4. Verification
- Covered by `tests/api/test_dynamic_email_module.py` (`test_recipients_internal_csv_groups_segments_consent_and_unsubscribe`).
- Frontend ESLint + `tsc --noEmit` verified clean.
