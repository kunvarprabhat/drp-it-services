"""Extensible SMTP provider adapters (Gmail SMTP & Generic SMTP).

- Credentials are decrypted ONLY at connection time using ``decrypt_sensitive_value``.
- Never logs SMTP passwords or secrets.
- Uses ``asyncio.to_thread`` so synchronous smtplib calls never block FastAPI's event loop.
"""

from __future__ import annotations

import asyncio
import ipaddress
import smtplib
import socket
import ssl
from email.message import EmailMessage
from typing import Protocol

from drp.core.config import settings
from drp.core.exceptions import DomainError
from drp.core.sensitive_data import decrypt_sensitive_value
from drp.modules.emails.application.services.email_sender import EmailSendResult
from drp.modules.emails.domain.entities.email_entities import EmailProvider, ProviderType


def _is_forbidden_ip(ip_str: str) -> bool:
    """Return True for loopback, private, link-local, multicast, or reserved IPs."""
    ip = ipaddress.ip_address(ip_str)
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_smtp_target(
    host: str,
    port: int,
    encryption_mode: str,
    *,
    is_production: bool | None = None,
) -> list[str]:
    """Validate SMTP host/port/TLS settings and block SSRF targets in production.

    Resolves all candidate DNS answers (IPv4 and IPv6) and rejects the host if
    ANY returned IP falls in a restricted range (prevents mixed safe/unsafe answers).
    """
    enforce_prod = settings.is_production if is_production is None else is_production
    cleaned_host = host.strip()
    if not cleaned_host or any(ch.isspace() for ch in cleaned_host):
        raise DomainError("Invalid SMTP hostname.")
    if not (1 <= port <= 65535):
        raise DomainError("SMTP port must be between 1 and 65535.")

    enc = encryption_mode.strip().upper()
    if enc not in {"STARTTLS", "SSL", "NONE"}:
        raise DomainError("Unsupported SMTP encryption mode.")
    if enforce_prod and enc == "NONE":
        raise DomainError("Plaintext SMTP (encryption_mode=NONE) is not allowed in production.")

    if enforce_prod and cleaned_host.lower() in {"localhost", "localhost.localdomain"}:
        raise DomainError("SMTP host cannot target loopback addresses in production.")

    resolved_ips: list[str] = []
    if enforce_prod:
        try:
            infos = socket.getaddrinfo(cleaned_host, port, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise DomainError("Unable to resolve SMTP hostname.") from exc
        if not infos:
            raise DomainError("SMTP hostname did not resolve to any IP address.")
        for info in infos:
            ip_str = info[4][0]
            if _is_forbidden_ip(ip_str):
                raise DomainError(
                    "SMTP host resolves to a restricted private or internal IP address."
                )
            if ip_str not in resolved_ips:
                resolved_ips.append(ip_str)
    return resolved_ips


def _connect_pinned_socket(
    validated_ips: list[str], port: int, timeout: int
) -> socket.socket:
    """Open a TCP socket directly to a validated IP (avoids DNS rebinding TOCTOU)."""
    last_exc: OSError | None = None
    for ip_str in validated_ips:
        try:
            return socket.create_connection((ip_str, port), timeout=timeout)
        except OSError as exc:
            last_exc = exc
    raise OSError(f"Unable to connect to validated SMTP address: {last_exc}")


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
        host = self._provider.smtp_host.strip()
        port = self._provider.smtp_port
        validated_ips = validate_smtp_target(host, port, enc)

        if validated_ips:
            raw_sock = _connect_pinned_socket(validated_ips, port, timeout)
            tls_ctx = ssl.create_default_context()
            if enc == "SSL":
                wrapped_sock = tls_ctx.wrap_socket(raw_sock, server_hostname=host)
                client: smtplib.SMTP = smtplib.SMTP_SSL(timeout=timeout, context=tls_ctx)
                client._host = host
                client.sock = wrapped_sock
                client.file = wrapped_sock.makefile("rb")
                code, msg = client.getreply()
                if code != 220:
                    client.close()
                    raise smtplib.SMTPConnectError(code, msg)
                return client
            client = smtplib.SMTP(timeout=timeout)
            client._host = host
            client.sock = raw_sock
            client.file = raw_sock.makefile("rb")
            code, msg = client.getreply()
            if code != 220:
                client.close()
                raise smtplib.SMTPConnectError(code, msg)
            client.ehlo()
            if enc == "STARTTLS":
                client.starttls(context=tls_ctx)
                client.ehlo()
            return client

        if enc == "SSL":
            tls_ctx = ssl.create_default_context()
            client = smtplib.SMTP_SSL(host, port, timeout=timeout, context=tls_ctx)
        else:
            client = smtplib.SMTP(host, port, timeout=timeout)
            client.ehlo()
            if enc == "STARTTLS":
                client.starttls(context=ssl.create_default_context())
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
