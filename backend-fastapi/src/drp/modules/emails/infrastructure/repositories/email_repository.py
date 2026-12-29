"""Repositories for Dynamic Email Template & Recipient Management."""

from __future__ import annotations

from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.emails.application.services.csv_io import normalize_email
from drp.modules.emails.application.services.variable_registry import DEFAULT_CATEGORIES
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
from drp.modules.emails.infrastructure.models.email_model import (
    EmailBrandSettingsModel,
    EmailCategoryModel,
    EmailContactGroupMemberModel,
    EmailContactGroupModel,
    EmailContactModel,
    EmailContactPreferenceModel,
    EmailContactTagAssignmentModel,
    EmailContactTagModel,
    EmailDeliveryModel,
    EmailEventMappingModel,
    EmailProviderModel,
    EmailSegmentModel,
    EmailSuppressionModel,
    EmailTemplateModel,
    EmailTemplateVersionModel,
    EmailUnsubscribeTokenModel,
)


def _default_brand() -> EmailBrandSettings:
    return EmailBrandSettings(
        id=uuid4(),
        company_name="DRP IT Services",
        logo_url=None,
        primary_color="#e8533d",
        secondary_color="#263238",
        background_color="#f4f5f7",
        default_font="Arial, Helvetica, sans-serif",
        footer_text="© DRP IT Services. All rights reserved.",
        website_url="https://www.drpits.com",
        support_email="contactdrpits@gmail.com",
        support_phone=None,
        social_links={},
        updated_at=datetime.now(UTC),
    )


def _to_tpl(m: EmailTemplateModel) -> EmailTemplate:
    return EmailTemplate(
        id=m.id,
        name=m.name,
        slug=m.slug,
        category=m.category,
        subject=m.subject,
        preheader=m.preheader,
        description=m.description,
        builder_content_json=list(m.builder_content_json or []),
        rendered_html=m.rendered_html,
        plain_text=m.plain_text,
        status=TemplateStatus(m.status),
        is_system_template=m.is_system_template,
        current_version=m.current_version,
        brand_overrides=m.brand_overrides,
        published_subject=m.published_subject,
        published_html=m.published_html,
        published_plain_text=m.published_plain_text,
        published_builder_json=m.published_builder_json,
        published_at=m.published_at,
        created_at=m.created_at,
        updated_at=m.updated_at,
        created_by=m.created_by,
        updated_by=m.updated_by,
    )


def _to_ver(m: EmailTemplateVersionModel) -> EmailTemplateVersion:
    return EmailTemplateVersion(
        id=m.id,
        template_id=m.template_id,
        version_number=m.version_number,
        builder_content_json=list(m.builder_content_json or []),
        rendered_html=m.rendered_html,
        plain_text=m.plain_text,
        subject=m.subject,
        created_at=m.created_at,
        created_by=m.created_by,
    )


def _to_contact(m: EmailContactModel) -> EmailContact:
    return EmailContact(
        id=m.id,
        first_name=m.first_name,
        last_name=m.last_name,
        email=m.email,
        mobile=m.mobile,
        company_name=m.company_name,
        contact_type=m.contact_type,
        source=m.source,
        source_type=m.source_type,
        source_id=m.source_id,
        status=ContactStatus(m.status),
        notes=m.notes,
        created_at=m.created_at,
        updated_at=m.updated_at,
        created_by=m.created_by,
        updated_by=m.updated_by,
    )


