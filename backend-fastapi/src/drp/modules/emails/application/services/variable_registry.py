"""Central allowlisted variable registry for Dynamic Email Templates."""

from __future__ import annotations

import re
from dataclasses import dataclass

from drp.core.exceptions import DomainError

_VAR_TOKEN_RE = re.compile(r"\{\{\s*([a-zA-Z0-9_.\-]+)\s*\}\}")


@dataclass(frozen=True, slots=True)
class TemplateVariableDef:
    name: str
    description: str
    example: str
    categories: tuple[str, ...] = ("*",)


VARIABLE_REGISTRY: tuple[TemplateVariableDef, ...] = (
    TemplateVariableDef("company_name", "Company display name", "DRP IT Services", ("*",)),
    TemplateVariableDef(
        "company_logo",
        "Company logo URL from Brand Settings",
        "https://www.drpits.com/logo.png",
        ("*",),
    ),
    TemplateVariableDef("recipient_name", "Recipient full name", "Aarav Sharma", ("*",)),
    TemplateVariableDef(
        "recipient_email", "Recipient email address", "aarav@example.com", ("*",)
    ),
    TemplateVariableDef("current_date", "Formatted current date", "29 Dec 2026", ("*",)),
    TemplateVariableDef(
        "support_email", "Support email address", "contactdrpits@gmail.com", ("*",)
    ),
    TemplateVariableDef("support_phone", "Support phone number", "+91-XXXXXXXXXX", ("*",)),
    TemplateVariableDef(
        "website_url",
        "Company website URL from Brand Settings",
        "https://www.drpits.com",
        ("*",),
    ),
    TemplateVariableDef(
        "employee_name",
        "Employee full name",
        "Aarav Sharma",
        ("employee_onboarding", "welcome", "account_setup", "leave_management", "attendance"),
    ),
    TemplateVariableDef(
        "employee_code",
        "Unique employee code",
        "DRP-EMP-0001",
        ("employee_onboarding", "welcome", "account_setup", "leave_management", "attendance"),
    ),
    TemplateVariableDef(
        "login_url",
        "ERP sign-in URL",
        "https://www.drpits.com/erp/login",
        ("welcome", "employee_onboarding", "account_setup", "password_changed"),
    ),
    TemplateVariableDef(
        "reset_password_url",
        "Single-use password reset URL",
        "https://www.drpits.com/erp/reset-password?token=EXAMPLE",
        ("password_reset", "account_setup"),
    ),
    TemplateVariableDef(
        "unsubscribe_url",
        "One-click marketing unsubscribe URL",
        "https://www.drpits.com/unsubscribe?token=EXAMPLE",
        ("newsletter", "general", "custom", "contact_form"),
    ),
)

DEFAULT_CATEGORIES: tuple[tuple[str, str, str], ...] = (
    ("General", "general", "General company announcements and notices"),
    ("Welcome", "welcome", "Welcome emails for new users and clients"),
    ("Employee Onboarding", "employee_onboarding", "Onboarding instructions for employees"),
    ("Account Setup", "account_setup", "Account activation and setup links"),
    ("Password Reset", "password_reset", "Password reset requests"),
    ("Password Changed", "password_changed", "Security confirmation after password change"),
    ("Leave Management", "leave_management", "Leave request and approval updates"),
    ("Attendance", "attendance", "Attendance alerts and summaries"),
    ("Invoice", "invoice", "Invoice notifications"),
    ("Payment", "payment", "Payment confirmations and receipts"),
    ("Contact Form", "contact_form", "Website contact inquiry acknowledgements"),
    ("Newsletter", "newsletter", "Marketing newsletters and updates"),
    ("Marketing", "marketing", "Promotional and campaign emails"),
    ("Transactional", "transactional", "System-generated transactional notifications"),
    ("Custom", "custom", "Custom administrator-defined templates"),
)

_ALLOWED_BY_NAME: dict[str, TemplateVariableDef] = {v.name: v for v in VARIABLE_REGISTRY}


def get_allowed_variables(category: str) -> list[TemplateVariableDef]:
    norm = category.strip().lower()
    return [
        v for v in VARIABLE_REGISTRY if "*" in v.categories or norm in v.categories
    ]


def get_sample_context(category: str) -> dict[str, str]:
    return {v.name: v.example for v in get_allowed_variables(category)}


def extract_variables(text: str) -> set[str]:
    return {match.group(1) for match in _VAR_TOKEN_RE.finditer(text)}


def validate_variables(category: str, *texts: str) -> list[str]:
    """Validate that all ``{{variable}}`` placeholders are allowed for ``category``.

    Never evaluates expressions or arbitrary code. Rejects unknown or disallowed variables.
    """
    allowed = {v.name for v in get_allowed_variables(category)}
    found: set[str] = set()
    for text in texts:
        if text:
            found.update(extract_variables(text))

    unknown = sorted(v for v in found if v not in allowed)
    if unknown:
        raise DomainError(
            f"Unknown or disallowed template variable(s) for category '{category}': "
            f"{', '.join(unknown)}."
        )
    return sorted(found)
