from dataclasses import dataclass

from drp.core.exceptions import ForbiddenError


@dataclass(frozen=True, slots=True)
class AuthPrincipal:
    """Authenticated user identity resolved from live DB state."""

    user_id: str
    email: str = ""
    is_company_admin: bool = False
    roles: frozenset[str] = frozenset()
    permissions: frozenset[str] = frozenset()
    branch_ids: frozenset[str] = frozenset()
    department_ids: frozenset[str] = frozenset()
    default_branch_id: str | None = None
    is_company_wide: bool = False


def ensure_permissions(principal: AuthPrincipal, required: set[str]) -> None:
    """Verify principal holds all required permissions (or is company admin)."""
    if principal.is_company_admin:
        return
    if not required.issubset(principal.permissions):
        raise ForbiddenError("Insufficient permissions for this operation.")
