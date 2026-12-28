from typing import Protocol

from drp.modules.website.domain.entities.inquiry import (
    ContactInquiry,
    NewsletterSubscription,
)


class WebsiteInquiryRepository(Protocol):
    """Repository interface for website leads & newsletter persistence."""

    async def save_inquiry(self, inquiry: ContactInquiry) -> ContactInquiry: ...

    async def save_newsletter(
        self, subscription: NewsletterSubscription
    ) -> NewsletterSubscription: ...


class LeadAlertService(Protocol):
    """Notification interface for outgoing lead alerts."""

    async def notify_new_inquiry(self, inquiry: ContactInquiry) -> None: ...
