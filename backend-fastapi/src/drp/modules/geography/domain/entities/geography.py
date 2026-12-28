from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError


def _clean_req(value: str, label: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise DomainError(f"{label} cannot be empty.")
    return cleaned


@dataclass(frozen=True, slots=True)
class Country:
    id: UUID
    code: str
    name: str
    phone_code: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        code: str,
        name: str,
        phone_code: str | None = None,
    ) -> "Country":
        now = datetime.now(UTC)
        cleaned_code = _clean_req(code, "Country code").upper()
        cleaned_name = _clean_req(name, "Country name")
        cleaned_phone = phone_code.strip() if phone_code and phone_code.strip() else None
        return cls(
            id=uuid4(),
            code=cleaned_code,
            name=cleaned_name,
            phone_code=cleaned_phone,
            is_active=True,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class State:
    id: UUID
    country_id: UUID
    code: str
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        country_id: UUID,
        code: str,
        name: str,
    ) -> "State":
        now = datetime.now(UTC)
        cleaned_code = _clean_req(code, "State code").upper()
        cleaned_name = _clean_req(name, "State name")
        return cls(
            id=uuid4(),
            country_id=country_id,
            code=cleaned_code,
            name=cleaned_name,
            is_active=True,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class City:
    id: UUID
    state_id: UUID
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        state_id: UUID,
        name: str,
    ) -> "City":
        now = datetime.now(UTC)
        cleaned_name = _clean_req(name, "City name")
        return cls(
            id=uuid4(),
            state_id=state_id,
            name=cleaned_name,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
