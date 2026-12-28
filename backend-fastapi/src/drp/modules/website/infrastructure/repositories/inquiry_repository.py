from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.website.domain.entities.inquiry import (
    ContactInquiry,
    NewsletterSubscription,
)
from drp.modules.website.infrastructure.models.inquiry_model import (
    ContactInquiryModel,
    NewsletterSubscriberModel,
)


class InMemoryWebsiteRepository:
    """Stateless/dev repository used when DATABASE_URL is not configured."""

    def __init__(self) -> None:
        self._inquiries: list[ContactInquiry] = []
        self._newsletter: dict[str, NewsletterSubscription] = {}

    async def save_inquiry(self, inquiry: ContactInquiry) -> ContactInquiry:
        self._inquiries.append(inquiry)
        return inquiry

    async def save_newsletter(
        self, subscription: NewsletterSubscription
    ) -> NewsletterSubscription:
        self._newsletter[subscription.email] = subscription
        return subscription


class SqlAlchemyWebsiteRepository:
    """PostgreSQL repository implementation using SQLAlchemy 2.x AsyncSession."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save_inquiry(self, inquiry: ContactInquiry) -> ContactInquiry:
        record = ContactInquiryModel(
            reference_id=inquiry.id,
            name=inquiry.name,
            email=inquiry.email,
            phone=inquiry.phone,
            company=inquiry.company,
            service=inquiry.service,
            budget=inquiry.budget,
            message=inquiry.message,
        )
        self._session.add(record)
        await self._session.flush()
        return ContactInquiry(
            id=record.reference_id,
            name=record.name,
            email=record.email,
            phone=record.phone,
            company=record.company,
            service=record.service,
            budget=record.budget,
            message=record.message,
            created_at=record.created_at,
        )

    async def save_newsletter(
        self, subscription: NewsletterSubscription
    ) -> NewsletterSubscription:
        stmt = (
            pg_insert(NewsletterSubscriberModel)
            .values(email=subscription.email)
            .on_conflict_do_nothing(index_elements=["email"])
        )
        await self._session.execute(stmt)
        existing = await self._session.scalar(
            select(NewsletterSubscriberModel).where(
                NewsletterSubscriberModel.email == subscription.email
            )
        )
        if existing is not None:
            return NewsletterSubscription(
                email=existing.email,
                subscribed_at=existing.created_at,
            )
        return subscription
