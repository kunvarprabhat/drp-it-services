from dataclasses import dataclass

from drp.core.exceptions import ForbiddenError


@dataclass(frozen=True, slots=True)
class AuthPrincipal:
    """Authenticated user identity resolved from verified JWT claims."""

    user_id: str
    tenant_id: str | None
    roles: frozenset[str]
    permissions: frozenset[str]


def ensure_permissions(principal: AuthPrincipal, required: set[str]) -> None:
    """Verify principal holds all required permissions."""
    if not required.issubset(principal.permissions):
        raise ForbiddenError("Insufficient permissions for this operation.")
