from dataclasses import dataclass, replace
from datetime import UTC, datetime
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError


def _normalize_code(code: str, field_name: str = "code") -> str:
    cleaned = code.strip().upper()
    if not cleaned:
        raise DomainError(f"Organization {field_name} cannot be empty.")
    return cleaned


def _normalize_required_text(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise DomainError(f"Organization {field_name} cannot be empty.")
    return cleaned


def _normalize_optional(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


@dataclass(frozen=True, slots=True)
class Company:
    """Single-company organization entity for DRP IT Services."""

    id: UUID
    code: str
    name: str
    legal_name: str
    email: str | None
    phone: str | None
    website: str | None
    tax_id: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        code: str,
        name: str,
        legal_name: str,
        email: str | None = None,
        phone: str | None = None,
        website: str | None = None,
        tax_id: str | None = None,
    ) -> "Company":
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            code=_normalize_code(code, "company code"),
            name=_normalize_required_text(name, "company name"),
            legal_name=_normalize_required_text(legal_name, "legal name"),
            email=_normalize_optional(email),
            phone=_normalize_optional(phone),
            website=_normalize_optional(website),
            tax_id=_normalize_optional(tax_id),
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    def update(
        self,
        *,
        name: str | None = None,
        legal_name: str | None = None,
        email: str | None = None,
        phone: str | None = None,
        website: str | None = None,
        tax_id: str | None = None,
    ) -> "Company":
        return replace(
            self,
            name=_normalize_required_text(name, "company name") if name is not None else self.name,
            legal_name=(
                _normalize_required_text(legal_name, "legal name")
                if legal_name is not None
                else self.legal_name
            ),
            email=_normalize_optional(email) if email is not None else self.email,
            phone=_normalize_optional(phone) if phone is not None else self.phone,
            website=_normalize_optional(website) if website is not None else self.website,
            tax_id=_normalize_optional(tax_id) if tax_id is not None else self.tax_id,
            updated_at=datetime.now(UTC),
        )


@dataclass(frozen=True, slots=True)
class Branch:
    """Company branch (Head Office or regional office)."""

    id: UUID
    company_id: UUID
    code: str
    name: str
    is_head_office: bool
    email: str | None
    phone: str | None
    address_line1: str | None
    city: str | None
    state: str | None
    country: str | None
    postal_code: str | None
    timezone: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        company_id: UUID,
        code: str,
        name: str,
        is_head_office: bool = False,
        email: str | None = None,
        phone: str | None = None,
        address_line1: str | None = None,
        city: str | None = None,
        state: str | None = None,
        country: str | None = None,
        postal_code: str | None = None,
        timezone: str = "Asia/Kolkata",
    ) -> "Branch":
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            company_id=company_id,
            code=_normalize_code(code, "branch code"),
            name=_normalize_required_text(name, "branch name"),
            is_head_office=is_head_office,
            email=_normalize_optional(email),
            phone=_normalize_optional(phone),
            address_line1=_normalize_optional(address_line1),
            city=_normalize_optional(city),
            state=_normalize_optional(state),
            country=_normalize_optional(country),
            postal_code=_normalize_optional(postal_code),
            timezone=_normalize_required_text(timezone, "timezone"),
            is_active=True,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class Department:
    """Department entity (company-wide when branch_id is None, or branch-specific)."""

    id: UUID
    company_id: UUID
    branch_id: UUID | None
    parent_department_id: UUID | None
    code: str
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        company_id: UUID,
        code: str,
        name: str,
        branch_id: UUID | None = None,
        parent_department_id: UUID | None = None,
    ) -> "Department":
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            company_id=company_id,
            branch_id=branch_id,
            parent_department_id=parent_department_id,
            code=_normalize_code(code, "department code"),
            name=_normalize_required_text(name, "department name"),
            is_active=True,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class Designation:
    """Company designation / job title."""

    id: UUID
    company_id: UUID
    code: str
    title: str
    level: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        company_id: UUID,
        code: str,
        title: str,
        level: int = 1,
    ) -> "Designation":
        if level < 1:
            raise DomainError("Designation level must be at least 1.")
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            company_id=company_id,
            code=_normalize_code(code, "designation code"),
            title=_normalize_required_text(title, "designation title"),
            level=level,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
