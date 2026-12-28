from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from argon2 import PasswordHasher as _Argon2Hasher
from argon2.exceptions import VerifyMismatchError

from drp.core.config import settings
from drp.core.exceptions import UnauthorizedError

_hasher = _Argon2Hasher()


class PasswordService:
    """Argon2 password hashing & verification service."""

    @staticmethod
    def hash_password(plain_password: str) -> str:
        return _hasher.hash(plain_password)

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        try:
            return _hasher.verify(hashed_password, plain_password)
        except VerifyMismatchError:
            return False


class TokenService:
    """Stateless JWT access & refresh token service."""

    @staticmethod
    def create_access_token(
        subject: str,
        *,
        tenant_id: str | None = None,
        roles: list[str] | None = None,
        permissions: list[str] | None = None,
    ) -> str:
        now = datetime.now(UTC)
        payload: dict[str, Any] = {
            "sub": subject,
            "type": "access",
            "iat": now,
            "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
            "roles": roles or [],
            "permissions": permissions or [],
        }
        if tenant_id:
            payload["tenant_id"] = tenant_id
        return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    @staticmethod
    def create_refresh_token(subject: str, *, tenant_id: str | None = None) -> str:
        now = datetime.now(UTC)
        payload: dict[str, Any] = {
            "sub": subject,
            "type": "refresh",
            "iat": now,
            "exp": now + timedelta(days=settings.refresh_token_expire_days),
        }
        if tenant_id:
            payload["tenant_id"] = tenant_id
        return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    @staticmethod
    def decode_token(token: str, *, expected_type: str = "access") -> dict[str, Any]:
        try:
            payload = jwt.decode(
                token,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
            )
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid or expired authentication token.") from exc

        if payload.get("type") != expected_type:
            raise UnauthorizedError("Invalid token type.")
        return payload
