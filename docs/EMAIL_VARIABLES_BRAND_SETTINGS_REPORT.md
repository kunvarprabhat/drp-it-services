# Email Variables & Brand Settings — Report (Step 6)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Variable Registry (`variable_registry.py`)

Includes all required variables with name, description, example, and category restrictions:
- Global (`*`): `company_name`, `company_logo`, `recipient_name`, `recipient_email`, `current_date`, `support_email`, `support_phone`, **`website_url`** (added in Step 6).
- Category-scoped: `employee_name`, `employee_code`, `login_url`, `reset_password_url`, `unsubscribe_url`.
- Unknown or disallowed variables raise `DomainError` (`422`) before saving/publishing/rendering.
- No arbitrary code evaluation; no sensitive DB fields exposed.

---

## 2. Brand Settings

- Backed by `email_brand_settings` table (`GET/PUT /api/v1/email/brand-settings`).
- Expanded UI panel in `EmailTemplatesPage.tsx` exposes: `company_name`, `logo_url`, `primary_color`, `secondary_color`, `background_color`, `default_font`, `website_url`, `support_email`, `support_phone`, `footer_text`.
- Templates inherit Brand Settings by default and support per-template `brand_overrides`.
- Added searchable variable filter input inside the template builder's Variable Panel.

---

## 3. Tests Added

- `backend-fastapi/tests/unit/test_email_variables_and_brand.py`:
  - `test_variable_registry_includes_website_url_and_blocks_unknown`
  - `test_brand_settings_inheritance_and_per_template_override`
