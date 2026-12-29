"""Domain entities for Dynamic Email Template & Recipient Management."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum
from typing import Any
from uuid import UUID


class TemplateStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"
    ARCHIVED = "archived"


class ContactStatus(StrEnum):
    ACTIVE = "active"
    ARCHIVED = "archived"


class MarketingConsentStatus(StrEnum):
    UNKNOWN = "unknown"
    SUBSCRIBED = "subscribed"
    UNSUBSCRIBED = "unsubscribed"


class SuppressionType(StrEnum):
    BOUNCE = "bounce"
    COMPLAINT = "complaint"
    MANUAL = "manual"
    UNSUBSCRIBE = "unsubscribe"


class ProviderType(StrEnum):
    GMAIL_SMTP = "gmail_smtp"
    GENERIC_SMTP = "generic_smtp"


class DeliveryStatus(StrEnum):
    PENDING = "pending"
    QUEUED = "queued"
    SENT = "sent"
    FAILED = "failed"
    BOUNCED = "bounced"
    SUPPRESSED = "suppressed"


@dataclass(frozen=True, slots=True)
class EmailProvider:
    id: UUID
    name: str
    provider_type: ProviderType
    smtp_host: str
    smtp_port: int
    encryption_mode: str
    username: str
    password_encrypted: str | None
    from_email: str
    from_name: str
    reply_to: str | None
    timeout_seconds: int
    daily_limit: int
    hourly_limit: int
    is_active: bool
    is_default: bool
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None = None
    updated_by: UUID | None = None


@dataclass(frozen=True, slots=True)
class EmailDelivery:
    id: UUID
    idempotency_key: str
    template_id: UUID | None
    template_version_number: int | None
    subject_snapshot: str
    recipient_source_type: str | None
    recipient_source_id: UUID | None
    recipient_email: str
    provider_id: UUID | None
    provider_message_id: str | None
    status: DeliveryStatus
    attempt_count: int
    error_details: str | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None = None


@dataclass(frozen=True, slots=True)
class EmailEventMapping:
    id: UUID
    event_name: str
    template_id: UUID | None
    template_slug: str
    is_enabled: bool
    updated_at: datetime
    updated_by: UUID | None = None


@dataclass(frozen=True, slots=True)
class EmailBrandSettings:
    id: UUID
    company_name: str
    logo_url: str | None
    primary_color: str
    secondary_color: str
    background_color: str
    default_font: str
    footer_text: str | None
    website_url: str | None
    support_email: str | None
    support_phone: str | None
    social_links: dict[str, str]
    updated_at: datetime
    updated_by: UUID | None = None


@dataclass(frozen=True, slots=True)
class EmailCategory:
    id: UUID
    name: str
    slug: str
    description: str | None
    is_system: bool
    created_at: datetime


@dataclass(frozen=True, slots=True)
class EmailTemplate:
    id: UUID
    name: str
    slug: str
    category: str
    subject: str
    preheader: str | None
    description: str | None
    builder_content_json: list[dict[str, Any]]
    rendered_html: str
    plain_text: str
    status: TemplateStatus
    is_system_template: bool
    current_version: int
    brand_overrides: dict[str, Any] | None
    published_subject: str | None
    published_html: str | None
    published_plain_text: str | None
    published_builder_json: list[dict[str, Any]] | None
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None


@dataclass(frozen=True, slots=True)
class EmailTemplateVersion:
    id: UUID
    template_id: UUID
    version_number: int
    builder_content_json: list[dict[str, Any]]
    rendered_html: str
    plain_text: str
    subject: str
    created_at: datetime
    created_by: UUID | None


@dataclass(frozen=True, slots=True)
class EmailContact:
    id: UUID
    first_name: str
    last_name: str | None
    email: str
    mobile: str | None
    company_name: str | None
    contact_type: str
    source: str
    source_type: str | None
    source_id: UUID | None
    status: ContactStatus
    notes: str | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None


@dataclass(frozen=True, slots=True)
class EmailContactGroup:
    id: UUID
    name: str
    description: str | None
    status: str
    created_at: datetime
    updated_at: datetime
    member_count: int = 0


@dataclass(frozen=True, slots=True)
class EmailContactTag:
    id: UUID
    name: str
    color: str
    description: str | None
    created_at: datetime


@dataclass(frozen=True, slots=True)
class EmailContactPreference:
    id: UUID
    contact_id: UUID
    marketing_consent_status: MarketingConsentStatus
    consent_source: str | None
    consent_recorded_at: datetime | None
    consent_withdrawn_at: datetime | None
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class EmailSuppression:
    id: UUID
    email: str
    suppression_type: SuppressionType
    reason: str | None
    source: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class EmailSegment:
    id: UUID
    name: str
    description: str | None
    filters: dict[str, Any] = field(default_factory=dict)
    created_at: datetime = field(default_factory=datetime.utcnow)
    updated_at: datetime = field(default_factory=datetime.utcnow)
    created_by: UUID | None = None


@dataclass(frozen=True, slots=True)
class EmailUnsubscribeToken:
    id: UUID
    contact_id: UUID
    token_hash: str
    expires_at: datetime
    used_at: datetime | None
    created_at: datetime
