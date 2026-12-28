from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.application.use_cases.subscribe_newsletter import (
    SubscribeNewsletterUseCase,
)
from drp.modules.website.domain.interfaces.inquiry_repository import WebsiteInquiryRepository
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
        return _in_memory_repo
    return SqlAlchemyWebsiteRepository(session)


def get_submit_inquiry_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
) -> SubmitInquiryUseCase:
    return SubmitInquiryUseCase(
        repository=repository,
        alert_service=ResendLeadAlertService(),
    )


def get_subscribe_newsletter_use_case(
    repository: WebsiteInquiryRepository = Depends(get_website_repository),
) -> SubscribeNewsletterUseCase:
    return SubscribeNewsletterUseCase(repository=repository)
