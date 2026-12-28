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
    assert public_company.json()["data"]["email"] == "contactdrpits@gmail.com"


def test_f12_organization_reactivation_endpoints(monkeypatch, request):
    monkeypatch.setattr(org_routes.settings, "environment", "development")
    headers = _auth_headers(request.node._admin_id)

    client.post("/api/v1/erp/bootstrap", json={}, headers=headers)

    # Branch deactivate + reactivate
    branch = client.post(
        "/api/v1/branches",
        json={"code": "PUNE", "name": "Pune Office", "city": "Pune"},
        headers=headers,
    ).json()["data"]
    b_deact = client.post(f"/api/v1/branches/{branch['id']}/deactivate", headers=headers)
    assert b_deact.status_code == 200
    assert b_deact.json()["data"]["is_active"] is False

    b_react = client.post(f"/api/v1/branches/{branch['id']}/reactivate", headers=headers)
    assert b_react.status_code == 200
    assert b_react.json()["data"]["is_active"] is True

    # Department deactivate + reactivate
    dept = client.post(
        "/api/v1/departments",
        json={"code": "OPS", "name": "Operations", "branch_id": branch["id"]},
        headers=headers,
    ).json()["data"]
    d_deact = client.post(f"/api/v1/departments/{dept['id']}/deactivate", headers=headers)
    assert d_deact.status_code == 200
    assert d_deact.json()["data"]["is_active"] is False

    d_react = client.post(f"/api/v1/departments/{dept['id']}/reactivate", headers=headers)
    assert d_react.status_code == 200
    assert d_react.json()["data"]["is_active"] is True

    # Designation deactivate + reactivate
    desig = client.post(
        "/api/v1/designations",
        json={"code": "LEAD", "title": "Tech Lead", "level": 4},
        headers=headers,
    ).json()["data"]
    g_deact = client.post(f"/api/v1/designations/{desig['id']}/deactivate", headers=headers)
    assert g_deact.status_code == 200
    assert g_deact.json()["data"]["is_active"] is False

    g_react = client.post(f"/api/v1/designations/{desig['id']}/reactivate", headers=headers)
    assert g_react.status_code == 200
    assert g_react.json()["data"]["is_active"] is True

    # Unauthenticated reactivate rejected
    assert client.post(f"/api/v1/branches/{branch['id']}/reactivate").status_code == 401
    assert client.post(f"/api/v1/departments/{dept['id']}/reactivate").status_code == 401
    assert client.post(f"/api/v1/designations/{desig['id']}/reactivate").status_code == 401


def test_f12_1_organization_search_and_is_active_filters(monkeypatch, request):
    monkeypatch.setattr(org_routes.settings, "environment", "development")
    headers = _auth_headers(request.node._admin_id)
    client.post("/api/v1/erp/bootstrap", json={}, headers=headers)

    b_blr = client.post(
        "/api/v1/branches",
        json={"code": "BLR", "name": "Bengaluru Tech Hub", "city": "Bengaluru"},
        headers=headers,
    ).json()["data"]
    client.post(f"/api/v1/branches/{b_blr['id']}/deactivate", headers=headers)

    # Search by city & name across branches
    search_b = client.get("/api/v1/branches?search=bengaluru", headers=headers)
    assert search_b.status_code == 200
    assert search_b.json()["data"]["total"] == 1
    assert search_b.json()["data"]["items"][0]["code"] == "BLR"

    # is_active=false returns only BLR
    inactive_b = client.get("/api/v1/branches?is_active=false", headers=headers)
    assert inactive_b.status_code == 200
    assert inactive_b.json()["data"]["total"] == 1
    assert inactive_b.json()["data"]["items"][0]["code"] == "BLR"

    # Departments search & is_active
    d_eng = client.post(
        "/api/v1/departments",
        json={"code": "ENG", "name": "Engineering"},
        headers=headers,
    ).json()["data"]
    client.post(
        "/api/v1/departments",
        json={"code": "FIN", "name": "Finance"},
        headers=headers,
    )
    client.post(f"/api/v1/departments/{d_eng['id']}/deactivate", headers=headers)

    search_d = client.get("/api/v1/departments?search=fin", headers=headers)
    assert search_d.status_code == 200
    assert search_d.json()["data"]["total"] == 1
    assert search_d.json()["data"]["items"][0]["code"] == "FIN"

    inactive_d = client.get("/api/v1/departments?is_active=false", headers=headers)
    assert inactive_d.status_code == 200
    assert inactive_d.json()["data"]["total"] == 1
    assert inactive_d.json()["data"]["items"][0]["code"] == "ENG"

    # Designations search & is_active
    g_qa = client.post(
        "/api/v1/designations",
        json={"code": "QA", "title": "Quality Assurance", "level": 2},
        headers=headers,
    ).json()["data"]
    client.post(
        "/api/v1/designations",
        json={"code": "SRE", "title": "Site Reliability Engineer", "level": 3},
        headers=headers,
    )
    client.post(f"/api/v1/designations/{g_qa['id']}/deactivate", headers=headers)

    search_g = client.get("/api/v1/designations?search=reliability", headers=headers)
    assert search_g.status_code == 200
    assert search_g.json()["data"]["total"] == 1
    assert search_g.json()["data"]["items"][0]["code"] == "SRE"

    active_g = client.get("/api/v1/designations?is_active=true", headers=headers)
    assert active_g.status_code == 200
    assert active_g.json()["data"]["total"] == 1
    assert active_g.json()["data"]["items"][0]["code"] == "SRE"
