"""Reliable background email delivery queue processor.

- Revalidates suppression immediately before sending.
- Enforces bounded retries (MAX_DELIVERY_ATTEMPTS = 3).
- Records accurate statuses (SENT / FAILED / SUPPRESSED) with sanitized error details.
- Never silently uses MockEmailSender in production.
"""

from __future__ import annotations

import html
import re
from dataclasses import replace
from datetime import UTC, datetime
from typing import Any

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.emails.application.services.email_sender import (
    EmailSenderBackend,
    MockEmailSender,
)
from drp.modules.emails.domain.entities.email_entities import (
    DeliveryStatus,
    SuppressionType,
)

MAX_DELIVERY_ATTEMPTS = 3

DEFAULT_EMAIL_LOGO_URL = "https://www.drpits.com/drp-email-logo.png"
WATERMARK_IMAGE_URL = "https://www.drpits.com/drp-logo-mark.png"
_LOGO_HEADER_HTML = (
    '<div style="text-align:center;padding:18px 24px 12px 24px;'
    'background-color:#ffffff;border-bottom:1px solid #e5e7eb;">'
    f'<img src="{DEFAULT_EMAIL_LOGO_URL}" alt="DRP IT Services" width="200" '
    'style="display:inline-block;max-width:200px;width:200px;height:auto;border:0;"/>'
    "</div>"
)
_WATERMARK_FOOTER_HTML = (
    '<div style="text-align:center;padding:12px 0 6px 0;">'
    f'<img src="{WATERMARK_IMAGE_URL}" alt="DRP IT Services" width="28" '
    'style="display:inline-block;width:28px;height:auto;opacity:0.4;border:0;"/>'
    "</div>"
)


def ensure_email_watermark(html_body: str) -> str:
    """Ensure every outgoing portal email carries the DRP header logo and watermark."""
    out = html_body
    if DEFAULT_EMAIL_LOGO_URL not in out:
        body_open = re.search(r"<body[^>]*>", out, re.IGNORECASE)
        if body_open:
            pos = body_open.end()
            out = f"{out[:pos]}{_LOGO_HEADER_HTML}{out[pos:]}"
        else:
            out = f"{_LOGO_HEADER_HTML}{out}"
    if WATERMARK_IMAGE_URL not in out:
        if "</body>" in out:
            out = out.replace("</body>", f"{_WATERMARK_FOOTER_HTML}</body>", 1)
        else:
            out = f"{out}{_WATERMARK_FOOTER_HTML}"
    return out

_VAR_PATTERN = re.compile(r"\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}")
_SUBJECT_EMP_RE = re.compile(
    r"(?:,\s*|:\s*)([^(]+?)\s*\(([A-Z0-9_-]{3,32})\)\s*$"
)


def build_delivery_context(item: Any) -> dict[str, str]:
    """Build safe template substitution context for a queued EmailDelivery."""
    subject = str(getattr(item, "subject_snapshot", "") or "")
    email = str(getattr(item, "recipient_email", "") or "").strip()
    emp_name = ""
    emp_code = ""
    match = _SUBJECT_EMP_RE.search(subject)
    if match:
        emp_name = match.group(1).strip()
        emp_code = match.group(2).strip()
    fallback_name = email.split("@", 1)[0].replace(".", " ").replace("_", " ").title()
    recipient_name = emp_name or fallback_name or "Team Member"
    base_site = "https://www.drpits.com" if settings.is_production else "http://localhost:3000"
    return {
        "company_name": "DRP IT Services",
        "recipient_name": recipient_name,
        "recipient_email": email,
        "employee_name": emp_name or recipient_name,
        "employee_code": emp_code or "—",
        "login_url": f"{base_site}/erp/login",
        "website_url": base_site,
        "support_email": "contactdrpits@gmail.com",
        "support_phone": "+91 88699 25907",
        "current_date": datetime.now(UTC).strftime("%d %b %Y"),
    }


def render_delivery_bodies(
    html_body: str, text_body: str, context: dict[str, str]
) -> tuple[str, str]:
    """Safely substitute ``{{var}}`` placeholders (HTML-escaped for HTML body)."""

    def _replace_html(m: re.Match[str]) -> str:
        key = m.group(1)
        if key in context:
            return html.escape(context[key], quote=True)
        return m.group(0)

    def _replace_text(m: re.Match[str]) -> str:
        key = m.group(1)
        return context.get(key, m.group(0))

    return (
        _VAR_PATTERN.sub(_replace_html, html_body),
        _VAR_PATTERN.sub(_replace_text, text_body),
    )


def assert_production_sender_allowed(sender: EmailSenderBackend) -> None:
    if settings.is_production and isinstance(sender, MockEmailSender):
        raise AppError(
            "MockEmailSender is not permitted in production. Configure an active SMTP provider.",
            details={"code": "EMAIL_PROVIDER_NOT_CONFIGURED"},
        )


async def process_pending_deliveries(
    *,
    repo: Any,
    uow: Any,
    sender: EmailSenderBackend,
    batch_size: int = 50,
) -> dict[str, int]:
    """Process PENDING/QUEUED deliveries with suppression revalidation & bounded retries."""
    assert_production_sender_allowed(sender)
    all_rows = await repo.list_deliveries(limit=max(batch_size, 100))
    pending = [
        d
        for d in all_rows
        if d.status in {DeliveryStatus.PENDING, DeliveryStatus.QUEUED}
        and d.attempt_count < MAX_DELIVERY_ATTEMPTS
    ][:batch_size]

    sent = 0
    failed = 0
    suppressed = 0
    for item in pending:
        now = datetime.now(UTC)
        sup = await repo.get_suppression_by_email(item.recipient_email)
        if sup is not None and sup.suppression_type != SuppressionType.UNSUBSCRIBE:
            updated = replace(
                item,
                status=DeliveryStatus.SUPPRESSED,
                error_details="Suppressed immediately before sending.",
                updated_at=now,
            )
            suppressed += 1
        else:
            tpl = (
                await repo.get_template(item.template_id)
                if item.template_id is not None
                else None
            )
            raw_html = (
                (tpl.published_html or tpl.rendered_html)
                if tpl is not None
                else f"<p>{html.escape(item.subject_snapshot)}</p>"
            )
            raw_text = (
                (tpl.published_plain_text or tpl.plain_text)
                if tpl is not None
                else item.subject_snapshot
            )
            ctx = build_delivery_context(item)
            html_body, text_body = render_delivery_bodies(raw_html, raw_text, ctx)
            html_body = ensure_email_watermark(html_body)
            res = await sender.send(
                to_email=item.recipient_email,
                subject=item.subject_snapshot,
                html_body=html_body,
                text_body=text_body,
            )
            if res.success:
                updated = replace(
                    item,
                    status=DeliveryStatus.SENT,
                    provider_message_id=res.message_id,
                    attempt_count=item.attempt_count + 1,
                    error_details=None,
                    updated_at=now,
                )
                sent += 1
            else:
                updated = replace(
                    item,
                    status=DeliveryStatus.FAILED,
                    attempt_count=item.attempt_count + 1,
                    error_details=res.error or "Send failed.",
                    updated_at=now,
                )
                failed += 1
        async with uow:
            await repo.save_delivery(updated)
            await uow.commit()

    return {
        "processed": len(pending),
        "sent": sent,
        "failed": failed,
        "suppressed": suppressed,
    }
