"""Centralized event-to-template mapping registry.

NOTE: Mappings do NOT automatically send emails on seed. Actual sending requires
an explicit business trigger plus consent, suppression, RBAC, and delivery policies.
"""

from __future__ import annotations

EVENT_TEMPLATE_MAP: dict[str, str] = {
    # Auth & Account Security (existing module)
    "auth.user_registered": "welcome",
    "auth.account_created": "account_created",
    "auth.password_reset_requested": "password_reset",
    "auth.password_changed": "password_changed",
    "auth.suspicious_login": "suspicious_login_alert",
    "auth.role_changed": "user_role_updated",
    # Employee Management (existing module)
    "employee.created": "employee_onboarding",
    "employee.account_setup": "employee_account_setup",
    "employee.updated": "employee_details_updated",
    "employee.document_pending": "employee_document_pending",
    "employee.probation_reminder": "employee_probation_reminder",
    "employee.confirmed": "employee_confirmed",
    "employee.deactivated": "employee_deactivated",
    "employee.reactivated": "employee_reactivated",
    "employee.terminated": "employee_terminated",
    # Organization (existing module)
    "organization.branch_assigned": "branch_access_assigned",
    # Website (existing module)
    "website.contact_inquiry_submitted": "contact_inquiry_admin_notification",
    "website.contact_inquiry_ack": "contact_inquiry_acknowledgement",
    "website.newsletter_subscribed": "newsletter_welcome",
    # Marketing / Campaigns (existing email module)
    "email.marketing_campaign": "marketing_campaign_default",
    # HR / Finance future-ready seeded templates (no sending workflow wired yet)
    "leave.submitted": "leave_request_submitted",
    "leave.approved": "leave_request_approved",
    "leave.rejected": "leave_request_rejected",
    "leave.cancelled": "leave_request_cancelled",
    "attendance.notification": "attendance_notification",
    "invoice.created": "invoice_created",
    "payment.received": "payment_received",
    "payment.reminder": "payment_reminder",
    # System alerts (existing audit/ops scope)
    "system.security_alert": "system_security_alert",
    "system.maintenance_notice": "system_maintenance_notice",
}


def resolve_template_slug(event_name: str) -> str | None:
    return EVENT_TEMPLATE_MAP.get(event_name.strip().lower())
