"""Unit tests for XLSX import/export (formula-safe) and background email queue worker."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from uuid import uuid4

import pytest

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.emails.application.services.email_sender import (
    EmailSendResult,
    MockEmailSender,
)
from drp.modules.emails.application.services.queue_worker import (
    assert_production_sender_allowed,
    process_pending_deliveries,
)
from drp.modules.emails.application.services.xlsx_io import (
    export_contacts_xlsx,
    parse_contacts_xlsx,
)
from drp.modules.emails.domain.entities.email_entities import (
    DeliveryStatus,
    EmailDelivery,
    EmailSuppression,
    SuppressionType,
)
from drp.modules.emails.infrastructure.repositories.email_repository import (
    InMemoryEmailRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork


def test_xlsx_export_import_roundtrip_and_formula_neutralization():
    rows = [
        {
            "id": str(uuid4()),
            "first_name": "Alice",
            "last_name": "Smith",
            "email": "ALICE@example.com",
            "mobile": "9999999999",
            "company_name": "=SUM(A1:A2)",
            "contact_type": "external",
            "source": "manual",
            "status": "active",
        },
        {
            "id": str(uuid4()),
            "first_name": "Bad",
            "last_name": "",
            "email": "not-an-email",
            "mobile": "",
            "company_name": "",
            "contact_type": "external",
            "source": "manual",
            "status": "active",
        },
    ]
    raw_xlsx = export_contacts_xlsx(rows)
    valid, invalid = parse_contacts_xlsx(raw_xlsx)
    assert len(valid) == 1
    assert valid[0]["email"] == "alice@example.com"
    assert valid[0]["company_name"].startswith("'=SUM")
    assert len(invalid) == 1


def test_queue_worker_processes_pending_and_revalidates_suppression(
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(settings, "environment", "development")
    repo = InMemoryEmailRepository()
    uow = InMemoryUnitOfWork()
    sender = MockEmailSender()
    now = datetime.now(UTC)

    async def _run():
        await repo.save_suppression(
            EmailSuppression(
                id=uuid4(),
                email="blocked@example.com",
                suppression_type=SuppressionType.BOUNCE,
                reason="Hard bounce",
                source="smtp",
                created_at=now,
            )
        )
        await repo.save_delivery(
            EmailDelivery(
                id=uuid4(),
                idempotency_key="w-1",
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
        await repo.save_delivery(
            EmailDelivery(
                id=uuid4(),
                idempotency_key="w-2",
                template_id=None,
                template_version_number=1,
                subject_snapshot="Blocked",
                recipient_source_type="direct",
                recipient_source_id=None,
                recipient_email="blocked@example.com",
                provider_id=None,
                provider_message_id=None,
                status=DeliveryStatus.QUEUED,
                attempt_count=0,
                error_details=None,
                created_at=now,
                updated_at=now,
            )
        )
        summary = await process_pending_deliveries(repo=repo, uow=uow, sender=sender)
        assert summary == {"processed": 2, "sent": 1, "failed": 0, "suppressed": 1}
        assert len(sender.sent) == 1
        assert sender.sent[0]["to_email"] == "ok@example.com"

    asyncio.run(_run())


def test_queue_worker_records_failed_send():
    class _FailingSender:
        async def send(self, **_kw):
            return EmailSendResult(success=False, provider="smtp", error="SMTP timeout")

    repo = InMemoryEmailRepository()
    uow = InMemoryUnitOfWork()
    now = datetime.now(UTC)

    async def _run():
        await repo.save_delivery(
            EmailDelivery(
                id=uuid4(),
                idempotency_key="w-fail",
                template_id=None,
                template_version_number=1,
                subject_snapshot="Fail",
                recipient_source_type="direct",
                recipient_source_id=None,
                recipient_email="fail@example.com",
                provider_id=None,
                provider_message_id=None,
                status=DeliveryStatus.PENDING,
                attempt_count=0,
                error_details=None,
                created_at=now,
                updated_at=now,
            )
        )
        summary = await process_pending_deliveries(
            repo=repo, uow=uow, sender=_FailingSender()
        )
        assert summary["failed"] == 1
        rows = await repo.list_deliveries()
        assert rows[0].status == DeliveryStatus.FAILED
        assert rows[0].attempt_count == 1

    asyncio.run(_run())


def test_mock_sender_rejected_in_production(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(settings, "environment", "production")
    with pytest.raises(AppError, match="MockEmailSender is not permitted in production"):
        assert_production_sender_allowed(MockEmailSender())
