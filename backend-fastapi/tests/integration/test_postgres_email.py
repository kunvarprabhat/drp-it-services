"""Isolated PostgreSQL 16 integration tests for Dynamic Email Management.

Safety:
- Skips automatically when TEST_DATABASE_URL is unset locally.
- Validated via assert_safe_test_database_url (rejects Supabase/production URLs).
- Cleans up all created rows after execution.
"""

from __future__ import annotations

import asyncio
import os
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from sqlalchemy import delete, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from drp.modules.emails.domain.entities.email_entities import (
    ContactStatus,
    DeliveryStatus,
    EmailContact,
    EmailDelivery,
    EmailTemplate,
    TemplateStatus,
)
from drp.modules.emails.infrastructure.models.email_model import (
    EmailContactModel,
    EmailDeliveryModel,
    EmailTemplateModel,
)
from drp.modules.emails.infrastructure.repositories.email_repository import (
    SqlAlchemyEmailRepository,
)
from drp.shared.database.session import _build_connect_args
from drp.shared.database.test_guard import assert_safe_test_database_url
from drp.shared.database.uow import SqlAlchemyUnitOfWork

POSTGRES_TEST_URL = os.getenv("TEST_DATABASE_URL", "").strip()

pytestmark = pytest.mark.skipif(
    not POSTGRES_TEST_URL,
    reason="TEST_DATABASE_URL not set; skipping live PostgreSQL Email integration tests.",
)


def _validated_url() -> str:
    return assert_safe_test_database_url(
        POSTGRES_TEST_URL,
        production_url=os.getenv("DATABASE_URL", ""),
    )


def _make_engine(url: str):
    engine = create_async_engine(
        url, poolclass=NullPool, connect_args=_build_connect_args(url)
    )
    factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    return engine, factory


def test_postgres_email_schema_tables_and_head():
    url = _validated_url()

    async def _run() -> None:
        engine, _ = _make_engine(url)
        try:
            async with engine.connect() as conn:
                tables = {
                    row[0]
                    for row in (
                        await conn.execute(
                            text(
                                "SELECT table_name FROM information_schema.tables "
                                "WHERE table_schema = 'public' AND table_name LIKE 'email_%'"
                            )
                        )
                    ).fetchall()
                }
                assert len(tables) == 20
                assert "email_event_mappings" in tables
                rev = await conn.scalar(text("SELECT version_num FROM alembic_version LIMIT 1"))
                assert rev == "b8c9d0e1f2a3"
        finally:
            await engine.dispose()

    asyncio.run(_run())


def test_postgres_email_crud_rollback_and_idempotency():
    url = _validated_url()

    async def _run() -> None:
        engine, factory = _make_engine(url)
        tpl_id = uuid4()
        contact_id = uuid4()
        delivery_id = uuid4()
        idem_key = f"pg-idem-{uuid4().hex[:10]}"
        suffix = uuid4().hex[:8]
        now = datetime.now(UTC)

        try:
            # 1. Persist template & contact across sessions
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmailRepository(uow.session)
                await repo.save_template(
                    EmailTemplate(
                        id=tpl_id,
                        name="PG Test Tpl",
                        slug=f"pg-test-{suffix}",
                        category="general",
                        subject="Hi",
                        preheader=None,
                        description=None,
                        builder_content_json=[{"type": "paragraph", "content": "Hello"}],
                        rendered_html="<p>Hello</p>",
                        plain_text="Hello",
                        status=TemplateStatus.DRAFT,
                        is_system_template=False,
                        current_version=0,
                        brand_overrides=None,
                        published_subject=None,
                        published_html=None,
                        published_plain_text=None,
                        published_builder_json=None,
                        published_at=None,
                        created_at=now,
                        updated_at=now,
                        created_by=None,
                        updated_by=None,
                    )
                )
                await repo.save_contact(
                    EmailContact(
                        id=contact_id,
                        first_name="PG",
                        last_name="User",
                        email=f"pg-{suffix}@example.com",
                        mobile=None,
                        company_name=None,
                        contact_type="external",
                        source="pg_test",
                        source_type=None,
                        source_id=None,
                        status=ContactStatus.ACTIVE,
                        notes=None,
                        created_at=now,
                        updated_at=now,
                        created_by=None,
                        updated_by=None,
                    )
                )
                await uow.commit()

            # 2. Transaction rollback leaves zero row
            rb_id = uuid4()
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmailRepository(uow.session)
                await repo.save_contact(
                    EmailContact(
                        id=rb_id,
                        first_name="Rollback",
                        last_name=None,
                        email=f"rb-{suffix}@example.com",
                        mobile=None,
                        company_name=None,
                        contact_type="external",
                        source="pg_test",
                        source_type=None,
                        source_id=None,
                        status=ContactStatus.ACTIVE,
                        notes=None,
                        created_at=now,
                        updated_at=now,
                        created_by=None,
                        updated_by=None,
                    )
                )
                await uow.rollback()

            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmailRepository(uow.session)
                assert await repo.get_contact(rb_id) is None
                assert await repo.get_template(tpl_id) is not None

            # 3. Delivery unique idempotency_key enforced
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmailRepository(uow.session)
                await repo.save_delivery(
                    EmailDelivery(
                        id=delivery_id,
                        idempotency_key=idem_key,
                        template_id=tpl_id,
                        template_version_number=1,
                        subject_snapshot="Hi",
                        recipient_source_type="direct",
                        recipient_source_id=None,
                        recipient_email=f"pg-{suffix}@example.com",
                        provider_id=None,
                        provider_message_id=None,
                        status=DeliveryStatus.QUEUED,
                        attempt_count=0,
                        error_details=None,
                        created_at=now,
                        updated_at=now,
                        created_by=None,
                    )
                )
                await uow.commit()

            with pytest.raises(IntegrityError):
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    repo = SqlAlchemyEmailRepository(uow.session)
                    await repo.save_delivery(
                        EmailDelivery(
                            id=uuid4(),
                            idempotency_key=idem_key,
                            template_id=tpl_id,
                            template_version_number=1,
                            subject_snapshot="Dup",
                            recipient_source_type="direct",
                            recipient_source_id=None,
                            recipient_email=f"pg-{suffix}@example.com",
                            provider_id=None,
                            provider_message_id=None,
                            status=DeliveryStatus.QUEUED,
                            attempt_count=0,
                            error_details=None,
                            created_at=now,
                            updated_at=now,
                            created_by=None,
                        )
                    )
                    await uow.commit()
        finally:
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                await uow.session.execute(
                    delete(EmailDeliveryModel).where(EmailDeliveryModel.id == delivery_id)
                )
                await uow.session.execute(
                    delete(EmailContactModel).where(EmailContactModel.id == contact_id)
                )
                await uow.session.execute(
                    delete(EmailTemplateModel).where(EmailTemplateModel.id == tpl_id)
                )
                await uow.commit()
            await engine.dispose()

    asyncio.run(_run())
