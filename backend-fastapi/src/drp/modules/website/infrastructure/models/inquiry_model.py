from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from drp.shared.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ContactInquiryModel(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """SQLAlchemy ORM model for website inquiries (decoupled from domain entity)."""

    __tablename__ = "website_contact_inquiries"

    reference_id: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(254), index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    company: Mapped[str | None] = mapped_column(String(120), nullable=True)
    service: Mapped[str] = mapped_column(String(120), nullable=False)
    budget: Mapped[str | None] = mapped_column(String(60), nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)


class NewsletterSubscriberModel(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """SQLAlchemy ORM model for newsletter subscribers."""

    __tablename__ = "website_newsletter_subscribers"

    email: Mapped[str] = mapped_column(String(254), unique=True, index=True, nullable=False)
