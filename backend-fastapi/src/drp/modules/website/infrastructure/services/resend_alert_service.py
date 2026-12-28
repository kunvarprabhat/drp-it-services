import html

import httpx

from drp.core.config import settings
from drp.core.logging import get_logger
from drp.modules.website.domain.entities.inquiry import ContactInquiry

logger = get_logger("drp.website.alerts")


def _esc(value: str | None, fallback: str = "N/A") -> str:
    return html.escape(value if value is not None else fallback, quote=True)


class ResendLeadAlertService:
    """Async Resend email & webhook notification service for incoming leads."""

    @staticmethod
    def build_html_body(inquiry: ContactInquiry) -> str:
        safe_message = _esc(inquiry.message, "").replace("\n", "<br/>")
        return (
            "<h2>New Inquiry on drpits.com</h2>"
            f"<p><strong>Ref:</strong> {_esc(inquiry.id)}</p>"
            f"<p><strong>Name:</strong> {_esc(inquiry.name)}</p>"
            f"<p><strong>Email:</strong> {_esc(inquiry.email)}</p>"
            f"<p><strong>Phone:</strong> {_esc(inquiry.phone)}</p>"
            f"<p><strong>Company:</strong> {_esc(inquiry.company)}</p>"
            f"<p><strong>Service:</strong> {_esc(inquiry.service)}</p>"
            f"<p><strong>Budget:</strong> {_esc(inquiry.budget, 'Not specified')}</p>"
            f"<p><strong>Message:</strong><br/>{safe_message}</p>"
        )

    async def notify_new_inquiry(self, inquiry: ContactInquiry) -> None:
        if not settings.resend_api_key and not settings.lead_webhook_url:
            return

        async with httpx.AsyncClient(timeout=8.0) as client:
            if settings.resend_api_key:
                try:
                    await client.post(
                        "https://api.resend.com/emails",
                        headers={
                            "Authorization": f"Bearer {settings.resend_api_key}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "from": settings.alert_email_from,
                            "to": [settings.alert_email_to],
                            "subject": (
                                f"New DRP IT Services Lead: {inquiry.name} ({inquiry.service})"
                            ),
                            "html": self.build_html_body(inquiry),
                        },
                    )
                except httpx.HTTPError as exc:
                    logger.warning("Resend email alert failed: %s", exc)

            if settings.lead_webhook_url:
                try:
                    await client.post(
                        settings.lead_webhook_url,
                        json={
                            "text": (
                                f"New DRP IT Services Lead ({inquiry.id})\n"
                                f"Name: {inquiry.name}\n"
                                f"Email: {inquiry.email}\n"
                                f"Phone: {inquiry.phone or 'N/A'}\n"
                                f"Service: {inquiry.service}\n"
                                f"Message: {inquiry.message}"
                            )
                        },
                    )
                except httpx.HTTPError as exc:
                    logger.warning("Lead webhook alert failed: %s", exc)
