from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
import pytest

from drp.core.config import settings
from drp.core.exceptions import DomainError, UnauthorizedError
from drp.core.security import PasswordService, TokenService
from drp.modules.organization.domain.branch_context import BranchContext


def test_argon2_password_hashing_and_verification():
    hashed = PasswordService.hash_password("StrongPass#2026")
    assert hashed != "StrongPass#2026"
    assert PasswordService.verify_password("StrongPass#2026", hashed) is True
    assert PasswordService.verify_password("WrongPass", hashed) is False


def test_jwt_access_refresh_issuer_audience_and_expiration():
    ho_id = str(uuid4())
    access = TokenService.create_access_token(
        "usr-123",
        branch_ids=[ho_id],
        default_branch_id=ho_id,
        is_company_wide=False,
        roles=["branch_manager"],
    )
    decoded = TokenService.decode_token(access, expected_type="access")
    assert decoded["sub"] == "usr-123"
    assert decoded["iss"] == settings.jwt_issuer
    assert decoded["aud"] == settings.jwt_audience
    assert "jti" in decoded

    with pytest.raises(UnauthorizedError):
        TokenService.decode_token(access, expected_type="refresh")

    # Wrong issuer rejected
    bad_iss = jwt.encode(
        {
            "sub": "usr-123",
            "jti": "j1",
            "iss": "evil-issuer",
            "aud": settings.jwt_audience,
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=5),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    with pytest.raises(UnauthorizedError):
        TokenService.decode_token(bad_iss, expected_type="access")

    # Wrong audience rejected
    bad_aud = jwt.encode(
        {
            "sub": "usr-123",
            "jti": "j2",
            "iss": settings.jwt_issuer,
            "aud": "wrong-aud",
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=5),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    with pytest.raises(UnauthorizedError):
        TokenService.decode_token(bad_aud, expected_type="access")

    # Expired token rejected
    expired = jwt.encode(
        {
            "sub": "usr-123",
            "jti": "j3",
            "iss": settings.jwt_issuer,
            "aud": settings.jwt_audience,
            "type": "access",
            "iat": datetime.now(UTC) - timedelta(minutes=10),
            "exp": datetime.now(UTC) - timedelta(minutes=1),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    with pytest.raises(UnauthorizedError):
        TokenService.decode_token(expired, expected_type="access")


def test_branch_context_enforces_branch_access():
    b1, b2 = uuid4(), uuid4()
    no_branch = BranchContext(active_branch_id=None, allowed_branch_ids=frozenset([b1]))
    with pytest.raises(DomainError):
        no_branch.require_branch()

    denied = BranchContext(active_branch_id=b2, allowed_branch_ids=frozenset([b1]))
    with pytest.raises(DomainError):
        denied.require_branch()

    allowed = BranchContext(active_branch_id=b1, allowed_branch_ids=frozenset([b1]))
    assert allowed.require_branch() == b1

    company_wide = BranchContext(active_branch_id=b2, is_company_wide=True)
    assert company_wide.require_branch() == b2
