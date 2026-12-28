from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class SubmitInquiryCommand:
    name: str
    email: str
    phone: str | None
    company: str | None
    service: str
    budget: str | None
    message: str


@dataclass(frozen=True, slots=True)
class InquiryResultDTO:
    id: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class SubscribeNewsletterCommand:
    email: str
