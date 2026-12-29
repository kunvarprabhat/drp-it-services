# ERP-Wide Email Template Catalog & Event Registry

**Date**: 2026-12-29  
**Total Seeded Default Templates**: **30** (idempotent, `is_system_template = True`, never overwrites customizations).  
**Seed File**: `backend-fastapi/src/drp/modules/emails/infrastructure/seed/email_seed.py`  
**Event Registry**: `backend-fastapi/src/drp/modules/emails/application/services/event_template_map.py`

---

## 1. Existing Modules Discovered vs Not Yet Built

- **Existing in repo**: `access_control`, `audit`, `auth`, `emails`, `employees`, `geography`, `organization`, `website`.
- **Not yet built (no invented workflows)**: `payroll`, `recruitment`, `customers`, `vendors`, `leads/crm`, `sales`, `quotations`, `orders`, `purchase`, `inventory`, `products`, `subscriptions`, `support`, `projects`, `reports`.

---

## 2. All 30 Seeded Default Templates by Category

| Category | Count | Slugs |
| --- | --- | --- |
| `welcome` | 1 | `welcome` |
| `employee_onboarding` | 8 | `employee_onboarding`, `employee_details_updated`, `employee_document_pending`, `employee_probation_reminder`, `employee_confirmed`, `employee_deactivated`, `employee_reactivated`, `employee_terminated` |
| `account_setup` | 2 | `employee_account_setup`, `account_created` |
| `password_reset` | 1 | `password_reset` |
| `password_changed` | 1 | `password_changed` |
| `leave_management` | 4 | `leave_request_submitted`, `leave_request_approved`, `leave_request_rejected`, `leave_request_cancelled` |
| `attendance` | 1 | `attendance_notification` |
| `invoice` | 1 | `invoice_created` |
| `payment` | 2 | `payment_received`, `payment_reminder` |
| `contact_form` | 2 | `contact_inquiry_admin_notification`, `contact_inquiry_acknowledgement` |
| `newsletter` | 1 | `newsletter_welcome` |
| `marketing` | 1 | `marketing_campaign_default` |
| `general` | 3 | `suspicious_login_alert`, `user_role_updated`, `branch_access_assigned` |
| `transactional` | 2 | `system_security_alert`, `system_maintenance_notice` |

**Total**: **30 templates** (all rendered through `render_email(..., validate_vars=True)` with zero secrets, zero tracking pixels, zero invented addresses/phones).

---

## 3. Event-to-Template Registry (`EVENT_TEMPLATE_MAP`)

Centralized in `event_template_map.py`. Does **not** auto-send on seed; requires explicit trigger + consent, suppression, RBAC, and delivery policies.

Key mappings: `auth.user_registered -> welcome`, `auth.account_created -> account_created`, `auth.password_reset_requested -> password_reset`, `auth.password_changed -> password_changed`, `auth.suspicious_login -> suspicious_login_alert`, `employee.created -> employee_onboarding`, `employee.account_setup -> employee_account_setup`, `employee.updated -> employee_details_updated`, `employee.confirmed -> employee_confirmed`, `employee.deactivated -> employee_deactivated`, `employee.reactivated -> employee_reactivated`, `employee.terminated -> employee_terminated`, `website.contact_inquiry_submitted -> contact_inquiry_admin_notification`, `website.newsletter_subscribed -> newsletter_welcome`, `email.marketing_campaign -> marketing_campaign_default`, `leave.*`, `attendance.*`, `invoice.*`, `payment.*`, `system.*`.
