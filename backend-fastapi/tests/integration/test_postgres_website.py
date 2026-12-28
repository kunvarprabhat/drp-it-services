import asyncio
import os
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from drp.modules.website.domain.entities.inquiry import (
    ContactInquiry,
    NewsletterSubscription,
)
from drp.modules.website.infrastructure.models.inquiry_model import (
    ContactInquiryModel,
    NewsletterSubscriberModel,
)
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    SqlAlchemyWebsiteRepository,
)
from drp.shared.database.session import _build_connect_args
from drp.shared.database.uow import SqlAlchemyUnitOfWork

POSTGRES_TEST_URL = os.getenv("TEST_DATABASE_URL", "").strip()

pytestmark = pytest.mark.skipif(
    not POSTGRES_TEST_URL,
    reason="TEST_DATABASE_URL not set; skipping live PostgreSQL integration tests.",
)


def test_postgres_uow_commit_rollback_and_newsletter_idempotency():
    async def _run() -> None:
        engine = create_async_engine(
            POSTGRES_TEST_URL,
            poolclass=NullPool,
            connect_args=_build_connect_args(POSTGRES_TEST_URL),
        )
        session_factory = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
        ref_committed = f"INQ-PG-{uuid4().hex[:10].upper()}"
        ref_rolled_back = f"INQ-PG-{uuid4().hex[:10].upper()}"
        test_email = f"pg-test-{uuid4().hex[:8]}@example.com"

        try:
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))

            # 1. Commit path persists inquiry
            async with SqlAlchemyUnitOfWork(session_factory()) as uow:
                repo = SqlAlchemyWebsiteRepository(uow.session)
                saved = await repo.save_inquiry(
                    ContactInquiry.create(
                        inquiry_id=ref_committed,
                        name="Postgres Test",
                        email=test_email,
                        phone=None,
                        company="DRP",
                        service="Cloud",
                        budget=None,
                        message="Integration test inquiry.",
                    )
                )
                assert saved.id == ref_committed
                await uow.commit()

            # 2. Rollback path does not persist inquiry
            async with SqlAlchemyUnitOfWork(session_factory()) as uow:
                repo = SqlAlchemyWebsiteRepository(uow.session)
                await repo.save_inquiry(
                    ContactInquiry.create(
                        inquiry_id=ref_rolled_back,
                        name="Rollback Test",
                        email=test_email,
                        phone=None,
                        company=None,
                        service="Cloud",
                        budget=None,
                        message="Should roll back.",
                    )
                )
                await uow.rollback()

            # 3. Duplicate newsletter subscription is idempotent
            for _ in range(2):
                async with SqlAlchemyUnitOfWork(session_factory()) as uow:
                    repo = SqlAlchemyWebsiteRepository(uow.session)
                    await repo.save_newsletter(
                        NewsletterSubscription(email=test_email, subscribed_at=datetime.now(UTC))
                    )
                    await uow.commit()

            # Verify DB state and clean up test rows
            async with SqlAlchemyUnitOfWork(session_factory()) as uow:
                committed_row = await uow.session.scalar(
                    select(ContactInquiryModel).where(
                        ContactInquiryModel.reference_id == ref_committed
                    )
                )
                rolled_back_row = await uow.session.scalar(
                    select(ContactInquiryModel).where(
                        ContactInquiryModel.reference_id == ref_rolled_back
                    )
                )
                newsletter_row = await uow.session.scalar(
                    select(NewsletterSubscriberModel).where(
                        NewsletterSubscriberModel.email == test_email
                    )
                )
                assert committed_row is not None
                assert rolled_back_row is None
                assert newsletter_row is not None

                await uow.session.delete(committed_row)
                await uow.session.delete(newsletter_row)
                await uow.commit()
        finally:
            await engine.dispose()

    asyncio.run(_run())
