import asyncio
from unittest.mock import AsyncMock, MagicMock

import pytest

from drp.modules.website.application.dto.inquiry_dto import (
    SubmitInquiryCommand,
    SubscribeNewsletterCommand,
)
from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.application.use_cases.subscribe_newsletter import (
    SubscribeNewsletterUseCase,
)
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    InMemoryWebsiteRepository,
)
from drp.shared.database import session as db_session
from drp.shared.database.uow import SqlAlchemyUnitOfWork


def test_sqlalchemy_uow_commits_and_closes_session():
    async def _run() -> None:
        mock_session = AsyncMock()
        mock_session.in_transaction = MagicMock(return_value=True)

        uow = SqlAlchemyUnitOfWork(mock_session)
        async with uow:
            await uow.commit()

        mock_session.commit.assert_awaited_once()
        mock_session.rollback.assert_not_awaited()
        mock_session.close.assert_awaited_once()

    asyncio.run(_run())


def test_sqlalchemy_uow_rolls_back_when_uncommitted_or_on_exception():
    async def _run() -> None:
        # Uncommitted exit triggers rollback + close
        mock_session = AsyncMock()
        mock_session.in_transaction = MagicMock(return_value=True)
        async with SqlAlchemyUnitOfWork(mock_session):
            pass
        mock_session.commit.assert_not_awaited()
        mock_session.rollback.assert_awaited_once()
        mock_session.close.assert_awaited_once()

        # Exception inside block triggers rollback + close and propagates error
        err_session = AsyncMock()
        err_session.in_transaction = MagicMock(return_value=True)
        with pytest.raises(RuntimeError, match="boom"):
            async with SqlAlchemyUnitOfWork(err_session):
                raise RuntimeError("boom")
        err_session.commit.assert_not_awaited()
        err_session.rollback.assert_awaited_once()
        err_session.close.assert_awaited_once()

    asyncio.run(_run())


def test_submit_inquiry_does_not_dispatch_alert_if_commit_fails():
    class FailingCommitUow:
        def __init__(self) -> None:
            self.rolled_back = False

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_val, exc_tb):
            if exc_type is not None:
                await self.rollback()

        async def commit(self) -> None:
            raise RuntimeError("db commit failed")

        async def rollback(self) -> None:
            self.rolled_back = True

    repo = InMemoryWebsiteRepository()
    alert_service = AsyncMock()
    dispatcher = MagicMock()
    uow = FailingCommitUow()

    use_case = SubmitInquiryUseCase(
        repository=repo,
        alert_service=alert_service,
        uow=uow,
        task_dispatcher=dispatcher,
    )

    with pytest.raises(RuntimeError, match="db commit failed"):
        asyncio.run(
            use_case.execute(
                SubmitInquiryCommand(
                    name="Jane Doe",
                    email="jane@example.com",
                    phone=None,
                    company=None,
                    service="ERP",
                    budget=None,
                    message="Need ERP setup.",
                )
            )
        )

    assert uow.rolled_back is True
    alert_service.notify_new_inquiry.assert_not_called()
    dispatcher.dispatch.assert_not_called()


def test_submit_inquiry_dispatches_alert_after_commit():
    repo = InMemoryWebsiteRepository()
    alert_service = AsyncMock()
    dispatcher = MagicMock()

    use_case = SubmitInquiryUseCase(
        repository=repo,
        alert_service=alert_service,
        task_dispatcher=dispatcher,
    )

    result = asyncio.run(
        use_case.execute(
            SubmitInquiryCommand(
                name="Jane Doe",
                email="jane@example.com",
                phone=None,
                company=None,
                service="ERP",
                budget=None,
                message="Need ERP setup.",
            )
        )
    )

    assert result.id.startswith("INQ-")
    dispatcher.dispatch.assert_called_once()
    dispatched_fn, dispatched_entity = dispatcher.dispatch.call_args[0]
    assert dispatched_fn == alert_service.notify_new_inquiry
    assert dispatched_entity.id == result.id


def test_subscribe_newsletter_commits_via_uow():
    repo = InMemoryWebsiteRepository()
    use_case = SubscribeNewsletterUseCase(repository=repo)
    sub = asyncio.run(use_case.execute(SubscribeNewsletterCommand(email="USER@Example.com")))
    assert sub.email == "user@example.com"
    assert "user@example.com" in repo._newsletter


def test_should_use_null_pool_for_vercel_and_docker_modes(monkeypatch):
    monkeypatch.setattr(db_session.settings, "db_pool_mode", "null")
    assert db_session.should_use_null_pool() is True

    monkeypatch.setattr(db_session.settings, "db_pool_mode", "queue")
    assert db_session.should_use_null_pool() is False

    monkeypatch.setattr(db_session.settings, "db_pool_mode", "auto")
    monkeypatch.setenv("VERCEL", "1")
    assert db_session.should_use_null_pool() is True

    monkeypatch.delenv("VERCEL", raising=False)
    monkeypatch.delenv("VERCEL_ENV", raising=False)
    assert db_session.should_use_null_pool() is False