class InMemoryEmailRepository:
    def __init__(self) -> None:
        self._brand: EmailBrandSettings = _default_brand()
        self._categories: dict[str, EmailCategory] = {
            slug: EmailCategory(
                id=uuid4(),
                name=name,
                slug=slug,
                description=desc,
                is_system=True,
                created_at=datetime.now(UTC),
            )
            for name, slug, desc in DEFAULT_CATEGORIES
        }
        self._templates: dict[UUID, EmailTemplate] = {}
        self._versions: list[EmailTemplateVersion] = []
        self._contacts: dict[UUID, EmailContact] = {}
        self._groups: dict[UUID, EmailContactGroup] = {}
        self._group_members: set[tuple[UUID, UUID]] = set()
        self._tags: dict[UUID, EmailContactTag] = {}
        self._contact_tags: set[tuple[UUID, UUID]] = set()
        self._prefs: dict[UUID, EmailContactPreference] = {}
        self._suppressions: dict[str, EmailSuppression] = {}
        self._segments: dict[UUID, EmailSegment] = {}
        self._unsub_tokens: dict[str, EmailUnsubscribeToken] = {}
        self._providers: dict[UUID, EmailProvider] = {}
        self._deliveries: dict[UUID, EmailDelivery] = {}
        self._event_mappings: dict[str, EmailEventMapping] = {}

    # Brand
    async def get_brand_settings(self) -> EmailBrandSettings:
        return self._brand

    async def save_brand_settings(self, brand: EmailBrandSettings) -> EmailBrandSettings:
        self._brand = brand
        return brand

    # Categories
    async def list_categories(self) -> list[EmailCategory]:
        return sorted(self._categories.values(), key=lambda c: c.name.lower())

    async def save_category(self, category: EmailCategory) -> EmailCategory:
        self._categories[category.slug] = category
        return category

    # Templates
    async def list_templates(
        self,
        *,
        search: str | None = None,
        category: str | None = None,
        status: TemplateStatus | None = None,
    ) -> list[EmailTemplate]:
        term = search.strip().lower() if search and search.strip() else None
        out: list[EmailTemplate] = []
        for t in self._templates.values():
            if category and t.category != category:
                continue
            if status and t.status != status:
                continue
            if term and term not in f"{t.name} {t.slug} {t.subject}".lower():
                continue
            out.append(t)
        return sorted(out, key=lambda t: t.updated_at, reverse=True)

    async def get_template(self, template_id: UUID) -> EmailTemplate | None:
        return self._templates.get(template_id)

    async def get_template_by_slug(self, slug: str) -> EmailTemplate | None:
        return next((t for t in self._templates.values() if t.slug == slug), None)

    async def save_template(self, template: EmailTemplate) -> EmailTemplate:
        self._templates[template.id] = template
        return template

    async def list_versions(self, template_id: UUID) -> list[EmailTemplateVersion]:
        return sorted(
            [v for v in self._versions if v.template_id == template_id],
            key=lambda v: v.version_number,
            reverse=True,
        )

    async def save_version(self, version: EmailTemplateVersion) -> EmailTemplateVersion:
        self._versions.append(version)
        return version

    # Contacts
    async def list_contacts(
        self,
        *,
        search: str | None = None,
        contact_type: str | None = None,
        status: ContactStatus | None = None,
        group_id: UUID | None = None,
        tag_id: UUID | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[EmailContact], int]:
        term = search.strip().lower() if search and search.strip() else None
        out: list[EmailContact] = []
        for c in self._contacts.values():
            if contact_type and c.contact_type != contact_type:
                continue
            if status and c.status != status:
                continue
            if group_id and (group_id, c.id) not in self._group_members:
                continue
            if tag_id and (c.id, tag_id) not in self._contact_tags:
                continue
            if term:
                hay = f"{c.first_name} {c.last_name or ''} {c.email} {c.company_name or ''}".lower()
                if term not in hay:
                    continue
            out.append(c)
        out.sort(key=lambda c: c.created_at, reverse=True)
        return out[offset : offset + limit], len(out)

    async def get_contact(self, contact_id: UUID) -> EmailContact | None:
        return self._contacts.get(contact_id)

    async def get_contact_by_email(self, email: str) -> EmailContact | None:
        norm = normalize_email(email)
        return next((c for c in self._contacts.values() if c.email == norm), None)

    async def save_contact(self, contact: EmailContact) -> EmailContact:
        self._contacts[contact.id] = contact
        return contact

    # Groups
    async def list_groups(self) -> list[EmailContactGroup]:
        out: list[EmailContactGroup] = []
        for g in self._groups.values():
            count = sum(1 for gid, _ in self._group_members if gid == g.id)
            out.append(replace(g, member_count=count))
        return sorted(out, key=lambda g: g.name.lower())

    async def get_group(self, group_id: UUID) -> EmailContactGroup | None:
        g = self._groups.get(group_id)
        if g is None:
            return None
        count = sum(1 for gid, _ in self._group_members if gid == g.id)
        return replace(g, member_count=count)

    async def save_group(self, group: EmailContactGroup) -> EmailContactGroup:
        self._groups[group.id] = group
        return group

    async def add_group_members(self, group_id: UUID, contact_ids: list[UUID]) -> int:
        added = 0
        for cid in contact_ids:
            if cid in self._contacts and (group_id, cid) not in self._group_members:
                self._group_members.add((group_id, cid))
                added += 1
        return added

    async def remove_group_member(self, group_id: UUID, contact_id: UUID) -> None:
        self._group_members.discard((group_id, contact_id))

    async def get_group_member_ids(self, group_id: UUID) -> set[UUID]:
        return {cid for gid, cid in self._group_members if gid == group_id}

    # Tags
    async def list_tags(self) -> list[EmailContactTag]:
        return sorted(self._tags.values(), key=lambda t: t.name.lower())

    async def get_tag(self, tag_id: UUID) -> EmailContactTag | None:
        return self._tags.get(tag_id)

    async def save_tag(self, tag: EmailContactTag) -> EmailContactTag:
        self._tags[tag.id] = tag
        return tag

    async def set_contact_tags(self, contact_id: UUID, tag_ids: list[UUID]) -> None:
        self._contact_tags = {(cid, tid) for cid, tid in self._contact_tags if cid != contact_id}
        for tid in tag_ids:
            if tid in self._tags:
                self._contact_tags.add((contact_id, tid))

    async def get_contact_tag_ids(self, contact_id: UUID) -> list[UUID]:
        return [tid for cid, tid in self._contact_tags if cid == contact_id]

    # Preferences & Consent
    async def get_preference(self, contact_id: UUID) -> EmailContactPreference | None:
        return self._prefs.get(contact_id)

    async def save_preference(self, pref: EmailContactPreference) -> EmailContactPreference:
        self._prefs[pref.contact_id] = pref
        return pref

    # Suppressions
    async def list_suppressions(self) -> list[EmailSuppression]:
        return sorted(self._suppressions.values(), key=lambda s: s.created_at, reverse=True)

    async def get_suppression_by_email(self, email: str) -> EmailSuppression | None:
        return self._suppressions.get(normalize_email(email))

    async def save_suppression(self, suppression: EmailSuppression) -> EmailSuppression:
        self._suppressions[normalize_email(suppression.email)] = suppression
        return suppression

    async def delete_suppression(self, suppression_id: UUID) -> bool:
        for key, item in list(self._suppressions.items()):
            if item.id == suppression_id:
                del self._suppressions[key]
                return True
        return False

    # Segments
    async def list_segments(self) -> list[EmailSegment]:
        return sorted(self._segments.values(), key=lambda s: s.name.lower())

    async def save_segment(self, segment: EmailSegment) -> EmailSegment:
        self._segments[segment.id] = segment
        return segment

    # Unsubscribe tokens
    async def save_unsubscribe_token(self, token: EmailUnsubscribeToken) -> EmailUnsubscribeToken:
        self._unsub_tokens[token.token_hash] = token
        return token

    async def get_unsubscribe_token(self, token_hash: str) -> EmailUnsubscribeToken | None:
        return self._unsub_tokens.get(token_hash)

    # Providers
    async def list_providers(self) -> list[EmailProvider]:
        return sorted(self._providers.values(), key=lambda p: p.created_at, reverse=True)

    async def get_provider(self, provider_id: UUID) -> EmailProvider | None:
        return self._providers.get(provider_id)

    async def save_provider(self, provider: EmailProvider) -> EmailProvider:
        if provider.is_default:
            for pid, existing in list(self._providers.items()):
                if pid != provider.id and existing.is_default:
                    self._providers[pid] = replace(existing, is_default=False)
        self._providers[provider.id] = provider
        return provider

    async def delete_provider(self, provider_id: UUID) -> bool:
        return self._providers.pop(provider_id, None) is not None

    # Deliveries
    async def list_deliveries(self, *, limit: int = 100) -> list[EmailDelivery]:
        items = sorted(self._deliveries.values(), key=lambda d: d.created_at, reverse=True)
        return items[:limit]

    async def get_delivery(self, delivery_id: UUID) -> EmailDelivery | None:
        return self._deliveries.get(delivery_id)

    async def get_delivery_by_idempotency(self, key: str) -> EmailDelivery | None:
        return next((d for d in self._deliveries.values() if d.idempotency_key == key), None)

    async def save_delivery(self, delivery: EmailDelivery) -> EmailDelivery:
        self._deliveries[delivery.id] = delivery
        return delivery

    # Event mappings
    async def list_event_mappings(self) -> list[EmailEventMapping]:
        return sorted(self._event_mappings.values(), key=lambda m: m.event_name)

    async def save_event_mapping(self, mapping: EmailEventMapping) -> EmailEventMapping:
        self._event_mappings[mapping.event_name] = mapping
        return mapping

    async def delete_event_mapping(self, event_name: str) -> bool:
        return self._event_mappings.pop(event_name, None) is not None


class SqlAlchemyEmailRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_brand_settings(self) -> EmailBrandSettings:
        row = await self._session.scalar(select(EmailBrandSettingsModel).limit(1))
        if row is None:
            return _default_brand()
        return EmailBrandSettings(
            id=row.id,
            company_name=row.company_name,
            logo_url=row.logo_url,
            primary_color=row.primary_color,
            secondary_color=row.secondary_color,
            background_color=row.background_color,
            default_font=row.default_font,
            footer_text=row.footer_text,
            website_url=row.website_url,
            support_email=row.support_email,
            support_phone=row.support_phone,
            social_links=dict(row.social_links or {}),
            updated_at=row.updated_at,
            updated_by=row.updated_by,
        )

    async def save_brand_settings(self, brand: EmailBrandSettings) -> EmailBrandSettings:
        row = await self._session.scalar(select(EmailBrandSettingsModel).limit(1))
        if row is None:
            row = EmailBrandSettingsModel(
                id=brand.id,
                company_name=brand.company_name,
                logo_url=brand.logo_url,
                primary_color=brand.primary_color,
                secondary_color=brand.secondary_color,
                background_color=brand.background_color,
                default_font=brand.default_font,
                footer_text=brand.footer_text,
                website_url=brand.website_url,
                support_email=brand.support_email,
                support_phone=brand.support_phone,
                social_links=brand.social_links,
                updated_at=brand.updated_at,
                updated_by=brand.updated_by,
            )
            self._session.add(row)
        else:
            row.company_name = brand.company_name
            row.logo_url = brand.logo_url
            row.primary_color = brand.primary_color
            row.secondary_color = brand.secondary_color
            row.background_color = brand.background_color
            row.default_font = brand.default_font
            row.footer_text = brand.footer_text
            row.website_url = brand.website_url
            row.support_email = brand.support_email
            row.support_phone = brand.support_phone
            row.social_links = brand.social_links
            row.updated_at = brand.updated_at
            row.updated_by = brand.updated_by
        await self._session.flush()
        return brand

    async def list_categories(self) -> list[EmailCategory]:
        rows = (
            await self._session.scalars(
                select(EmailCategoryModel).order_by(EmailCategoryModel.name.asc())
            )
        ).all()
        if not rows:
            return [
                EmailCategory(
                    id=uuid4(),
                    name=name,
                    slug=slug,
                    description=desc,
                    is_system=True,
                    created_at=datetime.now(UTC),
                )
                for name, slug, desc in DEFAULT_CATEGORIES
            ]
        return [
            EmailCategory(
                id=r.id,
                name=r.name,
                slug=r.slug,
                description=r.description,
                is_system=r.is_system,
                created_at=r.created_at,
            )
            for r in rows
        ]

    async def save_category(self, category: EmailCategory) -> EmailCategory:
        row = EmailCategoryModel(
            id=category.id,
            name=category.name,
            slug=category.slug,
            description=category.description,
            is_system=category.is_system,
            created_at=category.created_at,
        )
        self._session.add(row)
        await self._session.flush()
        return category

    async def list_templates(
        self,
        *,
        search: str | None = None,
        category: str | None = None,
        status: TemplateStatus | None = None,
    ) -> list[EmailTemplate]:
        stmt = select(EmailTemplateModel)
        if category:
            stmt = stmt.where(EmailTemplateModel.category == category)
        if status:
            stmt = stmt.where(EmailTemplateModel.status == status.value)
        if search and search.strip():
            pat = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    EmailTemplateModel.name.ilike(pat),
                    EmailTemplateModel.slug.ilike(pat),
                    EmailTemplateModel.subject.ilike(pat),
                )
            )
        stmt = stmt.order_by(EmailTemplateModel.updated_at.desc())
        rows = (await self._session.scalars(stmt)).all()
        return [_to_tpl(r) for r in rows]

    async def get_template(self, template_id: UUID) -> EmailTemplate | None:
        row = await self._session.get(EmailTemplateModel, template_id)
        return _to_tpl(row) if row is not None else None

    async def get_template_by_slug(self, slug: str) -> EmailTemplate | None:
        row = await self._session.scalar(
            select(EmailTemplateModel).where(EmailTemplateModel.slug == slug)
        )
        return _to_tpl(row) if row is not None else None

    async def save_template(self, template: EmailTemplate) -> EmailTemplate:
        row = await self._session.get(EmailTemplateModel, template.id)
        if row is None:
            row = EmailTemplateModel(
                id=template.id,
                name=template.name,
                slug=template.slug,
                category=template.category,
                subject=template.subject,
                preheader=template.preheader,
                description=template.description,
                builder_content_json=template.builder_content_json,
                rendered_html=template.rendered_html,
                plain_text=template.plain_text,
                status=template.status.value,
                is_system_template=template.is_system_template,
                current_version=template.current_version,
                brand_overrides=template.brand_overrides,
                published_subject=template.published_subject,
                published_html=template.published_html,
                published_plain_text=template.published_plain_text,
                published_builder_json=template.published_builder_json,
                published_at=template.published_at,
                created_by=template.created_by,
                updated_by=template.updated_by,
            )
            self._session.add(row)
        else:
            row.name = template.name
            row.category = template.category
            row.subject = template.subject
            row.preheader = template.preheader
            row.description = template.description
            row.builder_content_json = template.builder_content_json
            row.rendered_html = template.rendered_html
            row.plain_text = template.plain_text
            row.status = template.status.value
            row.current_version = template.current_version
            row.brand_overrides = template.brand_overrides
            row.published_subject = template.published_subject
            row.published_html = template.published_html
            row.published_plain_text = template.published_plain_text
            row.published_builder_json = template.published_builder_json
            row.published_at = template.published_at
            row.updated_by = template.updated_by
        await self._session.flush()
        return _to_tpl(row)

    async def list_versions(self, template_id: UUID) -> list[EmailTemplateVersion]:
        stmt = (
            select(EmailTemplateVersionModel)
            .where(EmailTemplateVersionModel.template_id == template_id)
            .order_by(EmailTemplateVersionModel.version_number.desc())
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_ver(r) for r in rows]

    async def save_version(self, version: EmailTemplateVersion) -> EmailTemplateVersion:
        row = EmailTemplateVersionModel(
            id=version.id,
            template_id=version.template_id,
            version_number=version.version_number,
            builder_content_json=version.builder_content_json,
            rendered_html=version.rendered_html,
            plain_text=version.plain_text,
            subject=version.subject,
            created_at=version.created_at,
            created_by=version.created_by,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_ver(row)

    async def list_contacts(
        self,
        *,
        search: str | None = None,
        contact_type: str | None = None,
        status: ContactStatus | None = None,
        group_id: UUID | None = None,
        tag_id: UUID | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[EmailContact], int]:
        stmt = select(EmailContactModel)
        count_stmt = select(func.count()).select_from(EmailContactModel)
        if contact_type:
            stmt = stmt.where(EmailContactModel.contact_type == contact_type)
            count_stmt = count_stmt.where(EmailContactModel.contact_type == contact_type)
        if status:
            stmt = stmt.where(EmailContactModel.status == status.value)
            count_stmt = count_stmt.where(EmailContactModel.status == status.value)
        if group_id:
            sub = select(EmailContactGroupMemberModel.contact_id).where(
                EmailContactGroupMemberModel.group_id == group_id
            )
            stmt = stmt.where(EmailContactModel.id.in_(sub))
            count_stmt = count_stmt.where(EmailContactModel.id.in_(sub))
        if tag_id:
            sub = select(EmailContactTagAssignmentModel.contact_id).where(
                EmailContactTagAssignmentModel.tag_id == tag_id
            )
            stmt = stmt.where(EmailContactModel.id.in_(sub))
            count_stmt = count_stmt.where(EmailContactModel.id.in_(sub))
        if search and search.strip():
            pat = f"%{search.strip()}%"
            cond = or_(
                EmailContactModel.first_name.ilike(pat),
                EmailContactModel.last_name.ilike(pat),
                EmailContactModel.email.ilike(pat),
                EmailContactModel.company_name.ilike(pat),
            )
            stmt = stmt.where(cond)
            count_stmt = count_stmt.where(cond)
        total = int((await self._session.scalar(count_stmt)) or 0)
        rows = (
            await self._session.scalars(
                stmt.order_by(EmailContactModel.created_at.desc()).offset(offset).limit(limit)
            )
        ).all()
        return [_to_contact(r) for r in rows], total

    async def get_contact(self, contact_id: UUID) -> EmailContact | None:
        row = await self._session.get(EmailContactModel, contact_id)
        return _to_contact(row) if row is not None else None

    async def get_contact_by_email(self, email: str) -> EmailContact | None:
        row = await self._session.scalar(
            select(EmailContactModel).where(EmailContactModel.email == normalize_email(email))
        )
        return _to_contact(row) if row is not None else None

    async def save_contact(self, contact: EmailContact) -> EmailContact:
        row = await self._session.get(EmailContactModel, contact.id)
        if row is None:
            row = EmailContactModel(
                id=contact.id,
                first_name=contact.first_name,
                last_name=contact.last_name,
                email=contact.email,
                mobile=contact.mobile,
                company_name=contact.company_name,
                contact_type=contact.contact_type,
                source=contact.source,
                source_type=contact.source_type,
                source_id=contact.source_id,
                status=contact.status.value,
                notes=contact.notes,
                created_by=contact.created_by,
                updated_by=contact.updated_by,
            )
            self._session.add(row)
        else:
            row.first_name = contact.first_name
            row.last_name = contact.last_name
            row.email = contact.email
            row.mobile = contact.mobile
            row.company_name = contact.company_name
            row.contact_type = contact.contact_type
            row.status = contact.status.value
            row.notes = contact.notes
            row.updated_by = contact.updated_by
        await self._session.flush()
        return _to_contact(row)

    async def list_groups(self) -> list[EmailContactGroup]:
        rows = (
            await self._session.scalars(
                select(EmailContactGroupModel).order_by(EmailContactGroupModel.name.asc())
            )
        ).all()
        out: list[EmailContactGroup] = []
        for r in rows:
            cnt = int(
                (
                    await self._session.scalar(
                        select(func.count())
                        .select_from(EmailContactGroupMemberModel)
                        .where(EmailContactGroupMemberModel.group_id == r.id)
                    )
                )
                or 0
            )
            out.append(
                EmailContactGroup(
                    id=r.id,
                    name=r.name,
                    description=r.description,
                    status=r.status,
                    created_at=r.created_at,
                    updated_at=r.updated_at,
                    member_count=cnt,
                )
            )
        return out

    async def get_group(self, group_id: UUID) -> EmailContactGroup | None:
        r = await self._session.get(EmailContactGroupModel, group_id)
        if r is None:
            return None
        cnt = int(
            (
                await self._session.scalar(
                    select(func.count())
                    .select_from(EmailContactGroupMemberModel)
                    .where(EmailContactGroupMemberModel.group_id == r.id)
                )
            )
            or 0
        )
        return EmailContactGroup(
            id=r.id,
            name=r.name,
            description=r.description,
            status=r.status,
            created_at=r.created_at,
            updated_at=r.updated_at,
            member_count=cnt,
        )

    async def save_group(self, group: EmailContactGroup) -> EmailContactGroup:
        row = await self._session.get(EmailContactGroupModel, group.id)
        if row is None:
            row = EmailContactGroupModel(
                id=group.id,
                name=group.name,
                description=group.description,
                status=group.status,
                created_at=group.created_at,
                updated_at=group.updated_at,
            )
            self._session.add(row)
        else:
            row.name = group.name
            row.description = group.description
            row.status = group.status
            row.updated_at = group.updated_at
        await self._session.flush()
        return group

    async def add_group_members(self, group_id: UUID, contact_ids: list[UUID]) -> int:
        added = 0
        existing = set(
            (
                await self._session.scalars(
                    select(EmailContactGroupMemberModel.contact_id).where(
                        EmailContactGroupMemberModel.group_id == group_id
                    )
                )
            ).all()
        )
        now = datetime.now(UTC)
        for cid in contact_ids:
            if cid not in existing:
                self._session.add(
                    EmailContactGroupMemberModel(
                        id=uuid4(),
                        group_id=group_id,
                        contact_id=cid,
                        created_at=now,
                    )
                )
                added += 1
        await self._session.flush()
        return added

    async def remove_group_member(self, group_id: UUID, contact_id: UUID) -> None:
        await self._session.execute(
            delete(EmailContactGroupMemberModel).where(
                EmailContactGroupMemberModel.group_id == group_id,
                EmailContactGroupMemberModel.contact_id == contact_id,
            )
        )
        await self._session.flush()

    async def get_group_member_ids(self, group_id: UUID) -> set[UUID]:
        return set(
            (
                await self._session.scalars(
                    select(EmailContactGroupMemberModel.contact_id).where(
                        EmailContactGroupMemberModel.group_id == group_id
                    )
                )
            ).all()
        )

    async def list_tags(self) -> list[EmailContactTag]:
        rows = (
            await self._session.scalars(
                select(EmailContactTagModel).order_by(EmailContactTagModel.name.asc())
            )
        ).all()
        return [
            EmailContactTag(
                id=r.id,
                name=r.name,
                color=r.color,
                description=r.description,
                created_at=r.created_at,
            )
            for r in rows
        ]

    async def get_tag(self, tag_id: UUID) -> EmailContactTag | None:
        r = await self._session.get(EmailContactTagModel, tag_id)
        if r is None:
            return None
        return EmailContactTag(
            id=r.id,
            name=r.name,
            color=r.color,
            description=r.description,
            created_at=r.created_at,
        )

    async def save_tag(self, tag: EmailContactTag) -> EmailContactTag:
        self._session.add(
            EmailContactTagModel(
                id=tag.id,
                name=tag.name,
                color=tag.color,
                description=tag.description,
                created_at=tag.created_at,
            )
        )
        await self._session.flush()
        return tag

    async def set_contact_tags(self, contact_id: UUID, tag_ids: list[UUID]) -> None:
        await self._session.execute(
            delete(EmailContactTagAssignmentModel).where(
                EmailContactTagAssignmentModel.contact_id == contact_id
            )
        )
        for tid in dict.fromkeys(tag_ids):
            self._session.add(
                EmailContactTagAssignmentModel(id=uuid4(), contact_id=contact_id, tag_id=tid)
            )
        await self._session.flush()

    async def get_contact_tag_ids(self, contact_id: UUID) -> list[UUID]:
        return list(
            (
                await self._session.scalars(
                    select(EmailContactTagAssignmentModel.tag_id).where(
                        EmailContactTagAssignmentModel.contact_id == contact_id
                    )
                )
            ).all()
        )

    async def get_preference(self, contact_id: UUID) -> EmailContactPreference | None:
        r = await self._session.scalar(
            select(EmailContactPreferenceModel).where(
                EmailContactPreferenceModel.contact_id == contact_id
            )
        )
        if r is None:
            return None
        return EmailContactPreference(
            id=r.id,
            contact_id=r.contact_id,
            marketing_consent_status=MarketingConsentStatus(r.marketing_consent_status),
            consent_source=r.consent_source,
            consent_recorded_at=r.consent_recorded_at,
            consent_withdrawn_at=r.consent_withdrawn_at,
            updated_at=r.updated_at,
        )

    async def save_preference(self, pref: EmailContactPreference) -> EmailContactPreference:
        r = await self._session.scalar(
            select(EmailContactPreferenceModel).where(
                EmailContactPreferenceModel.contact_id == pref.contact_id
            )
        )
        if r is None:
            self._session.add(
                EmailContactPreferenceModel(
                    id=pref.id,
                    contact_id=pref.contact_id,
                    marketing_consent_status=pref.marketing_consent_status.value,
                    consent_source=pref.consent_source,
                    consent_recorded_at=pref.consent_recorded_at,
                    consent_withdrawn_at=pref.consent_withdrawn_at,
                    updated_at=pref.updated_at,
                )
            )
        else:
            r.marketing_consent_status = pref.marketing_consent_status.value
            r.consent_source = pref.consent_source
            r.consent_recorded_at = pref.consent_recorded_at
            r.consent_withdrawn_at = pref.consent_withdrawn_at
            r.updated_at = pref.updated_at
        await self._session.flush()
        return pref

    async def list_suppressions(self) -> list[EmailSuppression]:
        rows = (
            await self._session.scalars(
                select(EmailSuppressionModel).order_by(EmailSuppressionModel.created_at.desc())
            )
        ).all()
        return [
            EmailSuppression(
                id=r.id,
                email=r.email,
                suppression_type=SuppressionType(r.suppression_type),
                reason=r.reason,
                source=r.source,
                created_at=r.created_at,
            )
            for r in rows
        ]

    async def get_suppression_by_email(self, email: str) -> EmailSuppression | None:
        r = await self._session.scalar(
            select(EmailSuppressionModel).where(
                EmailSuppressionModel.email == normalize_email(email)
            )
        )
        if r is None:
            return None
        return EmailSuppression(
            id=r.id,
            email=r.email,
            suppression_type=SuppressionType(r.suppression_type),
            reason=r.reason,
            source=r.source,
            created_at=r.created_at,
        )

    async def save_suppression(self, suppression: EmailSuppression) -> EmailSuppression:
        self._session.add(
            EmailSuppressionModel(
                id=suppression.id,
                email=normalize_email(suppression.email),
                suppression_type=suppression.suppression_type.value,
                reason=suppression.reason,
                source=suppression.source,
                created_at=suppression.created_at,
            )
        )
        await self._session.flush()
        return suppression

    async def delete_suppression(self, suppression_id: UUID) -> bool:
        r = await self._session.get(EmailSuppressionModel, suppression_id)
        if r is None:
            return False
        await self._session.delete(r)
        await self._session.flush()
        return True

    async def list_segments(self) -> list[EmailSegment]:
        rows = (
            await self._session.scalars(
                select(EmailSegmentModel).order_by(EmailSegmentModel.name.asc())
            )
        ).all()
        return [
            EmailSegment(
                id=r.id,
                name=r.name,
                description=r.description,
                filters=dict(r.filters or {}),
                created_at=r.created_at,
                updated_at=r.updated_at,
                created_by=r.created_by,
            )
            for r in rows
        ]

    async def save_segment(self, segment: EmailSegment) -> EmailSegment:
        self._session.add(
            EmailSegmentModel(
                id=segment.id,
                name=segment.name,
                description=segment.description,
                filters=segment.filters,
                created_at=segment.created_at,
                updated_at=segment.updated_at,
                created_by=segment.created_by,
            )
        )
        await self._session.flush()
        return segment

    async def save_unsubscribe_token(self, token: EmailUnsubscribeToken) -> EmailUnsubscribeToken:
        self._session.add(
            EmailUnsubscribeTokenModel(
                id=token.id,
                contact_id=token.contact_id,
                token_hash=token.token_hash,
                expires_at=token.expires_at,
                used_at=token.used_at,
                created_at=token.created_at,
            )
        )
        await self._session.flush()
        return token

    async def get_unsubscribe_token(self, token_hash: str) -> EmailUnsubscribeToken | None:
        r = await self._session.scalar(
            select(EmailUnsubscribeTokenModel).where(
                EmailUnsubscribeTokenModel.token_hash == token_hash
            )
        )
        if r is None:
            return None
        return EmailUnsubscribeToken(
            id=r.id,
            contact_id=r.contact_id,
            token_hash=r.token_hash,
            expires_at=r.expires_at,
            used_at=r.used_at,
            created_at=r.created_at,
        )

    # Providers
    async def list_providers(self) -> list[EmailProvider]:
        rows = (
            await self._session.scalars(
                select(EmailProviderModel).order_by(EmailProviderModel.created_at.desc())
            )
        ).all()
        return [
            EmailProvider(
                id=r.id,
                name=r.name,
                provider_type=ProviderType(r.provider_type),
                smtp_host=r.smtp_host,
                smtp_port=r.smtp_port,
                encryption_mode=r.encryption_mode,
                username=r.username,
                password_encrypted=r.password_encrypted,
                from_email=r.from_email,
                from_name=r.from_name,
                reply_to=r.reply_to,
                timeout_seconds=r.timeout_seconds,
                daily_limit=r.daily_limit,
                hourly_limit=r.hourly_limit,
                is_active=r.is_active,
                is_default=r.is_default,
                created_at=r.created_at,
                updated_at=r.updated_at,
                created_by=r.created_by,
                updated_by=r.updated_by,
            )
            for r in rows
        ]

    async def get_provider(self, provider_id: UUID) -> EmailProvider | None:
        r = await self._session.get(EmailProviderModel, provider_id)
        if r is None:
            return None
        return EmailProvider(
            id=r.id,
            name=r.name,
            provider_type=ProviderType(r.provider_type),
            smtp_host=r.smtp_host,
            smtp_port=r.smtp_port,
            encryption_mode=r.encryption_mode,
            username=r.username,
            password_encrypted=r.password_encrypted,
            from_email=r.from_email,
            from_name=r.from_name,
            reply_to=r.reply_to,
            timeout_seconds=r.timeout_seconds,
            daily_limit=r.daily_limit,
            hourly_limit=r.hourly_limit,
            is_active=r.is_active,
            is_default=r.is_default,
            created_at=r.created_at,
            updated_at=r.updated_at,
            created_by=r.created_by,
            updated_by=r.updated_by,
        )

    async def save_provider(self, provider: EmailProvider) -> EmailProvider:
        r = await self._session.get(EmailProviderModel, provider.id)
        if r is None:
            self._session.add(
                EmailProviderModel(
                    id=provider.id,
                    name=provider.name,
                    provider_type=provider.provider_type.value,
                    smtp_host=provider.smtp_host,
                    smtp_port=provider.smtp_port,
                    encryption_mode=provider.encryption_mode,
                    username=provider.username,
                    password_encrypted=provider.password_encrypted,
                    from_email=provider.from_email,
                    from_name=provider.from_name,
                    reply_to=provider.reply_to,
                    timeout_seconds=provider.timeout_seconds,
                    daily_limit=provider.daily_limit,
                    hourly_limit=provider.hourly_limit,
                    is_active=provider.is_active,
                    is_default=provider.is_default,
                    created_by=provider.created_by,
                    updated_by=provider.updated_by,
                )
            )
        else:
            r.name = provider.name
            r.smtp_host = provider.smtp_host
            r.smtp_port = provider.smtp_port
            r.encryption_mode = provider.encryption_mode
            r.username = provider.username
            r.password_encrypted = provider.password_encrypted
            r.from_email = provider.from_email
            r.from_name = provider.from_name
            r.reply_to = provider.reply_to
            r.timeout_seconds = provider.timeout_seconds
            r.daily_limit = provider.daily_limit
            r.hourly_limit = provider.hourly_limit
            r.is_active = provider.is_active
            r.is_default = provider.is_default
            r.updated_by = provider.updated_by
        await self._session.flush()
        return provider

    async def delete_provider(self, provider_id: UUID) -> bool:
        r = await self._session.get(EmailProviderModel, provider_id)
        if r is None:
            return False
        await self._session.delete(r)
        await self._session.flush()
        return True

    # Deliveries
    async def list_deliveries(self, *, limit: int = 100) -> list[EmailDelivery]:
        rows = (
            await self._session.scalars(
                select(EmailDeliveryModel)
                .order_by(EmailDeliveryModel.created_at.desc())
                .limit(limit)
            )
        ).all()
        return [
            EmailDelivery(
                id=r.id,
                idempotency_key=r.idempotency_key,
                template_id=r.template_id,
                template_version_number=r.template_version_number,
                subject_snapshot=r.subject_snapshot,
                recipient_source_type=r.recipient_source_type,
                recipient_source_id=r.recipient_source_id,
                recipient_email=r.recipient_email,
                provider_id=r.provider_id,
                provider_message_id=r.provider_message_id,
                status=DeliveryStatus(r.status),
                attempt_count=r.attempt_count,
                error_details=r.error_details,
                created_at=r.created_at,
                updated_at=r.updated_at,
                created_by=r.created_by,
            )
            for r in rows
        ]

    async def get_delivery(self, delivery_id: UUID) -> EmailDelivery | None:
        r = await self._session.get(EmailDeliveryModel, delivery_id)
        if r is None:
            return None
        return EmailDelivery(
            id=r.id,
            idempotency_key=r.idempotency_key,
            template_id=r.template_id,
            template_version_number=r.template_version_number,
            subject_snapshot=r.subject_snapshot,
            recipient_source_type=r.recipient_source_type,
            recipient_source_id=r.recipient_source_id,
            recipient_email=r.recipient_email,
            provider_id=r.provider_id,
            provider_message_id=r.provider_message_id,
            status=DeliveryStatus(r.status),
            attempt_count=r.attempt_count,
            error_details=r.error_details,
            created_at=r.created_at,
            updated_at=r.updated_at,
            created_by=r.created_by,
        )

    async def get_delivery_by_idempotency(self, key: str) -> EmailDelivery | None:
        r = await self._session.scalar(
            select(EmailDeliveryModel).where(EmailDeliveryModel.idempotency_key == key)
        )
        if r is None:
            return None
        return EmailDelivery(
            id=r.id,
            idempotency_key=r.idempotency_key,
            template_id=r.template_id,
            template_version_number=r.template_version_number,
            subject_snapshot=r.subject_snapshot,
            recipient_source_type=r.recipient_source_type,
            recipient_source_id=r.recipient_source_id,
            recipient_email=r.recipient_email,
            provider_id=r.provider_id,
            provider_message_id=r.provider_message_id,
            status=DeliveryStatus(r.status),
            attempt_count=r.attempt_count,
            error_details=r.error_details,
            created_at=r.created_at,
            updated_at=r.updated_at,
            created_by=r.created_by,
        )

    async def save_delivery(self, delivery: EmailDelivery) -> EmailDelivery:
        r = await self._session.get(EmailDeliveryModel, delivery.id)
        if r is None:
            self._session.add(
                EmailDeliveryModel(
                    id=delivery.id,
                    idempotency_key=delivery.idempotency_key,
                    template_id=delivery.template_id,
                    template_version_number=delivery.template_version_number,
                    subject_snapshot=delivery.subject_snapshot,
                    recipient_source_type=delivery.recipient_source_type,
                    recipient_source_id=delivery.recipient_source_id,
                    recipient_email=delivery.recipient_email,
                    provider_id=delivery.provider_id,
                    provider_message_id=delivery.provider_message_id,
                    status=delivery.status.value,
                    attempt_count=delivery.attempt_count,
                    error_details=delivery.error_details,
                    created_at=delivery.created_at,
                    updated_at=delivery.updated_at,
                    created_by=delivery.created_by,
                )
            )
        else:
            r.provider_message_id = delivery.provider_message_id
            r.status = delivery.status.value
            r.attempt_count = delivery.attempt_count
            r.error_details = delivery.error_details
            r.updated_at = delivery.updated_at
        await self._session.flush()
        return delivery

    # Event mappings
    async def list_event_mappings(self) -> list[EmailEventMapping]:
        rows = (
            await self._session.scalars(
                select(EmailEventMappingModel).order_by(EmailEventMappingModel.event_name.asc())
            )
        ).all()
        return [
            EmailEventMapping(
                id=r.id,
                event_name=r.event_name,
                template_id=r.template_id,
                template_slug=r.template_slug,
                is_enabled=r.is_enabled,
                updated_at=r.updated_at,
                updated_by=r.updated_by,
            )
            for r in rows
        ]

    async def save_event_mapping(self, mapping: EmailEventMapping) -> EmailEventMapping:
        r = await self._session.scalar(
            select(EmailEventMappingModel).where(
                EmailEventMappingModel.event_name == mapping.event_name
            )
        )
        if r is None:
            self._session.add(
                EmailEventMappingModel(
                    id=mapping.id,
                    event_name=mapping.event_name,
                    template_id=mapping.template_id,
                    template_slug=mapping.template_slug,
                    is_enabled=mapping.is_enabled,
                    updated_at=mapping.updated_at,
                    updated_by=mapping.updated_by,
                )
            )
        else:
            r.template_id = mapping.template_id
            r.template_slug = mapping.template_slug
            r.is_enabled = mapping.is_enabled
            r.updated_at = mapping.updated_at
            r.updated_by = mapping.updated_by
        await self._session.flush()
        return mapping

    async def delete_event_mapping(self, event_name: str) -> bool:
        r = await self._session.scalar(
            select(EmailEventMappingModel).where(
                EmailEventMappingModel.event_name == event_name
            )
        )
        if r is None:
            return False
        await self._session.delete(r)
        await self._session.flush()
        return True
