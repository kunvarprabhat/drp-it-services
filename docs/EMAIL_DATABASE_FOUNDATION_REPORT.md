# Email Management — Database Foundation Report (Step 2)

**Date**: 2026-12-29  
**Status**: All **19 Email ORM models**, metadata registrations, and unexecuted Alembic migration `b8c9d0e1f2a3` verified locally.  
**Migration Execution**: **NOT executed** (must run against isolated `TEST_DATABASE_URL` / CI PostgreSQL 16 first).  
**Production DB / Commits / Pushes**: Untouched / None.

---

## 1. All 19 Registered Email Tables (`Base.metadata`)

| # | Model | Table Name | Key Constraints & Relationships |
| --- | --- | --- | --- |
| 1 | `EmailBrandSettingsModel` | `email_brand_settings` | UUID PK, JSON `social_links` |
| 2 | `EmailCategoryModel` | `email_categories` | Unique `slug` |
| 3 | `EmailTemplateModel` | `email_templates` | Unique `slug`, indexed `category`/`status`, draft & published columns separated |
| 4 | `EmailTemplateVersionModel` | `email_template_versions` | FK `email_templates.id` (`CASCADE`), unique `(template_id, version_number)` |
| 5 | `EmailContactModel` | `email_contacts` | Unique normalized `email`, `source_type`/`source_id` validated ref |
| 6 | `EmailContactGroupModel` | `email_contact_groups` | Unique `name` |
| 7 | `EmailContactGroupMemberModel` | `email_contact_group_members` | FKs `CASCADE`, unique `(group_id, contact_id)` |
| 8 | `EmailContactTagModel` | `email_contact_tags` | Unique `name` |
| 9 | `EmailContactTagAssignmentModel` | `email_contact_tag_assignments` | FKs `CASCADE`, unique `(contact_id, tag_id)` |
| 10 | `EmailContactPreferenceModel` | `email_contact_preferences` | Unique `contact_id`, FK `CASCADE`; **separate** `marketing_consent_status`, `newsletter_consent_status`, `transactional_enabled`, `operational_enabled` |
| 11 | `EmailSuppressionModel` | `email_suppressions` | Unique `email` |
| 12 | `EmailSegmentModel` | `email_segments` | Unique `name`, JSON `filters` |
| 13 | `EmailUnsubscribeTokenModel` | `email_unsubscribe_tokens` | Unique `token_hash`, indexed `expires_at`, FK `CASCADE` |
| 14 | `EmailProviderModel` | `email_providers` | Unique `name`, encrypted `password_encrypted`, indexed `is_active`/`is_default` |
| 15 | `EmailDeliveryModel` | `email_deliveries` | Unique `idempotency_key`, FKs `SET NULL` to template/provider, indexed `status`/`recipient_email` |
| 16 | `EmailImportJobModel` | `email_import_jobs` | Summary counts (`total`/`valid`/`imported`/`duplicate`/`failed`), indexed `status` |
| 17 | `EmailImportRowModel` | `email_import_rows` | FK `email_import_jobs.id` (`CASCADE`), per-row status & error |
| 18 | `EmailCampaignModel` | `email_campaigns` | FKs `SET NULL` to template/version/provider, `channel_type`, recipient counts |
| 19 | `EmailCampaignRecipientModel` | `email_campaign_recipients` | FK `email_campaigns.id` (`CASCADE`), unique `(campaign_id, resolved_email)` |

*(Note: Internal ERP employees are NOT duplicated into `email_contacts`; they are fetched via `EmployeeRepository`.)*

---

## 2. Migration Revision Chain

`dbb377311f0b` → `a1b2c3d4e5f6` → `b2c3d4e5f6a7` → `c3d4e5f6a7b8` → `d4e5f6a7b8c9` → `e5f6a7b8c9d0` → `f6a7b8c9d0e1` → `a7b8c9d0e1f2` → **`b8c9d0e1f2a3 (head)`**

Migration file: `backend-fastapi/migrations/versions/b8c9d0e1f2a3_add_dynamic_email_management.py` (**unexecuted**).

---

## 3. Verification Results

- **Model Registry Check**: `19` `email_*` tables registered cleanly in `Base.metadata`.
- **Duplicate Class Cleanup**: Fixed an accidental duplicate block of `EmailImportJobModel`..`EmailCampaignRecipientModel` in `email_model.py`.
- **pytest / Ruff / pip check / alembic heads**: See final verification summary.
