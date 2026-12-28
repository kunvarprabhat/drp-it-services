import asyncio

import pytest
from fastapi.testclient import TestClient

from drp.main import app
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import seed_rbac_data
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.auth.presentation import routes as auth_routes
from drp.modules.auth.presentation.dependencies import (
    get_auth_emp_repository,
    get_auth_org_repository,
    get_auth_rbac_repository,
    get_auth_repository,
    get_auth_uow,
)
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware import security_headers as sec_headers_mod
from drp.shared.middleware.rate_limit import _default_backend

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_f15_3_env():
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()

    asyncio.run(BootstrapOrganizationUseCase(repository=org_repo).execute())
    asyncio.run(
        seed_rbac_data(
            rbac_repo,
            auth_repo,
            InMemoryUnitOfWork(),
            admin_email="admin@drpits.com",
            admin_password="AdminStrong#2026",
        )
    )

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_emp_repository] = lambda: emp_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    try:
        yield
    finally:
        app.dependency_overrides = prev


def test_f15_3_login_and_change_password_rate_limiting():
    # Login allows 10/min, 11th returns 429
    for _ in range(10):
        resp = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@drpits.com", "password": "WrongPassword#1"},
        )
        assert resp.status_code == 401

    limited = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "WrongPassword#1"},
    )
    assert limited.status_code == 429

    # Clear bucket, log in, verify change-password also enforces 10/min
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    tokens = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
    ).json()["data"]
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    for _ in range(10):
        resp = client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "WrongCurrent#1", "new_password": "NewStrongPassword#2"},
            headers=headers,
        )
        assert resp.status_code == 401

    cp_limited = client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "WrongCurrent#1", "new_password": "NewStrongPassword#2"},
        headers=headers,
    )
    assert cp_limited.status_code == 429


def test_f15_3_unauthenticated_erp_endpoints_rejected_and_public_website_ok():
    protected_paths = [
        "/api/v1/erp/company",
        "/api/v1/branches",
        "/api/v1/departments",
        "/api/v1/designations",
        "/api/v1/employees",
        "/api/v1/users",
        "/api/v1/roles",
        "/api/v1/permissions",
        "/api/v1/audit-logs",
    ]
    for path in protected_paths:
        assert client.get(path).status_code == 401, f"Expected 401 for {path}"

    # Public website endpoint remains accessible without authentication
    public_resp = client.get("/api/v1/company")
    assert public_resp.status_code == 200
    assert public_resp.json()["success"] is True


def test_f15_3_security_headers_and_production_cookie_attributes(monkeypatch):
    monkeypatch.setattr(sec_headers_mod.settings, "environment", "production")
    monkeypatch.setattr(auth_routes.settings, "environment", "production")

    resp = client.get("/api/v1/company")
    assert resp.status_code == 200
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "DENY"
    assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert resp.headers.get("strict-transport-security") == "max-age=31536000; includeSubDomains"

    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
        headers={"Origin": "https://www.drpits.com"},
    )
    assert login_resp.status_code == 200
    assert "refresh_token" not in login_resp.json()["data"]
    set_cookie = login_resp.headers.get("set-cookie", "").lower()
    assert "drp_refresh_token=" in set_cookie
    assert "httponly" in set_cookie
    assert "secure" in set_cookie
    assert "samesite=none" in set_cookie
    assert "path=/api/v1/auth" in set_cookie
