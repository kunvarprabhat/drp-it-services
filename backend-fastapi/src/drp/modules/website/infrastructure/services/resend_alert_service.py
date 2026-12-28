import httpx

from drp.core.config import settings
from drp.core.logging import get_logger
from drp.modules.website.domain.entities.inquiry import ContactInquiry

logger = get_logger("drp.website.alerts")


class ResendLeadAlertService:
    """Async Resend email & webhook notification service for incoming leads."""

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
                            "html": (
                                "<h2>New Inquiry on drpits.com</h2>"
                                f"<p><strong>Ref:</strong> {inquiry.id}</p>"
                                f"<p><strong>Name:</strong> {inquiry.name}</p>"
                                f"<p><strong>Email:</strong> {inquiry.email}</p>"
                                f"<p><strong>Phone:</strong> {inquiry.phone or 'N/A'}</p>"
                                f"<p><strong>Company:</strong> {inquiry.company or 'N/A'}</p>"
                                f"<p><strong>Service:</strong> {inquiry.service}</p>"
                                f"<p><strong>Budget:</strong> "
                                f"{inquiry.budget or 'Not specified'}</p>"
                                f"<p><strong>Message:</strong><br/>{inquiry.message}</p>"
                            ),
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
