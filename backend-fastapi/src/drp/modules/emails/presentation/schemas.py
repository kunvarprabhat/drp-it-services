"""Pydantic request/response schemas for Dynamic Email Template & Recipient APIs."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from drp.modules.emails.domain.entities.email_entities import (
    ContactStatus,
    MarketingConsentStatus,
    SuppressionType,
    TemplateStatus,
)


class BrandSettingsSchema(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=120)
    logo_url: str | None = Field(default=None, max_length=500)
    primary_color: str = Field(default="#e8533d", max_length=20)
    secondary_color: str = Field(default="#263238", max_length=20)
    background_color: str = Field(default="#f4f5f7", max_length=20)
    default_font: str = Field(default="Arial, Helvetica, sans-serif", max_length=120)
    footer_text: str | None = None
    website_url: str | None = Field(default=None, max_length=500)
    support_email: str | None = Field(default=None, max_length=254)
    support_phone: str | None = Field(default=None, max_length=32)
    social_links: dict[str, str] = Field(default_factory=dict)


class BrandSettingsResponse(BrandSettingsSchema):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    updated_at: datetime


class CategoryCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    slug: str | None = Field(default=None, max_length=80)
    description: str | None = None


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    slug: str
    description: str | None
    is_system: bool
    created_at: datetime


class VariableDefResponse(BaseModel):
    name: str
    description: str
    example: str
    categories: list[str]


class TemplateCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    slug: str | None = Field(default=None, max_length=120)
    category: str = Field(default="general", max_length=80)
    subject: str = Field(..., min_length=1, max_length=255)
    preheader: str | None = Field(default=None, max_length=255)
    description: str | None = None
    builder_content_json: list[dict[str, Any]] = Field(default_factory=list)
    brand_overrides: dict[str, Any] | None = None


class TemplateUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    category: str | None = Field(default=None, max_length=80)
    subject: str | None = Field(default=None, min_length=1, max_length=255)
    preheader: str | None = Field(default=None, max_length=255)
    description: str | None = None
    builder_content_json: list[dict[str, Any]] | None = None
    brand_overrides: dict[str, Any] | None = None


class TemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime


class TemplateVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    template_id: UUID
    version_number: int
    builder_content_json: list[dict[str, Any]]
    rendered_html: str
    plain_text: str
    subject: str
    created_at: datetime
    created_by: UUID | None


class TemplatePreviewRequest(BaseModel):
    context: dict[str, str] | None = None


class TemplatePreviewResponse(BaseModel):
    subject: str
    html: str
    plain_text: str


class TestEmailRequest(BaseModel):
    recipient_email: str = Field(..., min_length=3, max_length=254)
    context: dict[str, str] | None = None


class ContactCreateRequest(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80)
    last_name: str | None = Field(default=None, max_length=80)
    email: str = Field(..., min_length=3, max_length=254)
    mobile: str | None = Field(default=None, max_length=32)
    company_name: str | None = Field(default=None, max_length=120)
    contact_type: str = Field(default="external", max_length=40)
    source: str = Field(default="manual", max_length=60)
    notes: str | None = None


class ContactUpdateRequest(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=80)
    last_name: str | None = Field(default=None, max_length=80)
    email: str | None = Field(default=None, min_length=3, max_length=254)
    mobile: str | None = Field(default=None, max_length=32)
    company_name: str | None = Field(default=None, max_length=120)
    contact_type: str | None = Field(default=None, max_length=40)
    notes: str | None = None


class ContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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


class GroupCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = None


class GroupUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None
    status: str | None = Field(default=None, max_length=24)


class GroupMembersRequest(BaseModel):
    contact_ids: list[UUID] = Field(default_factory=list)


class GroupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: str | None
    status: str
    member_count: int
    created_at: datetime
    updated_at: datetime


class TagCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    color: str = Field(default="#263238", max_length=20)
    description: str | None = None


class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    color: str
    description: str | None
    created_at: datetime


class ContactTagsUpdateRequest(BaseModel):
    tag_ids: list[UUID] = Field(default_factory=list)


class ConsentUpdateRequest(BaseModel):
    marketing_consent_status: MarketingConsentStatus
    consent_source: str | None = Field(default="erp_admin", max_length=80)


class ConsentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    contact_id: UUID
    marketing_consent_status: MarketingConsentStatus
    consent_source: str | None
    consent_recorded_at: datetime | None
    consent_withdrawn_at: datetime | None
    updated_at: datetime


class SuppressionCreateRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    suppression_type: SuppressionType = SuppressionType.MANUAL
    reason: str | None = None
    source: str = Field(default="manual", max_length=80)


class SuppressionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    email: str
    suppression_type: SuppressionType
    reason: str | None
    source: str
    created_at: datetime


class SegmentCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = None
    filters: dict[str, Any] = Field(default_factory=dict)


class SegmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: str | None
    filters: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class SegmentEstimateRequest(BaseModel):
    filters: dict[str, Any] = Field(default_factory=dict)


class ComposePreviewRequest(BaseModel):
    emails: list[str] = Field(default_factory=list)
    contact_ids: list[UUID] = Field(default_factory=list)
    group_ids: list[UUID] = Field(default_factory=list)
    is_marketing: bool = True


class UnsubscribeRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)


class ProviderCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    provider_type: str = Field(default="gmail_smtp", max_length=32)
    smtp_host: str = Field(..., min_length=3, max_length=255)
    smtp_port: int = Field(default=587, ge=1, le=65535)
    encryption_mode: str = Field(default="STARTTLS", max_length=16)
    username: str = Field(..., min_length=1, max_length=254)
    password: str | None = Field(default=None, max_length=256)
    from_email: str = Field(..., min_length=3, max_length=254)
    from_name: str = Field(..., min_length=1, max_length=120)
    reply_to: str | None = Field(default=None, max_length=254)
    timeout_seconds: int = Field(default=15, ge=1, le=120)
    daily_limit: int = Field(default=500, ge=1)
    hourly_limit: int = Field(default=100, ge=1)
    is_default: bool = False


class ProviderCredentialUpdateRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=256)


class ProviderUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    smtp_host: str | None = Field(default=None, min_length=3, max_length=255)
    smtp_port: int | None = Field(default=None, ge=1, le=65535)
    encryption_mode: str | None = Field(default=None, max_length=16)
    username: str | None = Field(default=None, min_length=1, max_length=254)
    from_email: str | None = Field(default=None, min_length=3, max_length=254)
    from_name: str | None = Field(default=None, min_length=1, max_length=120)
    reply_to: str | None = Field(default=None, max_length=254)
    timeout_seconds: int | None = Field(default=None, ge=1, le=120)
    daily_limit: int | None = Field(default=None, ge=1)
    hourly_limit: int | None = Field(default=None, ge=1)


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    provider_type: str
    smtp_host: str
    smtp_port: int
    encryption_mode: str
    username: str
    has_credentials: bool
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


class DeliveryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    idempotency_key: str
    template_id: UUID | None
    template_version_number: int | None
    subject_snapshot: str
    recipient_email: str
    provider_id: UUID | None
    provider_message_id: str | None
    status: str
    attempt_count: int
    error_details: str | None
    created_at: datetime
    updated_at: datetime


class ComposeQueueRequest(BaseModel):
    template_id: UUID
    recipient_email: str = Field(..., min_length=3, max_length=254)
    context: dict[str, str] | None = None
    idempotency_key: str | None = Field(default=None, max_length=128)
    is_marketing: bool = False


class EventMappingUpdateRequest(BaseModel):
    template_id: UUID
    is_enabled: bool = True
