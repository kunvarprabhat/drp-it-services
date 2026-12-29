"""Unit tests for Step 14/Pre-Prod blocker fixes (prod sender & protected queue trigger)."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from drp.core.config import settings
from drp.main import app
from drp.modules.emails.application.services.email_sender import MockEmailSender
from drp.modules.emails.application.services.smtp_adapter import GmailSmtpAdapter
from drp.modules.emails.domain.entities.email_entities import (
    DeliveryStatus,
    EmailDelivery,
    EmailProvider,
    ProviderType,
)
from drp.modules.emails.infrastructure.repositories.email_repository import (
    InMemoryEmailRepository,
)
from drp.modules.emails.presentation.routes import (
    EmailProviderNotConfiguredError,
    get_email_repo,
    get_email_sender,
    get_email_uow,
)
from drp.shared.database.uow import InMemoryUnitOfWork

client = TestClient(app)


def test_get_email_sender_dev_vs_prod_and_missing_provider(
    monkeypatch: pytest.MonkeyPatch,
):
    repo = InMemoryEmailRepository()

    # Development returns MockEmailSender
    monkeypatch.setattr(settings, "environment", "development")
    sender = asyncio.run(get_email_sender(repo=repo))
    assert isinstance(sender, MockEmailSender)

    # Production with NO active provider fails closed (503)
    monkeypatch.setattr(settings, "environment", "production")
    with pytest.raises(EmailProviderNotConfiguredError) as exc_info:
        asyncio.run(get_email_sender(repo=repo))
    assert exc_info.value.status_code == 503

    # Production with active default Gmail provider returns GmailSmtpAdapter
    now = datetime.now(UTC)
    asyncio.run(
        repo.save_provider(
            EmailProvider(
                id=uuid4(),
                name="Gmail Prod",
                provider_type=ProviderType.GMAIL_SMTP,
                smtp_host="smtp.gmail.com",
                smtp_port=587,
                encryption_mode="STARTTLS",
                username="contactdrp@gmail.com",
                password_encrypted=None,
                from_email="contactdrp@gmail.com",
                from_name="DRP IT Services",
                reply_to=None,
                timeout_seconds=15,
                daily_limit=500,
                hourly_limit=100,
                is_active=True,
                is_default=True,
                created_at=now,
                updated_at=now,
            )
        )
    )
    prod_sender = asyncio.run(get_email_sender(repo=repo))
    assert isinstance(prod_sender, GmailSmtpAdapter)
    assert not isinstance(prod_sender, MockEmailSender)


def test_process_delivery_queue_requires_scheduler_secret(
    monkeypatch: pytest.MonkeyPatch,
):
    repo = InMemoryEmailRepository()
    sender = MockEmailSender()
    now = datetime.now(UTC)
    monkeypatch.setattr(settings, "environment", "development")

    asyncio.run(
        repo.save_delivery(
            EmailDelivery(
                id=uuid4(),
                idempotency_key="sched-1",
                template_id=None,
                template_version_number=1,
                subject_snapshot="Hello",
                recipient_source_type="direct",
                recipient_source_id=None,
                recipient_email="ok@example.com",
                provider_id=None,
                provider_message_id=None,
                status=DeliveryStatus.QUEUED,
                attempt_count=0,
                error_details=None,
                created_at=now,
                updated_at=now,
            )
        )
    )

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_email_repo] = lambda: repo
    app.dependency_overrides[get_email_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_email_sender] = lambda: sender
    try:
        # Unconfigured secret fails closed (503)
        monkeypatch.delenv("EMAIL_QUEUE_CRON_SECRET", raising=False)
        monkeypatch.setattr(settings, "email_queue_cron_secret", "")
        assert client.post("/api/v1/email/deliveries/process-queue").status_code == 503

        # Wrong secret rejected (403)
        monkeypatch.setenv("EMAIL_QUEUE_CRON_SECRET", "super-secret-cron-token")
        assert (
            client.post(
                "/api/v1/email/deliveries/process-queue",
                headers={"X-Scheduler-Secret": "wrong"},
            ).status_code
            == 403
        )

        # Valid secret processes queue
        ok = client.post(
            "/api/v1/email/deliveries/process-queue",
            headers={"X-Scheduler-Secret": "super-secret-cron-token"},
        )
        assert ok.status_code == 200, ok.text
        assert ok.json()["data"] == {
            "processed": 1,
            "sent": 1,
            "failed": 0,
            "suppressed": 0,
        }
    finally:
        app.dependency_overrides = prev


def test_queue_worker_substitutes_template_variables_safely():
    from types import SimpleNamespace

    from drp.modules.emails.application.services.queue_worker import (
        build_delivery_context,
        render_delivery_bodies,
    )

    item = SimpleNamespace(
        subject_snapshot="Welcome to DRP IT Services, Radha Pal (DRP-EMP-0002)",
        recipient_email="radhapal9450@gmail.com",
    )
    ctx = build_delivery_context(item)
    assert ctx["employee_name"] == "Radha Pal"
    assert ctx["employee_code"] == "DRP-EMP-0002"

    html_out, text_out = render_delivery_bodies(
        "<h1>Welcome aboard, {{employee_name}}</h1><p>Code: {{employee_code}}</p>",
        "Welcome aboard, {{employee_name}} ({{employee_code}})",
        ctx,
    )
    assert "{{employee_name}}" not in html_out
    assert "Radha Pal" in html_out
    assert "DRP-EMP-0002" in html_out
    assert "Radha Pal (DRP-EMP-0002)" in text_out
