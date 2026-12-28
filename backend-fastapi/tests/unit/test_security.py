import pytest

from drp.core.exceptions import ForbiddenError, UnauthorizedError
from drp.core.security import PasswordService, TokenService
from drp.modules.tenants.domain.tenant_context import TenantContext


def test_argon2_password_hashing_and_verification():
    hashed = PasswordService.hash_password("StrongPass#2026")
    assert hashed != "StrongPass#2026"
    assert PasswordService.verify_password("StrongPass#2026", hashed) is True
    assert PasswordService.verify_password("WrongPass", hashed) is False


def test_jwt_access_and_refresh_tokens():
    access = TokenService.create_access_token(
        "usr-123",
        tenant_id="ten-001",
        roles=["admin"],
        permissions=["hr:read"],
    )
    decoded = TokenService.decode_token(access, expected_type="access")
    assert decoded["sub"] == "usr-123"
    assert decoded["tenant_id"] == "ten-001"
    assert "admin" in decoded["roles"]

    with pytest.raises(UnauthorizedError):
        TokenService.decode_token(access, expected_type="refresh")


def test_tenant_context_requires_tenant_for_erp():
    public_visitor = TenantContext(tenant_id=None)
    with pytest.raises(ForbiddenError):
        public_visitor.require_tenant()

    erp_member = TenantContext(tenant_id="ten-drp")
    assert erp_member.require_tenant() == "ten-drp"
