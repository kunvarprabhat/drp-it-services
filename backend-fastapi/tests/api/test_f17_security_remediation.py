"""F17 Production Security Remediation regression tests."""

from __future__ import annotations

import asyncio
import base64
import os
import socket
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from drp.core.config import Settings, settings
from drp.core.exceptions import DomainError
from drp.main import create_application
from drp.modules.emails.application.services.smtp_adapter import validate_smtp_target
from drp.modules.employees.presentation.extended_routes import get_document_storage
from drp.shared.storage.document_storage import (
    StorageNotConfiguredError,
    SupabasePrivateStorageBackend,
    validate_storage_key,
)


def _valid_fernet_key() -> str:
    return base64.urlsafe_b64encode(os.urandom(32)).decode("ascii")


def test_f17_h1_strict_prod_secrets_fail_closed():
    valid_jwt = "x" * 40

    # Default mode: missing feature secrets do NOT brick core API startup (/health, /login),
    # while feature endpoints still fail closed with HTTP 503 at runtime.
    graceful_settings = Settings(
        environment="production",
        database_url="postgresql+asyncpg://u:p@localhost/db",
        jwt_secret_key=valid_jwt,
        field_encryption_key="",
        email_queue_cron_secret="",
    )
    assert graceful_settings.is_production is True

    # Explicit strict mode: missing feature secrets fail startup immediately.
    with pytest.raises(ValueError, match="FIELD_ENCRYPTION_KEY"):
        Settings(
            environment="production",
            database_url="postgresql+asyncpg://u:p@localhost/db",
            jwt_secret_key=valid_jwt,
            field_encryption_key="",
            email_queue_cron_secret="s" * 32,
            require_strict_prod_secrets=True,
        )

    with pytest.raises(ValueError, match="EMAIL_QUEUE_CRON_SECRET"):
        Settings(
            environment="production",
            database_url="postgresql+asyncpg://u:p@localhost/db",
            jwt_secret_key=valid_jwt,
            field_encryption_key=_valid_fernet_key(),
            email_queue_cron_secret="",
            require_strict_prod_secrets=True,
        )

    # Malformed secrets ALWAYS fail startup even without require_strict_prod_secrets.
    with pytest.raises(ValueError, match="FIELD_ENCRYPTION_KEY"):
        Settings(
            environment="production",
            database_url="postgresql+asyncpg://u:p@localhost/db",
            jwt_secret_key=valid_jwt,
            field_encryption_key="not-a-valid-fernet-key",
            email_queue_cron_secret="s" * 32,
        )

    with pytest.raises(ValueError, match="EMAIL_QUEUE_CRON_SECRET"):
        Settings(
            environment="production",
            database_url="postgresql+asyncpg://u:p@localhost/db",
            jwt_secret_key=valid_jwt,
            field_encryption_key=_valid_fernet_key(),
            email_queue_cron_secret="short",
        )

    ok_settings = Settings(
        environment="production",
        database_url="postgresql+asyncpg://u:p@localhost/db",
        jwt_secret_key=valid_jwt,
        field_encryption_key=_valid_fernet_key(),
        email_queue_cron_secret="s" * 32,
        require_strict_prod_secrets=True,
    )
    assert ok_settings.is_production is True


def test_f17_h2_storage_fails_closed_in_production(monkeypatch):
    monkeypatch.setattr(settings, "environment", "production")
    monkeypatch.setattr(settings, "supabase_url", "")
    monkeypatch.setattr(settings, "supabase_service_role_key", "")
    with pytest.raises(StorageNotConfiguredError):
        get_document_storage()


def test_f17_h2_storage_key_blocks_traversal():
    emp_id = uuid4()
    valid = f"employees/{emp_id}/{'a' * 32}.pdf"
    assert validate_storage_key(valid) == valid

    for bad in (
        f"employees/{emp_id}/../secret.pdf",
        f"/employees/{emp_id}/{'a' * 32}.pdf",
        f"employees\\{emp_id}\\{'a' * 32}.pdf",
        "other-bucket/file.pdf",
    ):
        with pytest.raises(DomainError):
            validate_storage_key(bad)


def test_f17_h2_supabase_storage_requires_https_and_bounds_signed_url():
    with pytest.raises(StorageNotConfiguredError):
        SupabasePrivateStorageBackend(
            supabase_url="http://insecure.supabase.co",
            service_role_key="dummy-key",
            bucket="employee-documents-private",
        )

    backend = SupabasePrivateStorageBackend(
        supabase_url="https://example.supabase.co",
        service_role_key="dummy-key",
        bucket="employee-documents-private",
    )
    emp_id = uuid4()
    key = f"employees/{emp_id}/{'b' * 32}.pdf"

    fake_resp = MagicMock()
    fake_resp.status_code = 200
    fake_resp.json.return_value = {
        "signedURL": "/object/sign/employee-documents-private/x?token=abc"
    }

    mock_client = AsyncMock()
    mock_client.post = AsyncMock(return_value=fake_resp)
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=False)

    async def _run():
        with patch(
            "drp.shared.storage.document_storage.httpx.AsyncClient",
            return_value=mock_client,
        ):
            url = await backend.create_signed_url(key, expires_in=999999)
            assert url.startswith("https://example.supabase.co/storage/v1/object/sign/")
            _, kwargs = mock_client.post.call_args
            assert kwargs["json"]["expiresIn"] == 3600

    asyncio.run(_run())


@pytest.mark.parametrize(
    "ip_addr",
    ["127.0.0.1", "169.254.169.254", "10.0.0.5", "192.168.1.10", "::1"],
)
def test_f17_m1_smtp_blocks_ssrf_ips_in_production(ip_addr):
    fake_info = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip_addr, 587))]
    with (
        patch(
            "drp.modules.emails.application.services.smtp_adapter.socket.getaddrinfo",
            return_value=fake_info,
        ),
        pytest.raises(DomainError, match="restricted private or internal IP"),
    ):
        validate_smtp_target("internal.example.test", 587, "STARTTLS", is_production=True)


