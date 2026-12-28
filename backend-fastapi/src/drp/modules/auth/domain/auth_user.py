from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError


@dataclass(frozen=True, slots=True)
class AuthUser:
    """User account entity (separate from Employee)."""

    id: UUID
    employee_id: UUID | None
    email: str
    password_hash: str
    is_active: bool
    is_company_admin: bool
    last_login_at: datetime | None
    password_changed_at: datetime | None
    created_at: datetime
    created_by: UUID | None
    updated_at: datetime
    updated_by: UUID | None

    @classmethod
    def create(
        cls,
        *,
        email: str,
        password_hash: str,
        employee_id: UUID | None = None,
        is_company_admin: bool = False,
    ) -> "AuthUser":
        cleaned_email = email.strip().lower()
        if not cleaned_email or "@" not in cleaned_email:
            raise DomainError("Valid user email is required.")
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            employee_id=employee_id,
            email=cleaned_email,
            password_hash=password_hash,
            is_active=True,
            is_company_admin=is_company_admin,
            last_login_at=None,
            password_changed_at=now,
            created_at=now,
            created_by=None,
            updated_at=now,
            updated_by=None,
        )


@dataclass(frozen=True, slots=True)
class RefreshToken:
    """Hashed refresh token entity supporting rotation and family reuse revocation."""

    id: UUID
    user_id: UUID
    token_hash: str
    jti: str
    family_id: UUID
    expires_at: datetime
    revoked_at: datetime | None
    created_at: datetime
    replaced_by_token_id: UUID | None = None

    @property
    def is_revoked(self) -> bool:
        return self.revoked_at is not None

    @property
    def is_expired(self) -> bool:
        return datetime.now(UTC) >= self.expires_at
