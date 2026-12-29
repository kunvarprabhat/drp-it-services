"""Idempotent seeding for default Gmail SMTP provider and 16 system email templates.

IMPORTANT:
- Never seeds or hardcodes any SMTP password or placeholder secret.
- Seeds the Gmail provider as INACTIVE and NON-DEFAULT until credentials are configured
  through the secured ERP UI and tested.
- Never overwrites existing providers, passwords, brand settings, or customized templates.
- Safe to run repeatedly.
"""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import drp.shared.database.model_registry  # noqa: F401
from drp.modules.emails.application.services.template_renderer import render_email
from drp.modules.emails.application.services.variable_registry import DEFAULT_CATEGORIES
from drp.modules.emails.domain.entities.email_entities import (
    EmailCategory,
    EmailProvider,
    EmailTemplate,
    ProviderType,
    TemplateStatus,
)
from drp.modules.emails.infrastructure.repositories.email_repository import (
    SqlAlchemyEmailRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import SqlAlchemyUnitOfWork

GMAIL_PROVIDER_NAME = "Gmail"
GMAIL_DEFAULT_EMAIL = "contactdrpits@gmail.com"


COMPANY_ADDRESS_FOOTER = (
    "© {{company_name}} • Noida / Delhi NCR, India • "
    "Support: {{support_email}} • {{support_phone}} • {{website_url}}"
)


def _simple_blocks(
    heading: str, body: str, cta: tuple[str, str] | None = None
) -> list[dict[str, Any]]:
    blocks: list[dict[str, Any]] = [
        {"type": "company_logo", "align": "center", "width": 160},
        {"type": "header", "content": "{{company_name}}"},
        {"type": "heading", "content": heading, "font_size": 22},
        {"type": "paragraph", "content": body, "font_size": 15},
    ]
    if cta is not None:
        label, url = cta
        blocks.append({"type": "button", "label": label, "url": url, "align": "center"})
    blocks.append({"type": "divider", "padding": 12})
    blocks.append({"type": "social_links"})
    blocks.append({"type": "footer", "content": COMPANY_ADDRESS_FOOTER})
    return blocks


DEFAULT_SYSTEM_TEMPLATES: tuple[dict[str, Any], ...] = (
    {
        "slug": "welcome",
        "name": "Welcome",
        "category": "welcome",
        "description": "Default welcome message for new users and clients.",
        "subject": "Welcome to {{company_name}}, {{recipient_name}}",
        "preheader": "We are glad to have you with us.",
        "blocks": _simple_blocks(
            "Welcome, {{recipient_name}}",
            "Thank you for joining {{company_name}}. Your access is ready.",
            ("Open Portal", "{{login_url}}"),
        ),
    },
    {
        "slug": "employee_onboarding",
        "name": "Employee Onboarding",
        "category": "employee_onboarding",
        "description": "Onboarding welcome sent to newly joined employees.",
        "subject": "Welcome to {{company_name}} — {{employee_name}} ({{employee_code}})",
        "preheader": "Your DRP IT Services employee onboarding details are ready.",
        "blocks": [
            {"type": "company_logo", "align": "center", "width": 160},
            {"type": "header", "content": "{{company_name}}"},
            {"type": "heading", "content": "Welcome aboard, {{employee_name}}!", "font_size": 22},
            {
                "type": "paragraph",
                "content": (
                    "We are thrilled to welcome you to {{company_name}}. "
                    "Your employee profile has been created in our ERP portal."
                ),
                "font_size": 15,
            },
            {
                "type": "rich_text",
                "content": (
                    "<p><strong>Employee Name:</strong> {{employee_name}}<br/>"
                    "<strong>Employee Code:</strong> {{employee_code}}<br/>"
                    "<strong>Registered Email (Login ID):</strong> {{recipient_email}}<br/>"
                    "<strong>Date:</strong> {{current_date}}</p>"
                ),
            },
            {
                "type": "paragraph",
                "content": (
                    "For your security, passwords are never sent by email. "
                    "Use the button below to access the ERP portal. If you need any help "
                    "getting started, contact our HR/IT team at {{support_email}} "
                    "or {{support_phone}}."
                ),
                "font_size": 14,
            },
            {
                "type": "button",
                "label": "Open DRP ERP Portal",
                "url": "{{login_url}}",
                "align": "center",
            },
            {"type": "divider", "padding": 12},
            {"type": "social_links"},
            {"type": "footer", "content": COMPANY_ADDRESS_FOOTER},
        ],
    },
    {
        "slug": "employee_onboarding_manager",
        "name": "Employee Onboarding (Manager Alert)",
        "category": "employee_onboarding",
        "description": "Notification sent to the reporting manager when a new team member joins.",
        "subject": "New Team Member Joined — {{employee_name}} ({{employee_code}})",
        "preheader": "A new employee has been assigned to your team.",
        "blocks": _simple_blocks(
            "New Team Member Joined",
            "{{employee_name}} ({{employee_code}}) has joined {{company_name}} on "
            "{{current_date}} and has been assigned under your reporting.",
            ("Open DRP ERP", "{{login_url}}"),
        ),
    },
    {
        "slug": "employee_onboarding_admin",
        "name": "Employee Onboarding (CEO / Admin Summary)",
        "category": "employee_onboarding",
        "description": "Summary alert sent to Company Admin / CEO on new employee onboarding.",
        "subject": "New Employee Onboarded — {{employee_name}} ({{employee_code}})",
        "preheader": "A new employee record has been created in DRP ERP.",
        "blocks": _simple_blocks(
            "New Employee Onboarded",
            "{{employee_name}} ({{employee_code}}) was successfully onboarded on "
            "{{current_date}}. Review their profile and branch access inside the ERP.",
            ("Review in ERP", "{{login_url}}"),
        ),
    },
    {
        "slug": "employee_account_setup",
        "name": "Employee Account Setup",
        "category": "account_setup",
        "description": "Initial account setup notification with single-use link.",
        "subject": "Set up your {{company_name}} ERP account",
        "preheader": "Complete your account setup securely.",
        "blocks": _simple_blocks(
            "Set up your account",
            "Hello {{employee_name}} ({{employee_code}}), "
            "use the link below to create your password.",
            ("Set Password", "{{reset_password_url}}"),
        ),
    },
    {
        "slug": "password_reset",
        "name": "Password Reset",
        "category": "password_reset",
        "description": "Single-use password reset link email.",
        "subject": "Reset your {{company_name}} password",
        "preheader": "Password reset instructions.",
        "blocks": _simple_blocks(
            "Password reset request",
            "Hello {{recipient_name}}, click the button below to reset your password.",
            ("Reset Password", "{{reset_password_url}}"),
        ),
    },
    {
        "slug": "password_changed",
        "name": "Password Changed",
        "category": "password_changed",
        "description": "Security confirmation sent after password change.",
        "subject": "Your {{company_name}} password was changed",
        "preheader": "Security alert for your account.",
        "blocks": _simple_blocks(
            "Password updated",
            "Hello {{recipient_name}}, your password was updated on {{current_date}}. "
            "If this was not you, contact {{support_email}} immediately.",
            ("Sign In", "{{login_url}}"),
        ),
    },
    {
        "slug": "leave_request_submitted",
        "name": "Leave Request Submitted",
        "category": "leave_management",
        "description": "Confirmation when an employee submits a leave request.",
        "subject": "Leave request submitted — {{employee_name}}",
        "preheader": "Your leave request has been received.",
        "blocks": _simple_blocks(
            "Leave request received",
            "Hello {{employee_name}} ({{employee_code}}), "
            "your leave request was submitted on {{current_date}}.",
        ),
    },
    {
        "slug": "leave_request_approved",
        "name": "Leave Request Approved",
        "category": "leave_management",
        "description": "Notification when a leave request is approved.",
        "subject": "Leave request approved — {{employee_name}}",
        "preheader": "Your leave request has been approved.",
        "blocks": _simple_blocks(
            "Leave approved",
            "Hello {{employee_name}} ({{employee_code}}), your leave request has been approved.",
        ),
    },
    {
        "slug": "leave_request_rejected",
        "name": "Leave Request Rejected",
        "category": "leave_management",
        "description": "Notification when a leave request is rejected.",
        "subject": "Leave request update — {{employee_name}}",
        "preheader": "Update regarding your leave request.",
        "blocks": _simple_blocks(
            "Leave request not approved",
            "Hello {{employee_name}} ({{employee_code}}), your leave request was not approved. "
            "Please contact {{support_email}} for details.",
        ),
    },
    {
        "slug": "attendance_notification",
        "name": "Attendance Notification",
        "category": "attendance",
        "description": "General attendance alert or summary notification.",
        "subject": "Attendance update — {{current_date}}",
        "preheader": "Attendance notification from HR.",
        "blocks": _simple_blocks(
            "Attendance update",
            "Hello {{employee_name}} ({{employee_code}}), "
            "there is an attendance update for {{current_date}}.",
        ),
    },
    {
        "slug": "invoice_created",
        "name": "Invoice Created",
        "category": "invoice",
        "description": "Notification when a new invoice is issued.",
        "subject": "New invoice from {{company_name}}",
        "preheader": "Your invoice is ready.",
        "blocks": _simple_blocks(
            "Invoice issued",
            "Hello {{recipient_name}}, a new invoice has been generated on {{current_date}}.",
            ("Visit Website", "{{website_url}}"),
        ),
    },
    {
        "slug": "payment_received",
        "name": "Payment Received",
        "category": "payment",
        "description": "Receipt confirmation when a payment is received.",
        "subject": "Payment received — {{company_name}}",
        "preheader": "Thank you for your payment.",
        "blocks": _simple_blocks(
            "Payment confirmed",
            "Hello {{recipient_name}}, we have received your payment "
            "on {{current_date}}. Thank you.",
        ),
    },
    {
        "slug": "payment_reminder",
        "name": "Payment Reminder",
        "category": "payment",
        "description": "Polite payment reminder notification.",
        "subject": "Payment reminder — {{company_name}}",
        "preheader": "Friendly reminder regarding your pending invoice.",
        "blocks": _simple_blocks(
            "Payment reminder",
            "Hello {{recipient_name}}, this is a reminder as of "
            "{{current_date}} to complete your pending payment.",
        ),
    },
    {
        "slug": "contact_inquiry_admin_notification",
        "name": "Contact Inquiry Admin Notification",
        "category": "contact_form",
        "description": "Internal notification for a new website contact inquiry.",
        "subject": "New contact inquiry received — {{current_date}}",
        "preheader": "A new inquiry was submitted on the website.",
        "blocks": _simple_blocks(
            "New website inquiry",
            "A new contact inquiry from {{recipient_name}} "
            "({{recipient_email}}) was submitted on {{current_date}}.",
        ),
    },
    {
        "slug": "contact_inquiry_acknowledgement",
        "name": "Contact Inquiry Acknowledgement",
        "category": "contact_form",
        "description": "Acknowledgement sent to visitors who submit the contact form.",
        "subject": "We received your message — {{company_name}}",
        "preheader": "Thank you for contacting us.",
        "blocks": _simple_blocks(
            "Thank you for reaching out",
            "Hello {{recipient_name}}, our team received your inquiry "
            "on {{current_date}} and will reply shortly.",
            ("Visit Website", "{{website_url}}"),
        ),
    },
    {
        "slug": "newsletter_welcome",
        "name": "Newsletter Welcome",
        "category": "newsletter",
        "description": "Welcome email for newsletter subscribers.",
        "subject": "Welcome to the {{company_name}} newsletter",
        "preheader": "Thanks for subscribing.",
        "blocks": _simple_blocks(
            "You are subscribed",
            "Hello {{recipient_name}}, thank you for subscribing to updates from {{company_name}}.",
            ("Unsubscribe", "{{unsubscribe_url}}"),
        ),
    },
    {
        "slug": "marketing_campaign_default",
        "name": "Marketing Campaign Default",
        "category": "marketing",
        "description": "Default reusable template for marketing campaigns.",
        "subject": "Latest updates from {{company_name}}",
        "preheader": "News and updates for you.",
        "blocks": _simple_blocks(
            "Updates from {{company_name}}",
            "Hello {{recipient_name}}, here are the latest updates from our team.",
            ("Learn More", "{{website_url}}"),
        ),
    },
    # Extended Auth / Security / Organization / Employee / System templates
    {
        "slug": "account_created",
        "name": "Account Created",
        "category": "account_setup",
        "description": "Confirmation when a new ERP user account is created.",
        "subject": "Your {{company_name}} ERP account is ready",
        "preheader": "Account created successfully.",
        "blocks": _simple_blocks(
            "Account created",
            "Hello {{recipient_name}}, your ERP account ({{recipient_email}}) was created "
            "on {{current_date}}.",
            ("Sign In", "{{login_url}}"),
        ),
    },
    {
        "slug": "suspicious_login_alert",
        "name": "Suspicious Login Alert",
        "category": "general",
        "description": "Security notice for unusual login activity.",
        "subject": "Security alert: login activity on {{company_name}}",
        "preheader": "Review recent account sign-in activity.",
        "blocks": _simple_blocks(
            "Unusual login detected",
            "Hello {{recipient_name}}, a sign-in was recorded on {{current_date}}. "
            "If this was not you, contact {{support_email}}.",
        ),
    },
    {
        "slug": "user_role_updated",
        "name": "User Role Updated",
        "category": "general",
        "description": "Notification when user permissions or roles are updated.",
        "subject": "Your {{company_name}} ERP role was updated",
        "preheader": "Account access permissions updated.",
        "blocks": _simple_blocks(
            "Access updated",
            "Hello {{recipient_name}}, your ERP access role was updated on {{current_date}}.",
        ),
    },
    {
        "slug": "employee_details_updated",
        "name": "Employee Details Updated",
        "category": "employee_onboarding",
        "description": "Confirmation when employee profile fields are updated.",
        "subject": "Employee profile updated — {{employee_code}}",
        "preheader": "Your employee record was updated.",
        "blocks": _simple_blocks(
            "Profile updated",
            "Hello {{employee_name}} ({{employee_code}}), your record was updated "
            "on {{current_date}}.",
        ),
    },
    {
        "slug": "employee_document_pending",
        "name": "Employee Document Pending",
        "category": "employee_onboarding",
        "description": "Reminder to upload pending employee documents.",
        "subject": "Pending documents reminder — {{employee_code}}",
        "preheader": "Please complete your document submission.",
        "blocks": _simple_blocks(
            "Document submission pending",
            "Hello {{employee_name}} ({{employee_code}}), please contact HR "
            "at {{support_email}} to submit pending documents.",
        ),
    },
    {
        "slug": "employee_probation_reminder",
        "name": "Employee Probation Reminder",
        "category": "employee_onboarding",
        "description": "Reminder regarding upcoming probation review date.",
        "subject": "Probation review reminder — {{employee_code}}",
        "preheader": "Upcoming probation milestone.",
        "blocks": _simple_blocks(
            "Probation review",
            "Hello {{employee_name}} ({{employee_code}}), your probation review "
            "is scheduled. Reminder date: {{current_date}}.",
        ),
    },
    {
        "slug": "employee_confirmed",
        "name": "Employee Confirmed",
        "category": "employee_onboarding",
        "description": "Confirmation of permanent employment status.",
        "subject": "Employment confirmed — {{employee_name}}",
        "preheader": "Congratulations on your confirmation.",
        "blocks": _simple_blocks(
            "Employment confirmed",
            "Congratulations {{employee_name}} ({{employee_code}}), your employment "
            "has been confirmed as of {{current_date}}.",
        ),
    },
    {
        "slug": "employee_deactivated",
        "name": "Employee Deactivated",
        "category": "employee_onboarding",
        "description": "Notice when an employee record is marked inactive.",
        "subject": "Account status update — {{employee_code}}",
        "preheader": "Employee status changed to inactive.",
        "blocks": _simple_blocks(
            "Status update",
            "Hello {{employee_name}} ({{employee_code}}), your record was marked "
            "inactive on {{current_date}}.",
        ),
    },
    {
        "slug": "employee_reactivated",
        "name": "Employee Reactivated",
        "category": "employee_onboarding",
        "description": "Notice when an employee record is reactivated.",
        "subject": "Welcome back — {{employee_name}}",
        "preheader": "Your employee record is active again.",
        "blocks": _simple_blocks(
            "Welcome back",
            "Hello {{employee_name}} ({{employee_code}}), your record was reactivated "
            "on {{current_date}}.",
            ("Open ERP", "{{login_url}}"),
        ),
    },
    {
        "slug": "employee_terminated",
        "name": "Employee Exit / Terminated",
        "category": "employee_onboarding",
        "description": "Official exit notification for a terminated employee.",
        "subject": "Exit record update — {{employee_code}}",
        "preheader": "Employment exit recorded.",
        "blocks": _simple_blocks(
            "Exit recorded",
            "Hello {{employee_name}} ({{employee_code}}), your exit was recorded "
            "on {{current_date}}. Contact {{support_email}} for any queries.",
        ),
    },
    {
        "slug": "branch_access_assigned",
        "name": "Branch Access Assigned",
        "category": "general",
        "description": "Notice when a user is assigned branch access.",
        "subject": "Branch access updated — {{company_name}}",
        "preheader": "Your ERP branch access has changed.",
        "blocks": _simple_blocks(
            "Branch access updated",
            "Hello {{recipient_name}}, your branch access permissions were updated "
            "on {{current_date}}.",
        ),
    },
    {
        "slug": "leave_request_cancelled",
        "name": "Leave Request Cancelled",
        "category": "leave_management",
        "description": "Confirmation when a leave request is cancelled.",
        "subject": "Leave request cancelled — {{employee_name}}",
        "preheader": "Your leave request has been cancelled.",
        "blocks": _simple_blocks(
            "Leave cancelled",
            "Hello {{employee_name}} ({{employee_code}}), your leave request "
            "was cancelled on {{current_date}}.",
        ),
    },
    {
        "slug": "system_security_alert",
        "name": "System Security Alert",
        "category": "transactional",
        "description": "Critical security notification for ERP administrators.",
        "subject": "[SECURITY] Alert from {{company_name}} — {{current_date}}",
        "preheader": "Immediate administrator review recommended.",
        "blocks": _simple_blocks(
            "System security alert",
            "A security event was logged on {{current_date}}. Please review ERP Audit Logs.",
        ),
    },
    {
        "slug": "system_maintenance_notice",
        "name": "System Maintenance Notice",
        "category": "transactional",
        "description": "Scheduled maintenance announcement for ERP users.",
        "subject": "Scheduled maintenance — {{company_name}}",
        "preheader": "Upcoming system maintenance window.",
        "blocks": _simple_blocks(
            "Scheduled maintenance",
            "Hello {{recipient_name}}, planned maintenance is scheduled. "
            "Contact {{support_email}} if you have urgent questions.",
        ),
    },
)


async def seed_email_defaults(repo: Any, uow: Any) -> dict[str, int]:
    """Idempotently seed categories, inactive Gmail provider (no password), and 16 templates."""
    providers_created = 0
    categories_created = 0
    templates_created = 0
    templates_preserved = 0
    now = datetime.now(UTC)

    async with uow:
        existing_cats = {c.slug for c in await repo.list_categories()}
        for name, slug, desc in DEFAULT_CATEGORIES:
            if slug not in existing_cats:
                await repo.save_category(
                    EmailCategory(
                        id=uuid4(),
                        name=name,
                        slug=slug,
                        description=desc,
                        is_system=True,
                        created_at=now,
                    )
                )
                categories_created += 1

        existing_providers = await repo.list_providers()
        if not any(p.name.lower() == GMAIL_PROVIDER_NAME.lower() for p in existing_providers):
            await repo.save_provider(
                EmailProvider(
                    id=uuid4(),
                    name=GMAIL_PROVIDER_NAME,
                    provider_type=ProviderType.GMAIL_SMTP,
                    smtp_host="smtp.gmail.com",
                    smtp_port=587,
                    encryption_mode="STARTTLS",
                    username=GMAIL_DEFAULT_EMAIL,
                    password_encrypted=None,  # NEVER seed a password or placeholder
                    from_email=GMAIL_DEFAULT_EMAIL,
                    from_name="DRP IT Services",
                    reply_to=None,
                    timeout_seconds=15,
                    daily_limit=500,
                    hourly_limit=100,
                    is_active=False,  # Inactive until App Password is entered via UI
                    is_default=False,
                    created_at=now,
                    updated_at=now,
                )
            )
            providers_created = 1

        brand = await repo.get_brand_settings()
        for spec in DEFAULT_SYSTEM_TEMPLATES:
            if await repo.get_template_by_slug(spec["slug"]) is not None:
                templates_preserved += 1
                continue
            _subj, rendered_html, plain_text = render_email(
                category=spec["category"],
                subject=spec["subject"],
                preheader=spec["preheader"],
                blocks=spec["blocks"],
                brand=brand,
                validate_vars=True,
            )
            await repo.save_template(
                EmailTemplate(
                    id=uuid4(),
                    name=spec["name"],
                    slug=spec["slug"],
                    category=spec["category"],
                    subject=spec["subject"],
                    preheader=spec["preheader"],
                    description=spec["description"],
                    builder_content_json=spec["blocks"],
                    rendered_html=rendered_html,
                    plain_text=plain_text,
                    status=TemplateStatus.DRAFT,
                    is_system_template=True,
                    current_version=0,
                    brand_overrides=None,
                    published_subject=None,
                    published_html=None,
                    published_plain_text=None,
                    published_builder_json=None,
                    published_at=None,
                    created_at=now,
                    updated_at=now,
                    created_by=None,
                    updated_by=None,
                )
            )
            templates_created += 1

        await uow.commit()

    return {
        "providers_created": providers_created,
        "categories_created": categories_created,
        "templates_created": templates_created,
        "templates_preserved": templates_preserved,
    }


async def run_email_seed() -> dict[str, int]:
    session_factory = get_session_factory()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL must be configured to seed Email defaults.")
    uow = SqlAlchemyUnitOfWork(session_factory())
    return await seed_email_defaults(SqlAlchemyEmailRepository(uow.session), uow)


if __name__ == "__main__":
    print("Email seed complete:", asyncio.run(run_email_seed()))
