from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class AuthUser:
    """Pure domain representation of an authenticated account."""

    id: str
    email: str
    password_hash: str
    is_active: bool
    roles: tuple[str, ...]
    permissions: tuple[str, ...]
    tenant_id: str | None
    created_at: datetime
