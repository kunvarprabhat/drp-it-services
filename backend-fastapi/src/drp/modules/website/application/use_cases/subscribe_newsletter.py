from datetime import UTC, datetime

from drp.modules.website.application.dto.inquiry_dto import SubscribeNewsletterCommand
from drp.modules.website.domain.entities.inquiry import NewsletterSubscription
from drp.modules.website.domain.interfaces.inquiry_repository import WebsiteInquiryRepository


class SubscribeNewsletterUseCase:
    """Persist newsletter subscription via repository abstraction."""

    def __init__(self, repository: WebsiteInquiryRepository) -> None:
        self._repository = repository

    async def execute(self, command: SubscribeNewsletterCommand) -> NewsletterSubscription:
        subscription = NewsletterSubscription(
            email=command.email.strip().lower(),
            subscribed_at=datetime.now(UTC),
        )
        return await self._repository.save_newsletter(subscription)
