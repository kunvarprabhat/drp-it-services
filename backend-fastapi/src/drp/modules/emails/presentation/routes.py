"""FastAPI routes for Dynamic Email Template & Recipient Management."""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import secrets
from collections.abc import AsyncGenerator
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Header, Query, Response, UploadFile, status

from drp.core.config import settings
from drp.core.exceptions import (
    AppError,
    ConflictError,
    DomainError,
    ForbiddenError,
    NotFoundError,
)
from drp.core.sensitive_data import encrypt_sensitive_value
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    SqlAlchemyAuditRepository,
)
from drp.modules.audit.presentation.dependencies import _in_memory_audit_repo
from drp.modules.auth.presentation.dependencies import (
    get_current_principal,
    require_branch_access,
    require_permissions,
)
from drp.modules.emails.application.services.csv_io import (
    export_contacts_csv,
    is_valid_email,
    normalize_email,
    parse_contacts_csv,
)
from drp.modules.emails.application.services.email_sender import (
    EmailSenderBackend,
    MockEmailSender,
)
from drp.modules.emails.application.services.event_template_map import EVENT_TEMPLATE_MAP
from drp.modules.emails.application.services.queue_worker import (
    process_pending_deliveries,
)
from drp.modules.emails.application.services.smtp_adapter import build_provider_adapter
from drp.modules.emails.application.services.template_renderer import render_email
from drp.modules.emails.application.services.variable_registry import (
    get_allowed_variables,
    get_sample_context,
)
from drp.modules.emails.application.services.xlsx_io import (
    export_contacts_xlsx,
    parse_contacts_xlsx,
)
from drp.modules.emails.domain.entities.email_entities import (
    ContactStatus,
    DeliveryStatus,
    EmailBrandSettings,
    EmailCategory,
    EmailContact,
    EmailContactGroup,
    EmailContactPreference,
    EmailContactTag,
    EmailDelivery,
    EmailEventMapping,
    EmailProvider,
    EmailSegment,
    EmailSuppression,
    EmailTemplate,
    EmailTemplateVersion,
    EmailUnsubscribeToken,
    MarketingConsentStatus,
    ProviderType,
    SuppressionType,
    TemplateStatus,
)
from drp.modules.emails.infrastructure.repositories.email_repository import (
    InMemoryEmailRepository,
    SqlAlchemyEmailRepository,
)
from drp.modules.emails.infrastructure.seed.email_seed import seed_email_defaults
from drp.modules.emails.presentation.schemas import (
    BrandSettingsResponse,
    BrandSettingsSchema,
    CategoryCreateRequest,
    CategoryResponse,
    ComposePreviewRequest,
    ComposeQueueRequest,
    ConsentResponse,
    ConsentUpdateRequest,
    ContactCreateRequest,
    ContactResponse,
    ContactTagsUpdateRequest,
    ContactUpdateRequest,
    DeliveryResponse,
    EventMappingUpdateRequest,
    GroupCreateRequest,
    GroupMembersRequest,
    GroupResponse,
    GroupUpdateRequest,
    ProviderCreateRequest,
    ProviderCredentialUpdateRequest,
    ProviderResponse,
    ProviderUpdateRequest,
    SegmentCreateRequest,
    SegmentEstimateRequest,
    SegmentResponse,
    SuppressionCreateRequest,
    SuppressionResponse,
    TagCreateRequest,
    TagResponse,
    TemplateCreateRequest,
    TemplatePreviewRequest,
    TemplatePreviewResponse,
    TemplateResponse,
    TemplateUpdateRequest,
    TemplateVersionResponse,
    TestEmailRequest,
    UnsubscribeRequest,
    VariableDefResponse,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.modules.employees.presentation.dependencies import get_employee_repository
from drp.modules.organization.domain.branch_context import BranchContext
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork
from drp.shared.middleware.rate_limit import rate_limit
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

_in_memory_email_repo = InMemoryEmailRepository()
_mock_sender = MockEmailSender()

_ALLOWED_SEGMENT_FILTERS = frozenset(
    {"contact_type", "status", "group_id", "tag_id", "search"}
)


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or f"item-{uuid4().hex[:6]}"


async def get_email_uow() -> AsyncGenerator[UnitOfWork, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        yield InMemoryUnitOfWork()
        return
    async with session_factory() as session:
        yield SqlAlchemyUnitOfWork(session)


def get_email_repo(uow: UnitOfWork = Depends(get_email_uow)):
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyEmailRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_email_repo


def get_email_audit(uow: UnitOfWork = Depends(get_email_uow)) -> AuditService:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return AuditService(SqlAlchemyAuditRepository(uow.session))
    return AuditService(_in_memory_audit_repo)


class EmailProviderNotConfiguredError(AppError):
    status_code = 503
    error_code = "EMAIL_PROVIDER_NOT_CONFIGURED"


async def get_email_sender(repo=Depends(get_email_repo)) -> EmailSenderBackend:
    """Resolve active SMTP adapter in production; allow MockEmailSender only in dev/test."""
    if settings.is_production:
        providers = await repo.list_providers()
        active = next((p for p in providers if p.is_default and p.is_active), None)
        if active is None:
            raise EmailProviderNotConfiguredError(
                "No active default email provider is configured."
            )
        if not active.smtp_host or not active.from_email:
            raise EmailProviderNotConfiguredError(
                "Active email provider configuration is incomplete."
            )
        return build_provider_adapter(active)
    return _mock_sender


def _validate_segment_filters(filters: dict[str, Any]) -> dict[str, Any]:
    unknown = sorted(set(filters.keys()) - _ALLOWED_SEGMENT_FILTERS)
    if unknown:
        raise DomainError(f"Unsupported segment filter field(s): {', '.join(unknown)}.")
    return filters


def issue_unsubscribe_token(contact_id: UUID) -> tuple[str, EmailUnsubscribeToken]:
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = datetime.now(UTC)
    return raw_token, EmailUnsubscribeToken(
        id=uuid4(),
        contact_id=contact_id,
        token_hash=token_hash,
        expires_at=now + timedelta(days=30),
        used_at=None,
        created_at=now,
    )


email_router = APIRouter(prefix="/email", tags=["Email Management"])


# --- Brand Settings & Categories & Variables ---


@email_router.get(
    "/brand-settings",
    response_model=ApiResponse[BrandSettingsResponse],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def get_brand_settings(repo=Depends(get_email_repo)) -> ApiResponse[BrandSettingsResponse]:
    brand = await repo.get_brand_settings()
    return ApiResponse(data=BrandSettingsResponse.model_validate(brand))


@email_router.put(
    "/brand-settings",
    response_model=ApiResponse[BrandSettingsResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_brand_settings(
    payload: BrandSettingsSchema,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[BrandSettingsResponse]:
    current = await repo.get_brand_settings()
    updated = EmailBrandSettings(
        id=current.id,
        company_name=payload.company_name.strip(),
        logo_url=payload.logo_url,
        primary_color=payload.primary_color,
        secondary_color=payload.secondary_color,
        background_color=payload.background_color,
        default_font=payload.default_font,
        footer_text=payload.footer_text,
        website_url=payload.website_url,
        support_email=payload.support_email,
        support_phone=payload.support_phone,
        social_links=payload.social_links,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_brand_settings(updated)
        await audit.record(
            action="email.brand_updated",
            resource_type="email_brand_settings",
            resource_id=saved.id,
            after_data={"company_name": saved.company_name, "primary_color": saved.primary_color},
        )
        await uow.commit()
    return ApiResponse(data=BrandSettingsResponse.model_validate(saved))


@email_router.get(
    "/categories",
    response_model=ApiResponse[list[CategoryResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_categories(repo=Depends(get_email_repo)) -> ApiResponse[list[CategoryResponse]]:
    items = await repo.list_categories()
    return ApiResponse(data=[CategoryResponse.model_validate(c) for c in items])


@email_router.post(
    "/categories",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[CategoryResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_category(
    payload: CategoryCreateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[CategoryResponse]:
    slug = _slugify(payload.slug or payload.name)
    existing = await repo.list_categories()
    if any(c.slug == slug for c in existing):
        raise ConflictError(f"Email category '{slug}' already exists.")
    cat = EmailCategory(
        id=uuid4(),
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        is_system=False,
        created_at=datetime.now(UTC),
    )
    async with uow:
        saved = await repo.save_category(cat)
        await uow.commit()
    return ApiResponse(data=CategoryResponse.model_validate(saved))


@email_router.get(
    "/variables",
    response_model=ApiResponse[list[VariableDefResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_variables(
    category: str = Query(default="general", max_length=80),
) -> ApiResponse[list[VariableDefResponse]]:
    items = [
        VariableDefResponse(
            name=v.name,
            description=v.description,
            example=v.example,
            categories=list(v.categories),
        )
        for v in get_allowed_variables(category)
    ]
    return ApiResponse(data=items)


@email_router.post(
    "/seed-defaults",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def trigger_seed_email_defaults(
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[dict[str, int]]:
    """Idempotently seed inactive Gmail provider, categories, and 30 system templates."""
    counts = await seed_email_defaults(repo, uow)
    async with uow:
        await audit.record(
            action="email.defaults_seeded",
            resource_type="email_template",
            after_data=counts,
        )
        await uow.commit()
    return ApiResponse(data=counts)


@email_router.get(
    "/event-mappings",
    response_model=ApiResponse[list[dict[str, Any]]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_event_mappings(
    repo=Depends(get_email_repo),
) -> ApiResponse[list[dict[str, Any]]]:
    """Return default EVENT_TEMPLATE_MAP merged with DB-backed overrides."""
    overrides = {m.event_name: m for m in await repo.list_event_mappings()}
    items: list[dict[str, Any]] = []
    for event_name, default_slug in sorted(EVENT_TEMPLATE_MAP.items()):
        ov = overrides.get(event_name)
        items.append(
            {
                "event": event_name,
                "default_slug": default_slug,
                "template_slug": ov.template_slug if ov else default_slug,
                "template_id": str(ov.template_id) if (ov and ov.template_id) else None,
                "is_enabled": ov.is_enabled if ov else True,
                "is_overridden": ov is not None,
            }
        )
    return ApiResponse(data=items)


@email_router.put(
    "/event-mappings/{event_name}",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def upsert_event_mapping(
    event_name: str,
    payload: EventMappingUpdateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[dict[str, Any]]:
    norm_event = event_name.strip().lower()
    if norm_event not in EVENT_TEMPLATE_MAP:
        raise DomainError(f"Unknown ERP email event '{norm_event}'.")
    tpl = await repo.get_template(payload.template_id)
    if tpl is None:
        raise NotFoundError("Selected template not found.")
    if payload.is_enabled and tpl.status != TemplateStatus.PUBLISHED:
        raise DomainError("Enabled event mappings must reference a published template.")
    now = datetime.now(UTC)
    mapping = EmailEventMapping(
        id=uuid4(),
        event_name=norm_event,
        template_id=tpl.id,
        template_slug=tpl.slug,
        is_enabled=payload.is_enabled,
        updated_at=now,
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_event_mapping(mapping)
        await audit.record(
            action="email.event_mapping_updated",
            resource_type="email_event_mapping",
            resource_id=saved.id,
            after_data={
                "event_name": saved.event_name,
                "template_slug": saved.template_slug,
                "is_enabled": saved.is_enabled,
            },
        )
        await uow.commit()
    return ApiResponse(
        data={
            "event": saved.event_name,
            "default_slug": EVENT_TEMPLATE_MAP[norm_event],
            "template_slug": saved.template_slug,
            "template_id": str(saved.template_id),
            "is_enabled": saved.is_enabled,
            "is_overridden": True,
        }
    )


@email_router.delete(
    "/event-mappings/{event_name}",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def reset_event_mapping(
    event_name: str,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[dict[str, Any]]:
    norm_event = event_name.strip().lower()
    if norm_event not in EVENT_TEMPLATE_MAP:
        raise DomainError(f"Unknown ERP email event '{norm_event}'.")
    async with uow:
        await repo.delete_event_mapping(norm_event)
        await audit.record(
            action="email.event_mapping_reset",
            resource_type="email_event_mapping",
            after_data={"event_name": norm_event},
        )
        await uow.commit()
    return ApiResponse(
        data={
            "event": norm_event,
            "default_slug": EVENT_TEMPLATE_MAP[norm_event],
            "template_slug": EVENT_TEMPLATE_MAP[norm_event],
            "is_enabled": True,
            "is_overridden": False,
        }
    )


# --- Templates & Versioning ---


@email_router.get(
    "/templates",
    response_model=ApiResponse[list[TemplateResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_templates(
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=80),
    tpl_status: TemplateStatus | None = Query(default=None, alias="status"),
    repo=Depends(get_email_repo),
) -> ApiResponse[list[TemplateResponse]]:
    items = await repo.list_templates(search=search, category=category, status=tpl_status)
    return ApiResponse(data=[TemplateResponse.model_validate(t) for t in items])


@email_router.post(
    "/templates",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_template(
    payload: TemplateCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[TemplateResponse]:
    slug = _slugify(payload.slug or payload.name)
    if await repo.get_template_by_slug(slug) is not None:
        raise ConflictError(f"Email template with slug '{slug}' already exists.")
    brand = await repo.get_brand_settings()
    _sub, rendered_html, plain_text = render_email(
        category=payload.category,
        subject=payload.subject,
        preheader=payload.preheader,
        blocks=payload.builder_content_json,
        brand=brand,
        brand_overrides=payload.brand_overrides,
        validate_vars=True,
    )
    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    tpl = EmailTemplate(
        id=uuid4(),
        name=payload.name.strip(),
        slug=slug,
        category=payload.category.strip().lower(),
        subject=payload.subject.strip(),
        preheader=payload.preheader,
        description=payload.description,
        builder_content_json=payload.builder_content_json,
        rendered_html=rendered_html,
        plain_text=plain_text,
        status=TemplateStatus.DRAFT,
        is_system_template=False,
        current_version=0,
        brand_overrides=payload.brand_overrides,
        published_subject=None,
        published_html=None,
        published_plain_text=None,
        published_builder_json=None,
        published_at=None,
        created_at=now,
        updated_at=now,
        created_by=uid,
        updated_by=uid,
    )
    async with uow:
        saved = await repo.save_template(tpl)
        await audit.record(
            action="email.template_created",
            resource_type="email_template",
            resource_id=saved.id,
            after_data={"slug": saved.slug, "category": saved.category},
        )
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.get(
    "/templates/{template_id}",
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def get_template(
    template_id: UUID, repo=Depends(get_email_repo)
) -> ApiResponse[TemplateResponse]:
    tpl = await repo.get_template(template_id)
    if tpl is None:
        raise NotFoundError("Email template not found.")
    return ApiResponse(data=TemplateResponse.model_validate(tpl))


@email_router.patch(
    "/templates/{template_id}",
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_template(
    template_id: UUID,
    payload: TemplateUpdateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[TemplateResponse]:
    existing = await repo.get_template(template_id)
    if existing is None:
        raise NotFoundError("Email template not found.")
    brand = await repo.get_brand_settings()
    category = (payload.category or existing.category).strip().lower()
    subject = (payload.subject or existing.subject).strip()
    preheader = payload.preheader if payload.preheader is not None else existing.preheader
    blocks = (
        payload.builder_content_json
        if payload.builder_content_json is not None
        else existing.builder_content_json
    )
    overrides = (
        payload.brand_overrides
        if payload.brand_overrides is not None
        else existing.brand_overrides
    )
    _sub, rendered_html, plain_text = render_email(
        category=category,
        subject=subject,
        preheader=preheader,
        blocks=blocks,
        brand=brand,
        brand_overrides=overrides,
        validate_vars=True,
    )
    updated = replace(
        existing,
        name=payload.name.strip() if payload.name else existing.name,
        category=category,
        subject=subject,
        preheader=preheader,
        description=(
            payload.description if payload.description is not None else existing.description
        ),
        builder_content_json=blocks,
        rendered_html=rendered_html,
        plain_text=plain_text,
        brand_overrides=overrides,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_template(updated)
        await audit.record(
            action="email.template_updated",
            resource_type="email_template",
            resource_id=saved.id,
            after_data={"subject": saved.subject, "status": saved.status.value},
        )
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.post(
    "/templates/{template_id}/duplicate",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def duplicate_template(
    template_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[TemplateResponse]:
    existing = await repo.get_template(template_id)
    if existing is None:
        raise NotFoundError("Email template not found.")
    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    dup = replace(
        existing,
        id=uuid4(),
        name=f"{existing.name} (Copy)",
        slug=f"{existing.slug}-copy-{uuid4().hex[:6]}",
        status=TemplateStatus.DRAFT,
        is_system_template=False,
        current_version=0,
        published_subject=None,
        published_html=None,
        published_plain_text=None,
        published_builder_json=None,
        published_at=None,
        created_at=now,
        updated_at=now,
        created_by=uid,
        updated_by=uid,
    )
    async with uow:
        saved = await repo.save_template(dup)
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.post(
    "/templates/{template_id}/archive",
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def archive_template(
    template_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[TemplateResponse]:
    existing = await repo.get_template(template_id)
    if existing is None:
        raise NotFoundError("Email template not found.")
    if existing.is_system_template:
        raise DomainError("System templates cannot be archived or deleted.")
    updated = replace(
        existing,
        status=TemplateStatus.ARCHIVED,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_template(updated)
        await audit.record(
            action="email.template_archived",
            resource_type="email_template",
            resource_id=saved.id,
        )
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.post(
    "/templates/{template_id}/publish",
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def publish_template(
    template_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[TemplateResponse]:
    existing = await repo.get_template(template_id)
    if existing is None:
        raise NotFoundError("Email template not found.")
    brand = await repo.get_brand_settings()
    _sub, rendered_html, plain_text = render_email(
        category=existing.category,
        subject=existing.subject,
        preheader=existing.preheader,
        blocks=existing.builder_content_json,
        brand=brand,
        brand_overrides=existing.brand_overrides,
        validate_vars=True,
    )
    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    next_version = existing.current_version + 1
    version = EmailTemplateVersion(
        id=uuid4(),
        template_id=existing.id,
        version_number=next_version,
        builder_content_json=existing.builder_content_json,
        rendered_html=rendered_html,
        plain_text=plain_text,
        subject=existing.subject,
        created_at=now,
        created_by=uid,
    )
    updated = replace(
        existing,
        status=TemplateStatus.PUBLISHED,
        current_version=next_version,
        rendered_html=rendered_html,
        plain_text=plain_text,
        published_subject=existing.subject,
        published_html=rendered_html,
        published_plain_text=plain_text,
        published_builder_json=existing.builder_content_json,
        published_at=now,
        updated_at=now,
        updated_by=uid,
    )
    async with uow:
        await repo.save_version(version)
        saved = await repo.save_template(updated)
        await audit.record(
            action="email.template_published",
            resource_type="email_template",
            resource_id=saved.id,
            after_data={"version": next_version, "subject": saved.subject},
        )
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.get(
    "/templates/{template_id}/versions",
    response_model=ApiResponse[list[TemplateVersionResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_template_versions(
    template_id: UUID, repo=Depends(get_email_repo)
) -> ApiResponse[list[TemplateVersionResponse]]:
    if await repo.get_template(template_id) is None:
        raise NotFoundError("Email template not found.")
    versions = await repo.list_versions(template_id)
    return ApiResponse(data=[TemplateVersionResponse.model_validate(v) for v in versions])


@email_router.post(
    "/templates/{template_id}/versions/{version_id}/restore",
    response_model=ApiResponse[TemplateResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def restore_template_version(
    template_id: UUID,
    version_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[TemplateResponse]:
    existing = await repo.get_template(template_id)
    if existing is None:
        raise NotFoundError("Email template not found.")
    versions = await repo.list_versions(template_id)
    target = next((v for v in versions if v.id == version_id), None)
    if target is None:
        raise NotFoundError("Template version not found.")

    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    next_version = existing.current_version + 1
    new_ver = EmailTemplateVersion(
        id=uuid4(),
        template_id=existing.id,
        version_number=next_version,
        builder_content_json=target.builder_content_json,
        rendered_html=target.rendered_html,
        plain_text=target.plain_text,
        subject=target.subject,
        created_at=now,
        created_by=uid,
    )
    updated = replace(
        existing,
        subject=target.subject,
        builder_content_json=target.builder_content_json,
        rendered_html=target.rendered_html,
        plain_text=target.plain_text,
        published_subject=target.subject,
        published_html=target.rendered_html,
        published_plain_text=target.plain_text,
        published_builder_json=target.builder_content_json,
        status=TemplateStatus.PUBLISHED,
        current_version=next_version,
        published_at=now,
        updated_at=now,
        updated_by=uid,
    )
    async with uow:
        await repo.save_version(new_ver)
        saved = await repo.save_template(updated)
        await audit.record(
            action="email.template_version_restored",
            resource_type="email_template",
            resource_id=saved.id,
            after_data={
                "restored_from_version": target.version_number,
                "new_version": next_version,
            },
        )
        await uow.commit()
    return ApiResponse(data=TemplateResponse.model_validate(saved))


@email_router.post(
    "/templates/{template_id}/preview",
    response_model=ApiResponse[TemplatePreviewResponse],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def preview_template(
    template_id: UUID,
    payload: TemplatePreviewRequest,
    repo=Depends(get_email_repo),
) -> ApiResponse[TemplatePreviewResponse]:
    tpl = await repo.get_template(template_id)
    if tpl is None:
        raise NotFoundError("Email template not found.")
    brand = await repo.get_brand_settings()
    sample = get_sample_context(tpl.category)
    if payload.context:
        sample.update(payload.context)
    subj, html_body, plain = render_email(
        category=tpl.category,
        subject=tpl.subject,
        preheader=tpl.preheader,
        blocks=tpl.builder_content_json,
        brand=brand,
        brand_overrides=tpl.brand_overrides,
        context=sample,
        validate_vars=True,
    )
    return ApiResponse(
        data=TemplatePreviewResponse(subject=subj, html=html_body, plain_text=plain)
    )


@email_router.post(
    "/templates/{template_id}/test-send",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:send"))],
)
async def test_send_template(
    template_id: UUID,
    payload: TestEmailRequest,
    repo=Depends(get_email_repo),
    sender: EmailSenderBackend = Depends(get_email_sender),
) -> ApiResponse[dict[str, Any]]:
    if not is_valid_email(payload.recipient_email):
        raise DomainError("Invalid recipient email address.")
    tpl = await repo.get_template(template_id)
    if tpl is None:
        raise NotFoundError("Email template not found.")
    brand = await repo.get_brand_settings()
    sample = get_sample_context(tpl.category)
    sample["recipient_email"] = normalize_email(payload.recipient_email)
    if payload.context:
        sample.update(payload.context)
    subj, html_body, plain = render_email(
        category=tpl.category,
        subject=tpl.subject,
        preheader=tpl.preheader,
        blocks=tpl.builder_content_json,
        brand=brand,
        brand_overrides=tpl.brand_overrides,
        context=sample,
        validate_vars=True,
    )
    result = await sender.send(
        to_email=normalize_email(payload.recipient_email),
        subject=f"[TEST] {subj}",
        html_body=html_body,
        text_body=plain,
    )
    return ApiResponse(
        data={
            "success": result.success,
            "provider": result.provider,
            "message_id": result.message_id,
            "recipient": normalize_email(payload.recipient_email),
        }
    )


# --- Internal ERP Recipients (no duplication into EmailContact) ---


@email_router.get(
    "/recipients/internal",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_internal_recipients(
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
) -> ApiResponse[dict[str, Any]]:
    allowed = None if branch_ctx.is_company_wide else (set(branch_ctx.allowed_branch_ids) or None)
    offset = (page - 1) * page_size
    emps = await emp_repo.list_employees(
        offset=offset, limit=page_size, search=search, allowed_branch_ids=allowed
    )
    total = await emp_repo.count_employees(search=search, allowed_branch_ids=allowed)
    items = [
        {
            "source_type": "employee",
            "source_id": str(e.id),
            "name": f"{e.first_name} {e.last_name}".strip(),
            "email": e.work_email or e.personal_email,
            "employee_code": e.employee_code,
            "branch_id": str(e.primary_branch_id),
            "is_active": e.is_active,
        }
        for e in emps
        if e.is_active and (e.work_email or e.personal_email)
    ]
    return ApiResponse(
        data={"items": items, "total": total, "page": page, "page_size": page_size}
    )


# --- External Contact Recipients, Import, Export ---


@email_router.get(
    "/recipients/export",
    dependencies=[Depends(require_permissions("emails:export"))],
)
async def export_recipients_csv(
    search: str | None = Query(default=None, max_length=120),
    contact_type: str | None = Query(default=None, max_length=40),
    export_format: str = Query(default="csv", alias="format", pattern="^(csv|xlsx)$"),
    repo=Depends(get_email_repo),
    audit: AuditService = Depends(get_email_audit),
    uow: UnitOfWork = Depends(get_email_uow),
) -> Response:
    contacts, _total = await repo.list_contacts(
        search=search, contact_type=contact_type, offset=0, limit=5000
    )
    rows = [
        {
            "id": str(c.id),
            "first_name": c.first_name,
            "last_name": c.last_name or "",
            "email": c.email,
            "mobile": c.mobile or "",
            "company_name": c.company_name or "",
            "contact_type": c.contact_type,
            "source": c.source,
            "status": c.status.value,
        }
        for c in contacts
    ]
    async with uow:
        await audit.record(
            action="email.recipients_exported",
            resource_type="email_contact",
            after_data={"count": len(contacts), "format": export_format},
        )
        await uow.commit()
    if export_format == "xlsx":
        xlsx_bytes = export_contacts_xlsx(rows)
        return Response(
            content=xlsx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": 'attachment; filename="email_recipients.xlsx"',
                "X-Content-Type-Options": "nosniff",
            },
        )
    csv_data = export_contacts_csv(rows)
    return Response(
        content=csv_data,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="email_recipients.csv"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@email_router.post(
    "/recipients/import/preview",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def preview_import_recipients_csv(
    file: UploadFile = File(...),
    repo=Depends(get_email_repo),
) -> ApiResponse[dict[str, Any]]:
    content = await file.read()
    is_xlsx = (file.filename or "").lower().endswith(".xlsx")
    try:
        valid_rows, invalid_rows = (
            parse_contacts_xlsx(content) if is_xlsx else parse_contacts_csv(content)
        )
    except ValueError as exc:
        raise DomainError(str(exc)) from exc

    duplicates: list[str] = []
    seen_in_file: set[str] = set()
    for row in valid_rows:
        email = row["email"]
        if email in seen_in_file or await repo.get_contact_by_email(email) is not None:
            duplicates.append(email)
        seen_in_file.add(email)

    return ApiResponse(
        data={
            "total_rows": len(valid_rows) + len(invalid_rows),
            "valid_rows": len(valid_rows),
            "duplicate_rows": len(duplicates),
            "failed_rows": len(invalid_rows),
            "sample_rows": valid_rows[:10],
            "invalid_details": invalid_rows[:50],
            "duplicate_emails": duplicates[:50],
        }
    )


@email_router.post(
    "/recipients/import",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def import_recipients_csv(
    file: UploadFile = File(...),
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[dict[str, Any]]:
    content = await file.read()
    is_xlsx = (file.filename or "").lower().endswith(".xlsx")
    try:
        valid_rows, invalid_rows = (
            parse_contacts_xlsx(content) if is_xlsx else parse_contacts_csv(content)
        )
    except ValueError as exc:
        raise DomainError(str(exc)) from exc

    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    imported = 0
    duplicates = 0
    async with uow:
        for row in valid_rows:
            if await repo.get_contact_by_email(row["email"]) is not None:
                duplicates += 1
                continue
            contact = EmailContact(
                id=uuid4(),
                first_name=row["first_name"],
                last_name=row["last_name"] or None,
                email=row["email"],
                mobile=row["mobile"] or None,
                company_name=row["company_name"] or None,
                contact_type=row["contact_type"],
                source="csv_import",
                source_type=None,
                source_id=None,
                status=ContactStatus.ACTIVE,
                notes=row["notes"] or None,
                created_at=now,
                updated_at=now,
                created_by=uid,
                updated_by=uid,
            )
            await repo.save_contact(contact)
            # Never auto-subscribe imported contacts to marketing emails
            await repo.save_preference(
                EmailContactPreference(
                    id=uuid4(),
                    contact_id=contact.id,
                    marketing_consent_status=MarketingConsentStatus.UNKNOWN,
                    consent_source="csv_import",
                    consent_recorded_at=None,
                    consent_withdrawn_at=None,
                    updated_at=now,
                )
            )
            imported += 1
        summary = {
            "total_rows": len(valid_rows) + len(invalid_rows),
            "valid_rows": len(valid_rows),
            "imported_rows": imported,
            "duplicate_rows": duplicates,
            "failed_rows": len(invalid_rows),
            "invalid_details": invalid_rows[:50],
        }
        await audit.record(
            action="email.recipients_imported",
            resource_type="email_contact",
            after_data={
                "total_rows": summary["total_rows"],
                "imported_rows": imported,
                "duplicate_rows": duplicates,
            },
        )
        await uow.commit()
    return ApiResponse(data=summary)


@email_router.get(
    "/recipients",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_recipients(
    search: str | None = Query(default=None, max_length=120),
    contact_type: str | None = Query(default=None, max_length=40),
    c_status: ContactStatus | None = Query(default=None, alias="status"),
    group_id: UUID | None = Query(default=None),
    tag_id: UUID | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    repo=Depends(get_email_repo),
) -> ApiResponse[dict[str, Any]]:
    offset = (page - 1) * page_size
    items, total = await repo.list_contacts(
        search=search,
        contact_type=contact_type,
        status=c_status,
        group_id=group_id,
        tag_id=tag_id,
        offset=offset,
        limit=page_size,
    )
    return ApiResponse(
        data={
            "items": [ContactResponse.model_validate(c) for c in items],
            "total": total,
            "page": page,
            "page_size": page_size,
        }
    )


@email_router.post(
    "/recipients",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[ContactResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_recipient(
    payload: ContactCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ContactResponse]:
    email = normalize_email(payload.email)
    if not is_valid_email(email):
        raise DomainError("Invalid email address.")
    if await repo.get_contact_by_email(email) is not None:
        raise ConflictError(f"Contact with email '{email}' already exists.")
    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    contact = EmailContact(
        id=uuid4(),
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip() if payload.last_name else None,
        email=email,
        mobile=payload.mobile,
        company_name=payload.company_name,
        contact_type=payload.contact_type,
        source=payload.source,
        source_type=None,
        source_id=None,
        status=ContactStatus.ACTIVE,
        notes=payload.notes,
        created_at=now,
        updated_at=now,
        created_by=uid,
        updated_by=uid,
    )
    async with uow:
        saved = await repo.save_contact(contact)
        await uow.commit()
    return ApiResponse(data=ContactResponse.model_validate(saved))


@email_router.get(
    "/recipients/{contact_id}",
    response_model=ApiResponse[ContactResponse],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def get_recipient(
    contact_id: UUID, repo=Depends(get_email_repo)
) -> ApiResponse[ContactResponse]:
    c = await repo.get_contact(contact_id)
    if c is None:
        raise NotFoundError("Contact not found.")
    return ApiResponse(data=ContactResponse.model_validate(c))


@email_router.patch(
    "/recipients/{contact_id}",
    response_model=ApiResponse[ContactResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_recipient(
    contact_id: UUID,
    payload: ContactUpdateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ContactResponse]:
    existing = await repo.get_contact(contact_id)
    if existing is None:
        raise NotFoundError("Contact not found.")
    email = normalize_email(payload.email) if payload.email else existing.email
    if not is_valid_email(email):
        raise DomainError("Invalid email address.")
    if email != existing.email and await repo.get_contact_by_email(email) is not None:
        raise ConflictError(f"Contact with email '{email}' already exists.")
    updated = replace(
        existing,
        first_name=payload.first_name.strip() if payload.first_name else existing.first_name,
        last_name=payload.last_name if payload.last_name is not None else existing.last_name,
        email=email,
        mobile=payload.mobile if payload.mobile is not None else existing.mobile,
        company_name=(
            payload.company_name if payload.company_name is not None else existing.company_name
        ),
        contact_type=payload.contact_type or existing.contact_type,
        notes=payload.notes if payload.notes is not None else existing.notes,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_contact(updated)
        await uow.commit()
    return ApiResponse(data=ContactResponse.model_validate(saved))


@email_router.post(
    "/recipients/{contact_id}/archive",
    response_model=ApiResponse[ContactResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def archive_recipient(
    contact_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ContactResponse]:
    existing = await repo.get_contact(contact_id)
    if existing is None:
        raise NotFoundError("Contact not found.")
    async with uow:
        saved = await repo.save_contact(
            replace(
                existing,
                status=ContactStatus.ARCHIVED,
                updated_at=datetime.now(UTC),
                updated_by=UUID(principal.user_id),
            )
        )
        await uow.commit()
    return ApiResponse(data=ContactResponse.model_validate(saved))


@email_router.post(
    "/recipients/{contact_id}/restore",
    response_model=ApiResponse[ContactResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def restore_recipient(
    contact_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ContactResponse]:
    existing = await repo.get_contact(contact_id)
    if existing is None:
        raise NotFoundError("Contact not found.")
    async with uow:
        saved = await repo.save_contact(
            replace(
                existing,
                status=ContactStatus.ACTIVE,
                updated_at=datetime.now(UTC),
                updated_by=UUID(principal.user_id),
            )
        )
        await uow.commit()
    return ApiResponse(data=ContactResponse.model_validate(saved))


@email_router.put(
    "/recipients/{contact_id}/consent",
    response_model=ApiResponse[ConsentResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_recipient_consent(
    contact_id: UUID,
    payload: ConsentUpdateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ConsentResponse]:
    if await repo.get_contact(contact_id) is None:
        raise NotFoundError("Contact not found.")
    now = datetime.now(UTC)
    existing = await repo.get_preference(contact_id)
    pref = EmailContactPreference(
        id=existing.id if existing else uuid4(),
        contact_id=contact_id,
        marketing_consent_status=payload.marketing_consent_status,
        consent_source=payload.consent_source,
        consent_recorded_at=(
            now
            if payload.marketing_consent_status == MarketingConsentStatus.SUBSCRIBED
            else (existing.consent_recorded_at if existing else None)
        ),
        consent_withdrawn_at=(
            now
            if payload.marketing_consent_status == MarketingConsentStatus.UNSUBSCRIBED
            else None
        ),
        updated_at=now,
    )
    async with uow:
        saved = await repo.save_preference(pref)
        await uow.commit()
    return ApiResponse(data=ConsentResponse.model_validate(saved))


@email_router.post(
    "/recipients/{contact_id}/tags",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def set_recipient_tags(
    contact_id: UUID,
    payload: ContactTagsUpdateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, Any]]:
    if await repo.get_contact(contact_id) is None:
        raise NotFoundError("Contact not found.")
    async with uow:
        await repo.set_contact_tags(contact_id, payload.tag_ids)
        await uow.commit()
    return ApiResponse(
        data={"contact_id": str(contact_id), "tag_ids": [str(t) for t in payload.tag_ids]}
    )


# --- Groups, Tags, Segments ---


@email_router.get(
    "/groups",
    response_model=ApiResponse[list[GroupResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_groups(repo=Depends(get_email_repo)) -> ApiResponse[list[GroupResponse]]:
    groups = await repo.list_groups()
    return ApiResponse(data=[GroupResponse.model_validate(g) for g in groups])


@email_router.post(
    "/groups",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[GroupResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_group(
    payload: GroupCreateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[GroupResponse]:
    now = datetime.now(UTC)
    grp = EmailContactGroup(
        id=uuid4(),
        name=payload.name.strip(),
        description=payload.description,
        status="active",
        created_at=now,
        updated_at=now,
        member_count=0,
    )
    async with uow:
        saved = await repo.save_group(grp)
        await uow.commit()
    return ApiResponse(data=GroupResponse.model_validate(saved))


@email_router.patch(
    "/groups/{group_id}",
    response_model=ApiResponse[GroupResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_group(
    group_id: UUID,
    payload: GroupUpdateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[GroupResponse]:
    existing = await repo.get_group(group_id)
    if existing is None:
        raise NotFoundError("Group not found.")
    async with uow:
        saved = await repo.save_group(
            replace(
                existing,
                name=payload.name.strip() if payload.name else existing.name,
                description=(
                    payload.description
                    if payload.description is not None
                    else existing.description
                ),
                status=payload.status or existing.status,
                updated_at=datetime.now(UTC),
            )
        )
        await uow.commit()
    return ApiResponse(data=GroupResponse.model_validate(saved))


@email_router.post(
    "/groups/{group_id}/members",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def add_group_members(
    group_id: UUID,
    payload: GroupMembersRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, int]]:
    if await repo.get_group(group_id) is None:
        raise NotFoundError("Group not found.")
    async with uow:
        added = await repo.add_group_members(group_id, payload.contact_ids)
        await uow.commit()
    return ApiResponse(data={"added": added})


@email_router.delete(
    "/groups/{group_id}/members/{contact_id}",
    response_model=ApiResponse[dict[str, bool]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def remove_group_member(
    group_id: UUID,
    contact_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, bool]]:
    async with uow:
        await repo.remove_group_member(group_id, contact_id)
        await uow.commit()
    return ApiResponse(data={"removed": True})


@email_router.get(
    "/tags",
    response_model=ApiResponse[list[TagResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_tags(repo=Depends(get_email_repo)) -> ApiResponse[list[TagResponse]]:
    tags = await repo.list_tags()
    return ApiResponse(data=[TagResponse.model_validate(t) for t in tags])


@email_router.post(
    "/tags",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[TagResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_tag(
    payload: TagCreateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[TagResponse]:
    tag = EmailContactTag(
        id=uuid4(),
        name=payload.name.strip(),
        color=payload.color,
        description=payload.description,
        created_at=datetime.now(UTC),
    )
    async with uow:
        saved = await repo.save_tag(tag)
        await uow.commit()
    return ApiResponse(data=TagResponse.model_validate(saved))


@email_router.get(
    "/segments",
    response_model=ApiResponse[list[SegmentResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_segments(repo=Depends(get_email_repo)) -> ApiResponse[list[SegmentResponse]]:
    items = await repo.list_segments()
    return ApiResponse(data=[SegmentResponse.model_validate(s) for s in items])


@email_router.post(
    "/segments",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[SegmentResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_segment(
    payload: SegmentCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[SegmentResponse]:
    validated = _validate_segment_filters(payload.filters)
    now = datetime.now(UTC)
    seg = EmailSegment(
        id=uuid4(),
        name=payload.name.strip(),
        description=payload.description,
        filters=validated,
        created_at=now,
        updated_at=now,
        created_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_segment(seg)
        await uow.commit()
    return ApiResponse(data=SegmentResponse.model_validate(saved))


@email_router.post(
    "/segments/estimate",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def estimate_segment(
    payload: SegmentEstimateRequest,
    repo=Depends(get_email_repo),
) -> ApiResponse[dict[str, int]]:
    f = _validate_segment_filters(payload.filters)
    status_val = ContactStatus(f["status"]) if f.get("status") else ContactStatus.ACTIVE
    group_id = UUID(f["group_id"]) if f.get("group_id") else None
    tag_id = UUID(f["tag_id"]) if f.get("tag_id") else None
    _items, total = await repo.list_contacts(
        search=f.get("search"),
        contact_type=f.get("contact_type"),
        status=status_val,
        group_id=group_id,
        tag_id=tag_id,
        offset=0,
        limit=1,
    )
    return ApiResponse(data={"estimated_count": total})


# --- Suppressions, Compose Preview & Public Unsubscribe ---


@email_router.get(
    "/suppressions",
    response_model=ApiResponse[list[SuppressionResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_suppressions(
    repo=Depends(get_email_repo),
) -> ApiResponse[list[SuppressionResponse]]:
    items = await repo.list_suppressions()
    return ApiResponse(data=[SuppressionResponse.model_validate(s) for s in items])


@email_router.post(
    "/suppressions",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[SuppressionResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def add_suppression(
    payload: SuppressionCreateRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[SuppressionResponse]:
    email = normalize_email(payload.email)
    if not is_valid_email(email):
        raise DomainError("Invalid email address.")
    if await repo.get_suppression_by_email(email) is not None:
        raise ConflictError(f"Email '{email}' is already suppressed.")
    sup = EmailSuppression(
        id=uuid4(),
        email=email,
        suppression_type=payload.suppression_type,
        reason=payload.reason,
        source=payload.source,
        created_at=datetime.now(UTC),
    )
    async with uow:
        saved = await repo.save_suppression(sup)
        await uow.commit()
    return ApiResponse(data=SuppressionResponse.model_validate(saved))


@email_router.delete(
    "/suppressions/{suppression_id}",
    response_model=ApiResponse[dict[str, bool]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def remove_suppression(
    suppression_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, bool]]:
    async with uow:
        deleted = await repo.delete_suppression(suppression_id)
        await uow.commit()
    if not deleted:
        raise NotFoundError("Suppression record not found.")
    return ApiResponse(data={"deleted": True})


@email_router.post(
    "/compose/preview-recipients",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[Depends(require_permissions("emails:send"))],
)
async def compose_preview_recipients(
    payload: ComposePreviewRequest,
    repo=Depends(get_email_repo),
) -> ApiResponse[dict[str, int]]:
    seen: set[str] = set()
    invalid_count = 0
    suppressed_count = 0
    excluded_consent_count = 0
    eligible_count = 0

    candidates: list[tuple[str, UUID | None]] = [(e, None) for e in payload.emails]
    for cid in payload.contact_ids:
        c = await repo.get_contact(cid)
        if c is not None and c.status == ContactStatus.ACTIVE:
            candidates.append((c.email, c.id))
    for gid in payload.group_ids:
        for cid in await repo.get_group_member_ids(gid):
            c = await repo.get_contact(cid)
            if c is not None and c.status == ContactStatus.ACTIVE:
                candidates.append((c.email, c.id))

    for raw_email, cid in candidates:
        norm = normalize_email(raw_email)
        if not is_valid_email(norm):
            invalid_count += 1
            continue
        if norm in seen:
            continue
        seen.add(norm)
        if await repo.get_suppression_by_email(norm) is not None:
            suppressed_count += 1
            continue
        if payload.is_marketing and cid is not None:
            pref = await repo.get_preference(cid)
            if (
                pref is None
                or pref.marketing_consent_status != MarketingConsentStatus.SUBSCRIBED
            ):
                excluded_consent_count += 1
                continue
        eligible_count += 1

    return ApiResponse(
        data={
            "selected_unique": len(seen),
            "eligible": eligible_count,
            "excluded_consent": excluded_consent_count,
            "suppressed": suppressed_count,
            "invalid": invalid_count,
        }
    )


@email_router.post(
    "/public/unsubscribe",
    response_model=ApiResponse[dict[str, bool]],
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
)
async def public_unsubscribe(
    payload: UnsubscribeRequest,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, bool]]:
    """Unauthenticated, rate-limited marketing unsubscribe via hashed opaque token."""
    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    tok = await repo.get_unsubscribe_token(token_hash)
    if tok is None or tok.expires_at < datetime.now(UTC):
        raise DomainError("Invalid or expired unsubscribe token.")
    contact = await repo.get_contact(tok.contact_id)
    if contact is None:
        raise NotFoundError("Contact not found.")

    now = datetime.now(UTC)
    existing = await repo.get_preference(contact.id)
    pref = EmailContactPreference(
        id=existing.id if existing else uuid4(),
        contact_id=contact.id,
        marketing_consent_status=MarketingConsentStatus.UNSUBSCRIBED,
        consent_source="unsubscribe_link",
        consent_recorded_at=existing.consent_recorded_at if existing else None,
        consent_withdrawn_at=now,
        updated_at=now,
    )
    async with uow:
        await repo.save_preference(pref)
        if await repo.get_suppression_by_email(contact.email) is None:
            await repo.save_suppression(
                EmailSuppression(
                    id=uuid4(),
                    email=contact.email,
                    suppression_type=SuppressionType.UNSUBSCRIBE,
                    reason="Marketing unsubscribe via token link",
                    source="public_unsubscribe",
                    created_at=now,
                )
            )
        await uow.commit()
    return ApiResponse(data={"unsubscribed": True})


def _to_provider_resp(p: EmailProvider) -> ProviderResponse:
    return ProviderResponse(
        id=p.id,
        name=p.name,
        provider_type=p.provider_type.value,
        smtp_host=p.smtp_host,
        smtp_port=p.smtp_port,
        encryption_mode=p.encryption_mode,
        username=p.username,
        has_credentials=bool(p.password_encrypted),
        from_email=p.from_email,
        from_name=p.from_name,
        reply_to=p.reply_to,
        timeout_seconds=p.timeout_seconds,
        daily_limit=p.daily_limit,
        hourly_limit=p.hourly_limit,
        is_active=p.is_active,
        is_default=p.is_default,
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


# --- Dynamic Email Providers (encrypted credentials, never returned) ---


@email_router.get(
    "/providers",
    response_model=ApiResponse[list[ProviderResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_providers(repo=Depends(get_email_repo)) -> ApiResponse[list[ProviderResponse]]:
    items = await repo.list_providers()
    return ApiResponse(data=[_to_provider_resp(p) for p in items])


@email_router.post(
    "/providers",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[ProviderResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def create_provider(
    payload: ProviderCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[ProviderResponse]:
    encrypted_pw = encrypt_sensitive_value(payload.password) if payload.password else None
    now = datetime.now(UTC)
    uid = UUID(principal.user_id)
    prov = EmailProvider(
        id=uuid4(),
        name=payload.name.strip(),
        provider_type=ProviderType(payload.provider_type),
        smtp_host=payload.smtp_host.strip(),
        smtp_port=payload.smtp_port,
        encryption_mode=payload.encryption_mode.upper(),
        username=payload.username.strip(),
        password_encrypted=encrypted_pw,
        from_email=normalize_email(payload.from_email),
        from_name=payload.from_name.strip(),
        reply_to=normalize_email(payload.reply_to) if payload.reply_to else None,
        timeout_seconds=payload.timeout_seconds,
        daily_limit=payload.daily_limit,
        hourly_limit=payload.hourly_limit,
        is_active=True,
        is_default=payload.is_default,
        created_at=now,
        updated_at=now,
        created_by=uid,
        updated_by=uid,
    )
    async with uow:
        saved = await repo.save_provider(prov)
        await audit.record(
            action="email.provider_created",
            resource_type="email_provider",
            resource_id=saved.id,
            after_data={"name": saved.name, "provider_type": saved.provider_type.value},
        )
        await uow.commit()
    return ApiResponse(data=_to_provider_resp(saved))


@email_router.patch(
    "/providers/{provider_id}",
    response_model=ApiResponse[ProviderResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_provider(
    provider_id: UUID,
    payload: ProviderUpdateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[ProviderResponse]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    # Omitted credentials preserve existing encrypted secret untouched
    updated = replace(
        existing,
        name=payload.name.strip() if payload.name else existing.name,
        smtp_host=payload.smtp_host.strip() if payload.smtp_host else existing.smtp_host,
        smtp_port=payload.smtp_port if payload.smtp_port is not None else existing.smtp_port,
        encryption_mode=(
            payload.encryption_mode.upper()
            if payload.encryption_mode
            else existing.encryption_mode
        ),
        username=payload.username.strip() if payload.username else existing.username,
        from_email=(
            normalize_email(payload.from_email) if payload.from_email else existing.from_email
        ),
        from_name=payload.from_name.strip() if payload.from_name else existing.from_name,
        reply_to=(
            normalize_email(payload.reply_to)
            if payload.reply_to is not None
            else existing.reply_to
        ),
        timeout_seconds=(
            payload.timeout_seconds
            if payload.timeout_seconds is not None
            else existing.timeout_seconds
        ),
        daily_limit=(
            payload.daily_limit if payload.daily_limit is not None else existing.daily_limit
        ),
        hourly_limit=(
            payload.hourly_limit if payload.hourly_limit is not None else existing.hourly_limit
        ),
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_provider(updated)
        await audit.record(
            action="email.provider_updated",
            resource_type="email_provider",
            resource_id=saved.id,
            after_data={"name": saved.name, "smtp_host": saved.smtp_host},
        )
        await uow.commit()
    return ApiResponse(data=_to_provider_resp(saved))


@email_router.post(
    "/providers/{provider_id}/deactivate",
    response_model=ApiResponse[ProviderResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def deactivate_provider(
    provider_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ProviderResponse]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    if existing.is_default:
        raise DomainError("Cannot deactivate the active default provider.")
    async with uow:
        saved = await repo.save_provider(
            replace(existing, is_active=False, updated_at=datetime.now(UTC))
        )
        await uow.commit()
    return ApiResponse(data=_to_provider_resp(saved))


@email_router.post(
    "/providers/{provider_id}/test-connection",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def test_provider_connection(
    provider_id: UUID,
    repo=Depends(get_email_repo),
) -> ApiResponse[dict[str, Any]]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    adapter = build_provider_adapter(existing)
    res = await adapter.test_connection()
    return ApiResponse(data={"ok": res.ok, "message": res.message})


@email_router.put(
    "/providers/{provider_id}/credentials",
    response_model=ApiResponse[ProviderResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def update_provider_credentials(
    provider_id: UUID,
    payload: ProviderCredentialUpdateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    audit: AuditService = Depends(get_email_audit),
) -> ApiResponse[ProviderResponse]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    encrypted_pw = encrypt_sensitive_value(payload.password)
    updated = replace(
        existing,
        password_encrypted=encrypted_pw,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_provider(updated)
        await audit.record(
            action="email.provider_credentials_updated",
            resource_type="email_provider",
            resource_id=saved.id,
        )
        await uow.commit()
    return ApiResponse(data=_to_provider_resp(saved))


@email_router.post(
    "/providers/{provider_id}/activate",
    response_model=ApiResponse[ProviderResponse],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def activate_provider(
    provider_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[ProviderResponse]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    if not existing.password_encrypted:
        raise DomainError(
            "Configure SMTP credentials before activating this provider."
        )
    async with uow:
        saved = await repo.save_provider(
            replace(existing, is_active=True, is_default=True, updated_at=datetime.now(UTC))
        )
        await uow.commit()
    return ApiResponse(data=_to_provider_resp(saved))


@email_router.delete(
    "/providers/{provider_id}",
    response_model=ApiResponse[dict[str, bool]],
    dependencies=[Depends(require_permissions("emails:manage"))],
)
async def delete_provider(
    provider_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
) -> ApiResponse[dict[str, bool]]:
    existing = await repo.get_provider(provider_id)
    if existing is None:
        raise NotFoundError("Email provider not found.")
    if existing.is_default:
        raise DomainError("Cannot delete the active default provider.")
    async with uow:
        await repo.delete_provider(provider_id)
        await uow.commit()
    return ApiResponse(data={"deleted": True})


# --- Deliveries, Queue (idempotent + version-locked), and Dashboard ---


@email_router.post(
    "/compose/queue",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[DeliveryResponse],
    dependencies=[Depends(require_permissions("emails:send"))],
)
async def compose_queue_email(
    payload: ComposeQueueRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    sender: EmailSenderBackend = Depends(get_email_sender),
) -> ApiResponse[DeliveryResponse]:
    norm_email = normalize_email(payload.recipient_email)
    if not is_valid_email(norm_email):
        raise DomainError("Invalid recipient email address.")

    idem_key = payload.idempotency_key or f"idem-{uuid4().hex}"
    existing = await repo.get_delivery_by_idempotency(idem_key)
    if existing is not None:
        return ApiResponse(data=DeliveryResponse.model_validate(existing))

    tpl = await repo.get_template(payload.template_id)
    if tpl is None or tpl.published_html is None:
        raise DomainError("Selected template has no published version.")

    sup = await repo.get_suppression_by_email(norm_email)
    should_suppress = sup is not None and (
        payload.is_marketing or sup.suppression_type != SuppressionType.UNSUBSCRIBE
    )
    if should_suppress:
        now = datetime.now(UTC)
        suppressed = EmailDelivery(
            id=uuid4(),
            idempotency_key=idem_key,
            template_id=tpl.id,
            template_version_number=tpl.current_version,
            subject_snapshot=tpl.published_subject or tpl.subject,
            recipient_source_type="direct",
            recipient_source_id=None,
            recipient_email=norm_email,
            provider_id=None,
            provider_message_id=None,
            status=DeliveryStatus.SUPPRESSED,
            attempt_count=0,
            error_details="Suppressed recipient excluded.",
            created_at=now,
            updated_at=now,
            created_by=UUID(principal.user_id),
        )
        async with uow:
            saved = await repo.save_delivery(suppressed)
            await uow.commit()
        return ApiResponse(data=DeliveryResponse.model_validate(saved))

    providers = await repo.list_providers()
    active_prov = next((p for p in providers if p.is_default and p.is_active), None)
    brand = await repo.get_brand_settings()
    sample = get_sample_context(tpl.category)
    sample["recipient_email"] = norm_email
    if payload.context:
        sample.update(payload.context)
    subj, html_body, plain = render_email(
        category=tpl.category,
        subject=tpl.published_subject or tpl.subject,
        preheader=tpl.preheader,
        blocks=tpl.published_builder_json or tpl.builder_content_json,
        brand=brand,
        brand_overrides=tpl.brand_overrides,
        context=sample,
        validate_vars=True,
    )
    res = await sender.send(
        to_email=norm_email,
        subject=subj,
        html_body=html_body,
        text_body=plain,
    )
    now = datetime.now(UTC)
    delivery = EmailDelivery(
        id=uuid4(),
        idempotency_key=idem_key,
        template_id=tpl.id,
        template_version_number=tpl.current_version,
        subject_snapshot=subj,
        recipient_source_type="direct",
        recipient_source_id=None,
        recipient_email=norm_email,
        provider_id=active_prov.id if active_prov else None,
        provider_message_id=res.message_id,
        status=DeliveryStatus.SENT if res.success else DeliveryStatus.FAILED,
        attempt_count=1,
        error_details=res.error,
        created_at=now,
        updated_at=now,
        created_by=UUID(principal.user_id),
    )
    async with uow:
        saved = await repo.save_delivery(delivery)
        await uow.commit()
    return ApiResponse(data=DeliveryResponse.model_validate(saved))


@email_router.get(
    "/deliveries",
    response_model=ApiResponse[list[DeliveryResponse]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def list_deliveries(
    limit: int = Query(default=100, ge=1, le=500),
    repo=Depends(get_email_repo),
) -> ApiResponse[list[DeliveryResponse]]:
    items = await repo.list_deliveries(limit=limit)
    return ApiResponse(data=[DeliveryResponse.model_validate(d) for d in items])


@email_router.post(
    "/deliveries/process-queue",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def process_delivery_queue(
    batch_size: int = Query(default=50, ge=1, le=100),
    x_scheduler_secret: str | None = Header(default=None),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    sender: EmailSenderBackend = Depends(get_email_sender),
) -> ApiResponse[dict[str, int]]:
    """Protected scheduled trigger (Vercel Cron / external scheduler) for email queue."""
    configured = (
        os.getenv("EMAIL_QUEUE_CRON_SECRET", "").strip()
        or settings.email_queue_cron_secret.strip()
    )
    if not configured:
        raise EmailProviderNotConfiguredError(
            "EMAIL_QUEUE_CRON_SECRET is not configured."
        )
    if not x_scheduler_secret or not hmac.compare_digest(x_scheduler_secret, configured):
        raise ForbiddenError("Invalid scheduler credentials.")
    summary = await process_pending_deliveries(
        repo=repo,
        uow=uow,
        sender=sender,
        batch_size=batch_size,
    )
    return ApiResponse(data=summary)


@email_router.post(
    "/deliveries/process-queue-now",
    response_model=ApiResponse[dict[str, int]],
    dependencies=[
        Depends(require_permissions("emails:send")),
        Depends(rate_limit(max_requests=10, window_seconds=60)),
    ],
)
async def process_delivery_queue_from_ui(
    batch_size: int = Query(default=50, ge=1, le=100),
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    sender: EmailSenderBackend = Depends(get_email_sender),
) -> ApiResponse[dict[str, int]]:
    """RBAC-protected UI trigger to send currently queued emails immediately."""
    summary = await process_pending_deliveries(
        repo=repo,
        uow=uow,
        sender=sender,
        batch_size=batch_size,
    )
    return ApiResponse(data=summary)


MAX_DELIVERY_ATTEMPTS = 3


@email_router.post(
    "/deliveries/{delivery_id}/retry",
    response_model=ApiResponse[DeliveryResponse],
    dependencies=[Depends(require_permissions("emails:send"))],
)
async def retry_delivery(
    delivery_id: UUID,
    repo=Depends(get_email_repo),
    uow: UnitOfWork = Depends(get_email_uow),
    sender: EmailSenderBackend = Depends(get_email_sender),
) -> ApiResponse[DeliveryResponse]:
    existing = await repo.get_delivery(delivery_id)
    if existing is None:
        raise NotFoundError("Delivery record not found.")
    if existing.status != DeliveryStatus.FAILED:
        raise DomainError("Only failed deliveries can be retried.")
    if existing.attempt_count >= MAX_DELIVERY_ATTEMPTS:
        raise DomainError(f"Maximum retry attempts ({MAX_DELIVERY_ATTEMPTS}) reached.")

    sup = await repo.get_suppression_by_email(existing.recipient_email)
    now = datetime.now(UTC)
    if sup is not None and sup.suppression_type != SuppressionType.UNSUBSCRIBE:
        updated = replace(
            existing,
            status=DeliveryStatus.SUPPRESSED,
            error_details="Recipient suppressed prior to retry.",
            updated_at=now,
        )
    else:
        tpl = (
            await repo.get_template(existing.template_id)
            if existing.template_id is not None
            else None
        )
        html_body = (
            (tpl.published_html or tpl.rendered_html)
            if tpl is not None
            else f"<p>{existing.subject_snapshot}</p>"
        )
        text_body = (
            (tpl.published_plain_text or tpl.plain_text)
            if tpl is not None
            else existing.subject_snapshot
        )
        res = await sender.send(
            to_email=existing.recipient_email,
            subject=existing.subject_snapshot,
            html_body=html_body,
            text_body=text_body,
        )
        updated = replace(
            existing,
            status=DeliveryStatus.SENT if res.success else DeliveryStatus.FAILED,
            provider_message_id=res.message_id,
            attempt_count=existing.attempt_count + 1,
            error_details=res.error,
            updated_at=now,
        )
    async with uow:
        saved = await repo.save_delivery(updated)
        await uow.commit()
    return ApiResponse(data=DeliveryResponse.model_validate(saved))


@email_router.get(
    "/dashboard",
    response_model=ApiResponse[dict[str, Any]],
    dependencies=[Depends(require_permissions("emails:read"))],
)
async def get_email_dashboard(
    repo=Depends(get_email_repo),
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
) -> ApiResponse[dict[str, Any]]:
    providers = await repo.list_providers()
    templates = await repo.list_templates()
    _contacts, contact_total = await repo.list_contacts(offset=0, limit=1)
    groups = await repo.list_groups()
    segments = await repo.list_segments()
    deliveries = await repo.list_deliveries(limit=500)
    suppressions = await repo.list_suppressions()
    internal_total = await emp_repo.count_employees()
    active_prov = next((p for p in providers if p.is_default and p.is_active), None)
    return ApiResponse(
        data={
            "total_providers": len(providers),
            "active_provider": active_prov.name if active_prov else None,
            "total_templates": len(templates),
            "published_templates": sum(
                1 for t in templates if t.status == TemplateStatus.PUBLISHED
            ),
            "total_external_contacts": contact_total,
            "internal_recipient_count": internal_total,
            "total_groups": len(groups),
            "total_segments": len(segments),
            "queued_emails": sum(
                1 for d in deliveries if d.status in {DeliveryStatus.PENDING, DeliveryStatus.QUEUED}
            ),
            "sent_emails": sum(1 for d in deliveries if d.status == DeliveryStatus.SENT),
            "failed_emails": sum(1 for d in deliveries if d.status == DeliveryStatus.FAILED),
            "suppressed_emails": len(suppressions),
        }
    )
