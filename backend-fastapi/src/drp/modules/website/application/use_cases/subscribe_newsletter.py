from datetime import UTC, datetime

from drp.modules.website.application.dto.inquiry_dto import SubscribeNewsletterCommand
from drp.modules.website.domain.entities.inquiry import NewsletterSubscription
from drp.modules.website.domain.interfaces.inquiry_repository import WebsiteInquiryRepository
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


class SubscribeNewsletterUseCase:
    """Persist newsletter subscription via repository and Unit of Work."""

    def __init__(
        self,
        repository: WebsiteInquiryRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, command: SubscribeNewsletterCommand) -> NewsletterSubscription:
        subscription = NewsletterSubscription(
            email=command.email.strip().lower(),
            subscribed_at=datetime.now(UTC),
        )
        async with self._uow:
            saved = await self._repository.save_newsletter(subscription)
            await self._uow.commit()
        return saved
