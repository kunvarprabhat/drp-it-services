"""Extensible SMTP provider adapters (Gmail SMTP & Generic SMTP).

- Credentials are decrypted ONLY at connection time using ``decrypt_sensitive_value``.
- Never logs SMTP passwords or secrets.
- Uses ``asyncio.to_thread`` so synchronous smtplib calls never block FastAPI's event loop.
"""

from __future__ import annotations

import asyncio
import smtplib
from email.message import EmailMessage
from typing import Protocol

from drp.core.sensitive_data import decrypt_sensitive_value
from drp.modules.emails.application.services.email_sender import EmailSendResult
from drp.modules.emails.domain.entities.email_entities import EmailProvider, ProviderType


class ProviderConnectionResult:
    def __init__(self, *, ok: bool, message: str) -> None:
        self.ok = ok
        self.message = message


class ProviderAdapter(Protocol):
    async def test_connection(self) -> ProviderConnectionResult: ...

    async def send(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult: ...


class BaseSmtpAdapter:
    """Async wrapper around smtplib supporting STARTTLS, SSL, and NONE."""

    def __init__(self, provider: EmailProvider) -> None:
        self._provider = provider

    def _decrypt_password(self) -> str:
        if not self._provider.password_encrypted:
            return ""
        return decrypt_sensitive_value(self._provider.password_encrypted)

    def _open_client(self) -> smtplib.SMTP:
        enc = self._provider.encryption_mode.upper()
        timeout = max(1, min(120, self._provider.timeout_seconds))
        if enc == "SSL":
            client: smtplib.SMTP = smtplib.SMTP_SSL(
                self._provider.smtp_host,
                self._provider.smtp_port,
                timeout=timeout,
            )
        else:
            client = smtplib.SMTP(
                self._provider.smtp_host,
                self._provider.smtp_port,
                timeout=timeout,
            )
            client.ehlo()
            if enc == "STARTTLS":
                client.starttls()
                client.ehlo()
        return client

    def _sync_test_connection(self) -> ProviderConnectionResult:
        password = self._decrypt_password()
        try:
            with self._open_client() as client:
                if self._provider.username and password:
                    client.login(self._provider.username, password)
                client.noop()
            return ProviderConnectionResult(
                ok=True,
                message=(
                    f"Connected to {self._provider.smtp_host}:{self._provider.smtp_port}."
                ),
            )
        except Exception as exc:
            # Never include password or raw credentials in error message
            return ProviderConnectionResult(
                ok=False,
                message=f"SMTP connection failed ({type(exc).__name__}).",
            )

    def _sync_send(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = f"{self._provider.from_name} <{self._provider.from_email}>"
        msg["To"] = to_email
        if self._provider.reply_to:
            msg["Reply-To"] = self._provider.reply_to
        msg.set_content(text_body or "")
        msg.add_alternative(html_body, subtype="html")

        password = self._decrypt_password()
        try:
            with self._open_client() as client:
                if self._provider.username and password:
                    client.login(self._provider.username, password)
                client.send_message(msg)
            return EmailSendResult(
                success=True,
                provider=self._provider.provider_type.value,
                message_id=msg.get("Message-ID"),
            )
        except Exception as exc:
            return EmailSendResult(
                success=False,
                provider=self._provider.provider_type.value,
                error=f"SMTP send failed ({type(exc).__name__}).",
            )

    async def test_connection(self) -> ProviderConnectionResult:
        return await asyncio.to_thread(self._sync_test_connection)

    async def send(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        return await asyncio.to_thread(
            self._sync_send,
            to_email=to_email,
            subject=subject,
            html_body=html_body,
            text_body=text_body,
        )


class GmailSmtpAdapter(BaseSmtpAdapter):
    """Adapter configured for Gmail SMTP (STARTTLS on smtp.gmail.com:587)."""


class GenericSmtpAdapter(BaseSmtpAdapter):
    """Adapter for any standard SMTP-compatible relay server."""


def build_provider_adapter(provider: EmailProvider) -> ProviderAdapter:
    if provider.provider_type == ProviderType.GMAIL_SMTP:
        return GmailSmtpAdapter(provider)
    return GenericSmtpAdapter(provider)
