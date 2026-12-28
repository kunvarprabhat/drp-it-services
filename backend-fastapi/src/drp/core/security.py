import hashlib
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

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
    """JWT access & refresh token service with iss/aud validation and token hashing."""

    @staticmethod
    def hash_token(raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    @staticmethod
    def create_access_token(
        subject: str,
        *,
        jti: str | None = None,
        roles: list[str] | None = None,
        branch_ids: list[str] | None = None,
        default_branch_id: str | None = None,
        is_company_wide: bool = False,
        permissions: list[str] | None = None,
    ) -> str:
        now = datetime.now(UTC)
        payload: dict[str, Any] = {
            "jti": jti or str(uuid4()),
            "sub": subject,
            "iss": settings.jwt_issuer,
            "aud": settings.jwt_audience,
            "type": "access",
            "iat": now,
            "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
        }
        if roles:
            payload["roles"] = roles
        if permissions:
            payload["permissions"] = permissions
        if branch_ids:
            payload["branch_ids"] = branch_ids
        if default_branch_id:
            payload["default_branch_id"] = default_branch_id
        if is_company_wide:
            payload["is_company_wide"] = True
        return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    @staticmethod
    def create_refresh_token(subject: str, *, jti: str | None = None) -> tuple[str, str]:
        now = datetime.now(UTC)
        token_jti = jti or str(uuid4())
        payload: dict[str, Any] = {
            "jti": token_jti,
            "sub": subject,
            "iss": settings.jwt_issuer,
            "aud": settings.jwt_audience,
            "type": "refresh",
            "iat": now,
            "exp": now + timedelta(days=settings.refresh_token_expire_days),
        }
        encoded = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
        return encoded, token_jti

    @staticmethod
    def decode_token(token: str, *, expected_type: str = "access") -> dict[str, Any]:
        try:
            payload = jwt.decode(
                token,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
                issuer=settings.jwt_issuer,
                audience=settings.jwt_audience,
                options={"require": ["sub", "jti", "iss", "aud", "iat", "exp", "type"]},
            )
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid or expired authentication token.") from exc

        if payload.get("type") != expected_type:
            raise UnauthorizedError("Invalid token type.")
        return payload
