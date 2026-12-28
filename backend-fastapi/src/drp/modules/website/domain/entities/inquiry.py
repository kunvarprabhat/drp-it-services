from dataclasses import dataclass
from datetime import UTC, datetime


@dataclass(frozen=True, slots=True)
class ContactInquiry:
    """Pure domain entity for a public website contact/quote inquiry."""

    id: str
    name: str
    email: str
    phone: str | None
    company: str | None
    service: str
    budget: str | None
    message: str
    created_at: datetime

    @classmethod
    def create(
        cls,
        *,
        inquiry_id: str,
        name: str,
        email: str,
        phone: str | None,
        company: str | None,
        service: str,
        budget: str | None,
        message: str,
    ) -> "ContactInquiry":
        return cls(
            id=inquiry_id,
            name=name.strip(),
            email=email.strip().lower(),
            phone=phone.strip() if phone and phone.strip() else None,
            company=company.strip() if company and company.strip() else None,
            service=service.strip() or "General Inquiry",
            budget=budget.strip() if budget and budget.strip() else None,
            message=message.strip(),
            created_at=datetime.now(UTC),
        )


@dataclass(frozen=True, slots=True)
class NewsletterSubscription:
    """Pure domain entity for newsletter subscribers."""

    email: str
    subscribed_at: datetime
