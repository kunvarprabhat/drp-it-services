from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from drp.core.security import PasswordService, TokenService
from drp.main import app
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.auth.presentation.dependencies import (
    get_auth_org_repository,
    get_auth_rbac_repository,
    get_auth_repository,
    get_auth_uow,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.modules.organization.presentation import routes as org_routes
from drp.modules.organization.presentation.dependencies import (
    get_organization_repository,
    get_organization_uow,
)
from drp.shared.database.uow import InMemoryUnitOfWork

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_org_repo(request):
    org_repo = InMemoryOrganizationRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    admin = AuthUser.create(
        email="admin@drpits.com",
        password_hash=PasswordService.hash_password("AdminPass#2026"),
        is_company_admin=True,
    )
    import asyncio

    asyncio.run(auth_repo.save_user(admin))
    request.node._admin_id = admin.id

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_organization_repository] = lambda: org_repo
    app.dependency_overrides[get_organization_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    try:
        yield
    finally:
        app.dependency_overrides = prev


def _auth_headers(admin_id=None) -> dict[str, str]:
    token = TokenService.create_access_token(str(admin_id or uuid4()))
    return {"Authorization": f"Bearer {token}"}


def test_organization_endpoints_reject_unauthenticated_requests():
    assert client.post("/api/v1/erp/bootstrap", json={}).status_code == 401
    assert client.get("/api/v1/erp/company").status_code == 401
    assert client.get("/api/v1/branches").status_code == 401
    assert client.post("/api/v1/branches", json={"code": "X", "name": "X"}).status_code == 401
    assert client.get("/api/v1/departments").status_code == 401
    assert client.get("/api/v1/designations").status_code == 401


def test_bootstrap_disabled_in_production(monkeypatch, request):
    monkeypatch.setattr(org_routes.settings, "environment", "production")
    resp = client.post(
        "/api/v1/erp/bootstrap",
        json={},
        headers=_auth_headers(request.node._admin_id),
    )
    assert resp.status_code == 403


def test_organization_bootstrap_and_crud_endpoints_authenticated(monkeypatch, request):
    monkeypatch.setattr(org_routes.settings, "environment", "development")
    headers = _auth_headers(request.node._admin_id)

    # 1. Bootstrap DRP IT Services + Head Office
    boot = client.post("/api/v1/erp/bootstrap", json={}, headers=headers)
    assert boot.status_code == 200
    body = boot.json()
    assert body["success"] is True
    assert body["data"]["created"] is True
    assert body["data"]["company"]["code"] == "DRP"
    assert body["data"]["head_office"]["is_head_office"] is True

    # 2. Update company profile
    patch_company = client.patch(
        "/api/v1/erp/company",
        json={"tax_id": "27AAACD1234F1Z5"},
        headers=headers,
    )
    assert patch_company.status_code == 200
    assert patch_company.json()["data"]["tax_id"] == "27AAACD1234F1Z5"

    # 3. Create regional branch and list
    branch = client.post(
        "/api/v1/branches",
        json={"code": "NOIDA", "name": "Noida Delivery Center", "city": "Noida"},
        headers=headers,
    )
    assert branch.status_code == 201
    branch_id = branch.json()["data"]["id"]

    branches = client.get("/api/v1/branches", headers=headers)
    assert branches.status_code == 200
    assert branches.json()["data"]["total"] == 2

    # 4. Create department & designation
    dept = client.post(
        "/api/v1/departments",
        json={"code": "CLOUD", "name": "Cloud & DevOps", "branch_id": branch_id},
        headers=headers,
    )
    assert dept.status_code == 201
    assert dept.json()["data"]["branch_id"] == branch_id

    desig = client.post(
        "/api/v1/designations",
        json={"code": "ARCH", "title": "Solutions Architect", "level": 5},
        headers=headers,
    )
    assert desig.status_code == 201
    assert desig.json()["data"]["level"] == 5

    # 5. Public website /api/v1/company remains accessible without auth
    public_company = client.get("/api/v1/company")
    assert public_company.status_code == 200
    assert public_company.json()["data"]["email"] == "contact@drpits.com"
