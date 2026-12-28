from collections.abc import AsyncGenerator

from fastapi import BackgroundTasks, Depends

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.application.use_cases.subscribe_newsletter import (
    SubscribeNewsletterUseCase,
)
from drp.modules.website.domain.interfaces.inquiry_repository import (
    LeadAlertService,
    WebsiteInquiryRepository,
)
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    InMemoryWebsiteRepository,
    SqlAlchemyWebsiteRepository,
)
from drp.modules.website.infrastructure.services.resend_alert_service import (
    ResendLeadAlertService,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork
from drp.shared.tasks.dispatcher import FastAPIBackgroundDispatcher, TaskDispatcher

_in_memory_repo = InMemoryWebsiteRepository()


async def get_website_uow() -> AsyncGenerator[UnitOfWork, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        yield InMemoryUnitOfWork()
        return
    async with session_factory() as session:
        yield SqlAlchemyUnitOfWork(session)


def get_website_repository(
    uow: UnitOfWork = Depends(get_website_uow),
) -> WebsiteInquiryRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyWebsiteRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_repo


def get_lead_alert_service() -> LeadAlertService:
    return ResendLeadAlertService()


def get_task_dispatcher(background_tasks: BackgroundTasks) -> TaskDispatcher:
    return FastAPIBackgroundDispatcher(background_tasks)


def get_submit_inquiry_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
    alert_service: LeadAlertService = Depends(get_lead_alert_service),
    uow: UnitOfWork = Depends(get_website_uow),
    task_dispatcher: TaskDispatcher = Depends(get_task_dispatcher),
) -> SubmitInquiryUseCase:
    return SubmitInquiryUseCase(
        repository=repository,
        alert_service=alert_service,
        uow=uow,
        task_dispatcher=task_dispatcher,
    )


def get_subscribe_newsletter_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
    uow: UnitOfWork = Depends(get_website_uow),
) -> SubscribeNewsletterUseCase:
    return SubscribeNewsletterUseCase(repository=repository, uow=uow)
