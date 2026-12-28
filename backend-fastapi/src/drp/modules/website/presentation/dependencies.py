from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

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
from drp.shared.database.session import get_db_session

_in_memory_repo = InMemoryWebsiteRepository()


def get_website_repository(
    session: AsyncSession | None = Depends(get_db_session),
) -> WebsiteInquiryRepository:
    if session is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        return _in_memory_repo
    return SqlAlchemyWebsiteRepository(session)


def get_lead_alert_service() -> LeadAlertService:
    return ResendLeadAlertService()


def get_submit_inquiry_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
    alert_service: LeadAlertService = Depends(get_lead_alert_service),
) -> SubmitInquiryUseCase:
    return SubmitInquiryUseCase(
        repository=repository,
        alert_service=alert_service,
    )


def get_subscribe_newsletter_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
) -> SubscribeNewsletterUseCase:
    return SubscribeNewsletterUseCase(repository=repository)
