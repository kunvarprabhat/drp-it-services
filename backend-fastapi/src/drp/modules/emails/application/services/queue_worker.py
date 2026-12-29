"""Reliable background email delivery queue processor.

- Revalidates suppression immediately before sending.
- Enforces bounded retries (MAX_DELIVERY_ATTEMPTS = 3).
- Records accurate statuses (SENT / FAILED / SUPPRESSED) with sanitized error details.
- Never silently uses MockEmailSender in production.
"""

from __future__ import annotations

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
            html_body = (
                (tpl.published_html or tpl.rendered_html)
                if tpl is not None
                else f"<p>{item.subject_snapshot}</p>"
            )
            text_body = (
                (tpl.published_plain_text or tpl.plain_text)
                if tpl is not None
                else item.subject_snapshot
            )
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
