from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from drp.core.exceptions import UnauthorizedError
from drp.core.security import TokenService
from drp.shared.permissions.rbac import AuthPrincipal

_bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_principal(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> AuthPrincipal:
    """Resolve authenticated user principal from Bearer JWT token."""
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Authentication credentials were not provided.")

    payload = TokenService.decode_token(credentials.credentials, expected_type="access")
    return AuthPrincipal(
        user_id=str(payload["sub"]),
        tenant_id=payload.get("tenant_id"),
        roles=frozenset(payload.get("roles", [])),
        permissions=frozenset(payload.get("permissions", [])),
    )
