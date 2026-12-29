"""SQLAlchemy ORM models for Dynamic Email Template & Recipient Management."""

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from drp.shared.database.base import Base, BaseEntityMixin, UUIDPrimaryKeyMixin


class EmailBrandSettingsModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_brand_settings"

    company_name: Mapped[str] = mapped_column(String(120), nullable=False)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    primary_color: Mapped[str] = mapped_column(String(20), nullable=False)
    secondary_color: Mapped[str] = mapped_column(String(20), nullable=False)
    background_color: Mapped[str] = mapped_column(String(20), nullable=False)
    default_font: Mapped[str] = mapped_column(String(120), nullable=False)
    footer_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    website_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    support_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    support_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    social_links: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmailCategoryModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_categories"

    name: Mapped[str] = mapped_column(String(80), nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_system: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailTemplateModel(BaseEntityMixin, Base):
    __tablename__ = "email_templates"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    preheader: Mapped[str | None] = mapped_column(String(255), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    builder_content_json: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    rendered_html: Mapped[str] = mapped_column(Text, default="", nullable=False)
    plain_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(24), index=True, default="draft", nullable=False)
    is_system_template: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    current_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    brand_overrides: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    published_subject: Mapped[str | None] = mapped_column(String(255), nullable=True)
    published_html: Mapped[str | None] = mapped_column(Text, nullable=True)
    published_plain_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    published_builder_json: Mapped[list[dict[str, Any]] | None] = mapped_column(
        JSON, nullable=True
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EmailTemplateVersionModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_template_versions"
    __table_args__ = (
        UniqueConstraint("template_id", "version_number", name="uq_email_tpl_ver_num"),
    )

    template_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_templates.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    builder_content_json: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False)
    rendered_html: Mapped[str] = mapped_column(Text, nullable=False)
    plain_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmailContactModel(BaseEntityMixin, Base):
    __tablename__ = "email_contacts"

    first_name: Mapped[str] = mapped_column(String(80), nullable=False)
    last_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True, nullable=False)
    mobile: Mapped[str | None] = mapped_column(String(32), nullable=True)
    company_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    contact_type: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    source: Mapped[str] = mapped_column(String(60), nullable=False)
    source_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    source_id: Mapped[UUID | None] = mapped_column(nullable=True)
    status: Mapped[str] = mapped_column(String(24), index=True, default="active", nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class EmailContactGroupModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_contact_groups"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(24), default="active", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailContactGroupMemberModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_contact_group_members"
    __table_args__ = (
        UniqueConstraint("group_id", "contact_id", name="uq_email_group_member"),
    )

    group_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contact_groups.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    contact_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contacts.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailContactTagModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_contact_tags"

    name: Mapped[str] = mapped_column(String(60), unique=True, index=True, nullable=False)
    color: Mapped[str] = mapped_column(String(20), default="#263238", nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailContactTagAssignmentModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_contact_tag_assignments"
    __table_args__ = (
        UniqueConstraint("contact_id", "tag_id", name="uq_email_contact_tag"),
    )

    contact_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contacts.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    tag_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contact_tags.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )


class EmailContactPreferenceModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_contact_preferences"

    contact_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contacts.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    marketing_consent_status: Mapped[str] = mapped_column(
        String(24), default="unknown", nullable=False
    )
    newsletter_consent_status: Mapped[str] = mapped_column(
        String(24), default="unknown", nullable=False
    )
    transactional_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    operational_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    consent_source: Mapped[str | None] = mapped_column(String(80), nullable=True)
    consent_recorded_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    consent_withdrawn_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailSuppressionModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_suppressions"

    email: Mapped[str] = mapped_column(String(254), unique=True, index=True, nullable=False)
    suppression_type: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(80), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailSegmentModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_segments"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    filters: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmailUnsubscribeTokenModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_unsubscribe_tokens"

    contact_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_contacts.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), index=True, nullable=False
    )
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailProviderModel(BaseEntityMixin, Base):
    __tablename__ = "email_providers"

    name: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    provider_type: Mapped[str] = mapped_column(String(32), nullable=False)
    smtp_host: Mapped[str] = mapped_column(String(255), nullable=False)
    smtp_port: Mapped[int] = mapped_column(Integer, nullable=False)
    encryption_mode: Mapped[str] = mapped_column(String(16), default="STARTTLS", nullable=False)
    username: Mapped[str] = mapped_column(String(254), nullable=False)
    password_encrypted: Mapped[str | None] = mapped_column(Text, nullable=True)
    from_email: Mapped[str] = mapped_column(String(254), nullable=False)
    from_name: Mapped[str] = mapped_column(String(120), nullable=False)
    reply_to: Mapped[str | None] = mapped_column(String(254), nullable=True)
    timeout_seconds: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    daily_limit: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    hourly_limit: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)


class EmailDeliveryModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_deliveries"

    idempotency_key: Mapped[str] = mapped_column(
        String(128), unique=True, index=True, nullable=False
    )
    template_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_templates.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    template_version_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    subject_snapshot: Mapped[str] = mapped_column(String(255), nullable=False)
    recipient_source_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    recipient_source_id: Mapped[UUID | None] = mapped_column(nullable=True)
    recipient_email: Mapped[str] = mapped_column(String(254), index=True, nullable=False)
    provider_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_providers.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    provider_message_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(24), index=True, default="queued", nullable=False)
    attempt_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    error_details: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmailImportJobModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_import_jobs"

    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(24), index=True, default="pending", nullable=False)
    total_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    imported_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    duplicate_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    failed_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmailImportRowModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_import_rows"

    job_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_import_jobs.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    row_number: Mapped[int] = mapped_column(Integer, nullable=False)
    email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    status: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    raw_data: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)


class EmailCampaignModel(BaseEntityMixin, Base):
    __tablename__ = "email_campaigns"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    subject_snapshot: Mapped[str] = mapped_column(String(255), nullable=False)
    template_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_templates.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    template_version_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_template_versions.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    provider_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_providers.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    channel_type: Mapped[str] = mapped_column(String(24), default="marketing", nullable=False)
    status: Mapped[str] = mapped_column(String(24), index=True, default="draft", nullable=False)
    total_recipients: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    eligible_recipients: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    excluded_recipients: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EmailCampaignRecipientModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_campaign_recipients"
    __table_args__ = (
        UniqueConstraint("campaign_id", "resolved_email", name="uq_email_campaign_recipient"),
    )

    campaign_id: Mapped[UUID] = mapped_column(
        ForeignKey("email_campaigns.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    source_type: Mapped[str] = mapped_column(String(40), nullable=False)
    source_id: Mapped[UUID | None] = mapped_column(nullable=True)
    resolved_email: Mapped[str] = mapped_column(String(254), index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(24), index=True, default="pending", nullable=False)
    exclusion_reason: Mapped[str | None] = mapped_column(String(80), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class EmailEventMappingModel(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "email_event_mappings"

    event_name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    template_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("email_templates.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    template_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_by: Mapped[UUID | None] = mapped_column(nullable=True)