def test_f17_m1_smtp_blocks_plaintext_none_and_allows_gmail_public_ip():
    with pytest.raises(DomainError, match="Plaintext SMTP"):
        validate_smtp_target("smtp.gmail.com", 587, "NONE", is_production=True)

    with pytest.raises(DomainError, match="loopback"):
        validate_smtp_target("localhost", 587, "STARTTLS", is_production=True)

    gmail_info = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("142.250.10.108", 587))]
    with patch(
        "drp.modules.emails.application.services.smtp_adapter.socket.getaddrinfo",
        return_value=gmail_info,
    ):
        ips = validate_smtp_target("smtp.gmail.com", 587, "STARTTLS", is_production=True)
        assert ips == ["142.250.10.108"]


def test_f17_m3_process_queue_rate_limited(monkeypatch):
    from drp.modules.emails.application.services.email_sender import MockEmailSender
    from drp.modules.emails.infrastructure.repositories.email_repository import (
        InMemoryEmailRepository,
    )
    from drp.modules.emails.presentation.routes import (
        get_email_repo,
        get_email_sender,
        get_email_uow,
    )
    from drp.shared.database.uow import InMemoryUnitOfWork

    monkeypatch.setenv("EMAIL_QUEUE_CRON_SECRET", "c" * 32)
    app = create_application()
    app.dependency_overrides[get_email_repo] = lambda: InMemoryEmailRepository()
    app.dependency_overrides[get_email_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_email_sender] = lambda: MockEmailSender()
    client = TestClient(app)

    statuses = []
    for _ in range(12):
        r = client.post(
            "/api/v1/email/deliveries/process-queue",
            headers={"X-Scheduler-Secret": "wrong-secret"},
        )
        statuses.append(r.status_code)

    assert 429 in statuses


def test_f17_low_headers_docs_disabled_in_prod_and_readiness(monkeypatch):
    monkeypatch.setattr(settings, "environment", "production")
    monkeypatch.setattr(settings, "jwt_secret_key", "j" * 40)
    monkeypatch.setattr(settings, "database_url", "postgresql+asyncpg://u:p@localhost/db")
    monkeypatch.setattr(settings, "field_encryption_key", _valid_fernet_key())
    monkeypatch.setattr(settings, "email_queue_cron_secret", "c" * 32)

    prod_app = create_application()
    client = TestClient(prod_app)

    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.headers.get("permissions-policy") == "camera=(), microphone=(), geolocation=()"
    assert "default-src 'none'" in (health.headers.get("content-security-policy") or "")

    assert client.get("/api/v1/docs").status_code == 404
    assert client.get("/api/v1/redoc").status_code == 404
    assert client.get("/api/v1/openapi.json").status_code == 404

    with patch("drp.api.v1.router.get_session_factory", return_value=None):
        ready = client.get("/api/v1/health/ready")
        assert ready.status_code == 503
        assert ready.json()["status"] == "degraded"


def test_f17_2_smtp_mixed_dns_and_gaierror_and_pinned_socket():
    # Mixed safe + unsafe DNS response must be rejected entirely.
    mixed = [
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("142.250.10.108", 587)),
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("169.254.169.254", 587)),
    ]
    with (
        patch(
            "drp.modules.emails.application.services.smtp_adapter.socket.getaddrinfo",
            return_value=mixed,
        ),
        pytest.raises(DomainError, match="restricted private or internal IP"),
    ):
        validate_smtp_target("rebinding.example.test", 587, "STARTTLS", is_production=True)

    # DNS failure must raise DomainError cleanly.
    with (
        patch(
            "drp.modules.emails.application.services.smtp_adapter.socket.getaddrinfo",
            side_effect=socket.gaierror("resolution failed"),
        ),
        pytest.raises(DomainError, match="Unable to resolve SMTP hostname"),
    ):
        validate_smtp_target("missing.example.test", 587, "STARTTLS", is_production=True)


def test_f17_2_supabase_bucket_validation_and_crud_error_sanitization():
    for bad_bucket in ("../etc", "bad/bucket", "UPPERCASE", "a", "bucket with spaces"):
        with pytest.raises(StorageNotConfiguredError, match="Invalid Supabase storage bucket"):
            SupabasePrivateStorageBackend(
                supabase_url="https://example.supabase.co",
                service_role_key="super-secret-role-key",
                bucket=bad_bucket,
            )

    backend = SupabasePrivateStorageBackend(
        supabase_url="https://example.supabase.co",
        service_role_key="super-secret-role-key",
        bucket="employee-documents-private",
    )
    emp_id = uuid4()
    key = f"employees/{emp_id}/{'c' * 32}.pdf"

    err_resp = MagicMock()
    err_resp.status_code = 403
    mock_client = AsyncMock()
    mock_client.post = AsyncMock(return_value=err_resp)
    mock_client.get = AsyncMock(return_value=err_resp)
    mock_client.delete = AsyncMock(return_value=err_resp)
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=False)

    async def _run():
        with patch(
            "drp.shared.storage.document_storage.httpx.AsyncClient",
            return_value=mock_client,
        ):
            for coro in (
                backend.save(
                    employee_id=emp_id,
                    filename="id.pdf",
                    mime_type="application/pdf",
                    content=b"%PDF-1.4\ntest",
                ),
                backend.read(key),
                backend.delete(key),
            ):
                with pytest.raises(Exception) as exc_info:
                    await coro
                assert "super-secret-role-key" not in str(exc_info.value)

    asyncio.run(_run())

