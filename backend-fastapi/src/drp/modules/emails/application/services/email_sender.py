"""Pluggable email sender abstraction (never sends real emails in automated tests)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True, slots=True)
class EmailSendResult:
    success: bool
    provider: str
    message_id: str | None = None
    error: str | None = None


class EmailSenderBackend(Protocol):
    async def send(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult: ...


class MockEmailSender:
    """Safe in-memory sender used by tests and local development."""

    def __init__(self) -> None:
        self.sent: list[dict[str, str]] = []

    async def send(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        msg_id = f"mock-{len(self.sent) + 1}"
        self.sent.append(
            {
                "id": msg_id,
                "to_email": to_email,
                "subject": subject,
                "html_body": html_body,
                "text_body": text_body,
            }
        )
        return EmailSendResult(success=True, provider="mock", message_id=msg_id)
