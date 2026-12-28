import asyncio
from dataclasses import replace

import pytest
from fastapi.testclient import TestClient

from drp.core.security import PasswordService
from drp.main import app
from drp.modules.access_control.domain.entities.rbac import RoleScopeType
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import seed_rbac_data
from drp.modules.auth.domain.auth_user import AuthUser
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
from drp.modules.employees.presentation.dependencies import (
    get_employee_org_repository,
    get_employee_repository,
    get_employee_uow,
)
from drp.modules.organization.application.dto.organization_dto import (
    CreateBranchCommand,
    CreateDepartmentCommand,
)
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.application.use_cases.department_use_cases import (
    CreateDepartmentUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.modules.organization.presentation.dependencies import (
    get_organization_repository,
    get_organization_uow,
)
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware import security_headers as sec_headers_mod
from drp.shared.middleware.rate_limit import _default_backend

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_f15_env(request):
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()

    _, ho, _ = asyncio.run(BootstrapOrganizationUseCase(repository=org_repo).execute())
    blr = asyncio.run(
        CreateBranchUseCase(repository=org_repo).execute(
            CreateBranchCommand(code="BLR", name="Bengaluru Branch")
        )
    )
    dept_ho = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="HO-ENG", name="HO Engineering", branch_id=ho.id)
        )
    )
    dept_blr = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="BLR-ENG", name="BLR Engineering", branch_id=blr.id)
        )
    )

    asyncio.run(
        seed_rbac_data(
            rbac_repo,
            auth_repo,
            InMemoryUnitOfWork(),
            admin_email="admin@drpits.com",
            admin_password="AdminStrong#2026",
        )
    )

    request.node._ctx = {
        "org_repo": org_repo,
        "emp_repo": emp_repo,
        "auth_repo": auth_repo,
        "rbac_repo": rbac_repo,
        "ho": ho,
        "blr": blr,
        "dept_ho": dept_ho,
        "dept_blr": dept_blr,
    }

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_organization_repository] = lambda: org_repo
    app.dependency_overrides[get_organization_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_employee_org_repository] = lambda: org_repo
    app.dependency_overrides[get_employee_repository] = lambda: emp_repo
    app.dependency_overrides[get_employee_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_emp_repository] = lambda: emp_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    try:
        yield
    finally:
        app.dependency_overrides = prev


def _login(email: str, password: str) -> dict:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    return resp.json()["data"]


def test_m4_branch_level_idor_protection_for_branches_departments_and_users(request):
    ctx = request.node._ctx
    ho, blr = ctx["ho"], ctx["blr"]
    dept_ho, dept_blr = ctx["dept_ho"], ctx["dept_blr"]

    admin_tokens = _login("admin@drpits.com", "AdminStrong#2026")
    admin_headers = {"Authorization": f"Bearer {admin_tokens['access_token']}"}

    # Create a custom branch-scoped role holding branch, department, and user read permissions
    role = client.post(
        "/api/v1/roles",
        json={"code": "scoped_mgr", "name": "Scoped Manager", "scope_type": "branch"},
        headers=admin_headers,
    ).json()["data"]
    assert role["scope_type"] == RoleScopeType.BRANCH.value
    client.put(
        f"/api/v1/roles/{role['id']}/permissions",
        json={
            "permission_codes": [
                "branches:read",
                "branches:update",
                "departments:read",
                "departments:manage",
                "users:read",
            ]
        },
        headers=admin_headers,
    )

    ho_mgr = client.post(
        "/api/v1/users",
        json={"email": "ho-mgr@drpits.com", "password": "ManagerPass#2026"},
        headers=admin_headers,
    ).json()["data"]
    blr_user = client.post(
        "/api/v1/users",
        json={"email": "blr-user@drpits.com", "password": "BlrUserPass#2026"},
        headers=admin_headers,
    ).json()["data"]

    client.put(
        f"/api/v1/users/{ho_mgr['id']}/roles",
        json={
            "assignments": [
                {"role_id": role["id"], "scope_type": "branch", "scope_id": str(ho.id)}
            ]
        },
        headers=admin_headers,
    )
    client.put(
        f"/api/v1/users/{ho_mgr['id']}/branches",
        json={"branches": [{"branch_id": str(ho.id), "is_default": True, "can_manage": True}]},
        headers=admin_headers,
    )
    client.put(
        f"/api/v1/users/{blr_user['id']}/branches",
        json={"branches": [{"branch_id": str(blr.id), "is_default": True, "can_manage": False}]},
        headers=admin_headers,
    )

    ho_tokens = _login("ho-mgr@drpits.com", "ManagerPass#2026")
    ho_headers = {"Authorization": f"Bearer {ho_tokens['access_token']}"}

    # Authorized HO branch update succeeds; unauthorized BLR branch update is 403
    assert (
        client.patch(
            f"/api/v1/branches/{ho.id}", json={"name": "Head Office Main"}, headers=ho_headers
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/branches/{blr.id}", json={"name": "Hacked BLR"}, headers=ho_headers
        ).status_code
        == 403
    )

    # Department list & single-record cross-branch isolation
    depts_list = client.get("/api/v1/departments", headers=ho_headers)
    assert depts_list.status_code == 200
    assert {d["id"] for d in depts_list.json()["data"]["items"]} == {str(dept_ho.id)}

    assert (
        client.get(f"/api/v1/departments?branch_id={blr.id}", headers=ho_headers).status_code
        == 403
    )
    assert client.get(f"/api/v1/departments/{dept_ho.id}", headers=ho_headers).status_code == 200
    assert client.get(f"/api/v1/departments/{dept_blr.id}", headers=ho_headers).status_code == 403
    assert (
        client.patch(
            f"/api/v1/departments/{dept_blr.id}",
            json={"name": "Hacked Dept"},
            headers=ho_headers,
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/departments/{dept_ho.id}",
            json={"branch_id": str(blr.id)},
            headers=ho_headers,
        ).status_code
        == 403
    )

    # User single-record cross-branch IDOR protection
    assert client.get(f"/api/v1/users/{ho_mgr['id']}", headers=ho_headers).status_code == 200
    assert client.get(f"/api/v1/users/{blr_user['id']}", headers=ho_headers).status_code == 403
    assert client.get(f"/api/v1/users/{blr_user['id']}", headers=admin_headers).status_code == 200


def test_m1_csrf_origin_validation_on_refresh_and_logout(monkeypatch):
    monkeypatch.setattr(
        auth_routes.settings,
        "cors_origins",
        "https://www.drpits.com,http://localhost:3000",
    )
    tokens = _login("admin@drpits.com", "AdminStrong#2026")

    # Malicious origin rejected on refresh and logout
    evil_refresh = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
        headers={"Origin": "https://evil.example"},
    )
    assert evil_refresh.status_code == 403

    evil_logout = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": tokens["refresh_token"]},
        headers={
            "Authorization": f"Bearer {tokens['access_token']}",
            "Origin": "https://evil.example",
        },
    )
    assert evil_logout.status_code == 403

    # Trusted origin succeeds on refresh (browser response omits refresh_token in JSON)
    ok_refresh = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
        headers={"Origin": "https://www.drpits.com"},
    )
    assert ok_refresh.status_code == 200
    tokens2 = ok_refresh.json()["data"]
    assert "refresh_token" not in tokens2

    ok_logout = client.post(
        "/api/v1/auth/logout",
        json={},
        headers={
            "Authorization": f"Bearer {tokens2['access_token']}",
            "Origin": "https://www.drpits.com",
        },
    )
    assert ok_logout.status_code == 200


def test_m3_hsts_and_l3_validation_sanitization_and_l4_generic_inactive_error(
    monkeypatch, request
):
    ctx = request.node._ctx

    # M-3: HSTS attached in production
    monkeypatch.setattr(sec_headers_mod.settings, "environment", "production")
    resp = client.get("/api/v1/health")
    assert resp.headers.get("strict-transport-security") == "max-age=31536000; includeSubDomains"

    # L-3: Validation error omits rejected input values (e.g., short password)
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "not-an-email", "password": "SuperSecretBadPassword"},
    )
    assert bad.status_code == 422
    assert "SuperSecretBadPassword" not in bad.text
    for err in bad.json()["error"]["details"]["errors"]:
        assert "input" not in err

    # L-4: Inactive user returns generic invalid credentials error
    inactive = AuthUser.create(
        email="inactive@drpits.com",
        password_hash=PasswordService.hash_password("Pass#2026!"),
    )
    asyncio.run(ctx["auth_repo"].save_user(replace(inactive, is_active=False)))
    inactive_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@drpits.com", "password": "Pass#2026!"},
    )
    assert inactive_resp.status_code == 401
    assert inactive_resp.json()["error"]["message"] == "Invalid email or password."


def test_f15_2_2_department_create_deactivate_reactivate_and_company_wide_guards(request):
    ctx = request.node._ctx
    ho, blr = ctx["ho"], ctx["blr"]
    dept_ho, dept_blr = ctx["dept_ho"], ctx["dept_blr"]

    admin_tokens = _login("admin@drpits.com", "AdminStrong#2026")
    admin_headers = {"Authorization": f"Bearer {admin_tokens['access_token']}"}

    # Company Admin can create a company-wide department (branch_id=None)
    cw_dept = client.post(
        "/api/v1/departments",
        json={"code": "CW-EXEC", "name": "Executive", "branch_id": None},
        headers=admin_headers,
    )
    assert cw_dept.status_code == 201
    cw_dept_id = cw_dept.json()["data"]["id"]

    # Create branch-scoped manager for HO with departments:manage & users:manage
    role = client.post(
        "/api/v1/roles",
        json={"code": "ho_ops_mgr", "name": "HO Ops Manager", "scope_type": "branch"},
        headers=admin_headers,
    ).json()["data"]
    client.put(
        f"/api/v1/roles/{role['id']}/permissions",
        json={
            "permission_codes": [
                "departments:read",
                "departments:manage",
                "users:read",
                "users:manage",
            ]
        },
        headers=admin_headers,
    )
    ho_mgr = client.post(
        "/api/v1/users",
        json={"email": "ho-ops@drpits.com", "password": "HoOpsPass#2026"},
        headers=admin_headers,
    ).json()["data"]
    blr_user = client.post(
        "/api/v1/users",
        json={"email": "blr-only@drpits.com", "password": "BlrOnlyPass#2026"},
        headers=admin_headers,
    ).json()["data"]
    client.put(
        f"/api/v1/users/{ho_mgr['id']}/roles",
        json={
            "assignments": [
                {"role_id": role["id"], "scope_type": "branch", "scope_id": str(ho.id)}
            ]
        },
        headers=admin_headers,
    )
    client.put(
        f"/api/v1/users/{ho_mgr['id']}/branches",
        json={"branches": [{"branch_id": str(ho.id), "is_default": True, "can_manage": True}]},
        headers=admin_headers,
    )
    client.put(
        f"/api/v1/users/{blr_user['id']}/branches",
        json={"branches": [{"branch_id": str(blr.id), "is_default": True, "can_manage": False}]},
        headers=admin_headers,
    )

    ho_token = _login("ho-ops@drpits.com", "HoOpsPass#2026")["access_token"]
    ho_headers = {"Authorization": f"Bearer {ho_token}"}

    # 1. Authorized department creation in HO succeeds
    assert (
        client.post(
            "/api/v1/departments",
            json={"code": "HO-QA", "name": "HO QA", "branch_id": str(ho.id)},
            headers=ho_headers,
        ).status_code
        == 201
    )

    # 2. Unauthorized branch department creation (BLR) rejected
    assert (
        client.post(
            "/api/v1/departments",
            json={"code": "BLR-QA", "name": "BLR QA", "branch_id": str(blr.id)},
            headers=ho_headers,
        ).status_code
        == 403
    )

    # 3. Unauthorized company-wide department creation (branch_id=None) rejected
    assert (
        client.post(
            "/api/v1/departments",
            json={"code": "BAD-CW", "name": "Bad CW", "branch_id": None},
            headers=ho_headers,
        ).status_code
        == 403
    )

    # 4 & 5. Cross-branch deactivate and reactivate rejected
    assert (
        client.post(f"/api/v1/departments/{dept_blr.id}/deactivate", headers=ho_headers).status_code
        == 403
    )
    client.post(f"/api/v1/departments/{dept_blr.id}/deactivate", headers=admin_headers)
    assert (
        client.post(f"/api/v1/departments/{dept_blr.id}/reactivate", headers=ho_headers).status_code
        == 403
    )

    # 6. Branch-scoped user cannot update company-wide department or clear_branch
    assert (
        client.patch(
            f"/api/v1/departments/{cw_dept_id}",
            json={"name": "Hijacked Exec"},
            headers=ho_headers,
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/departments/{dept_ho.id}",
            json={"clear_branch": True},
            headers=ho_headers,
        ).status_code
        == 403
    )

    # 7 & 8. Unauthorized cross-branch user profile update & status update rejected
    assert (
        client.patch(
            f"/api/v1/users/{blr_user['id']}",
            json={"email": "hijack@drpits.com"},
            headers=ho_headers,
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/users/{blr_user['id']}/status",
            json={"is_active": False},
            headers=ho_headers,
        ).status_code
        == 403
    )


def test_f15_2_2_csrf_null_origin_and_missing_origin_with_cookie(monkeypatch):
    monkeypatch.setattr(
        auth_routes.settings,
        "cors_origins",
        "https://www.drpits.com,http://localhost:3000",
    )
    tokens = _login("admin@drpits.com", "AdminStrong#2026")

    # 9. Origin: null rejected
    null_origin_resp = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
        headers={"Origin": "null"},
    )
    assert null_origin_resp.status_code == 403

    # 10. Missing Origin when relying on refresh cookie rejected
    cookie_client = TestClient(app)
    cookie_client.cookies.set("drp_refresh_token", tokens["refresh_token"])
    no_origin_cookie_resp = cookie_client.post("/api/v1/auth/refresh", json={})
    assert no_origin_cookie_resp.status_code == 403

    # 11. Allowed Origin with refresh cookie succeeds
    allowed_cookie_resp = cookie_client.post(
        "/api/v1/auth/refresh",
        json={},
        headers={"Origin": "https://www.drpits.com"},
    )
    assert allowed_cookie_resp.status_code == 200


def test_f15_2_3_browser_cookie_only_refresh_contract(monkeypatch):
    monkeypatch.setattr(auth_routes.settings, "environment", "development")
    monkeypatch.setattr(
        auth_routes.settings,
        "cors_origins",
        "https://www.drpits.com,http://localhost:3000",
    )
    browser_client = TestClient(app)
    origin_hdr = {"Origin": "https://www.drpits.com"}

    # 1 & 2. Browser login sets HttpOnly cookie and omits refresh_token from JSON
    login_resp = browser_client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
        headers=origin_hdr,
    )
    assert login_resp.status_code == 200
    assert "refresh_token" not in login_resp.json()["data"]
    assert "httponly" in login_resp.headers.get("set-cookie", "").lower()
    old_cookie = browser_client.cookies.get("drp_refresh_token")
    assert old_cookie

    # 3 & 4. Browser refresh rotates HttpOnly cookie and omits refresh_token from JSON
    ref_resp = browser_client.post("/api/v1/auth/refresh", json={}, headers=origin_hdr)
    assert ref_resp.status_code == 200
    assert "refresh_token" not in ref_resp.json()["data"]
    new_access = ref_resp.json()["data"]["access_token"]
    new_cookie = browser_client.cookies.get("drp_refresh_token")
    assert new_cookie and new_cookie != old_cookie

    # 5. Old refresh cookie reuse is rejected (revokes family)
    replay_client = TestClient(app)
    replay_client.cookies.set("drp_refresh_token", old_cookie)
    replay_resp = replay_client.post("/api/v1/auth/refresh", json={}, headers=origin_hdr)
    assert replay_resp.status_code == 401

    # 6 & 7. Logout clears cookie and blocks subsequent refresh
    logout_resp = browser_client.post(
        "/api/v1/auth/logout",
        json={},
        headers={**origin_hdr, "Authorization": f"Bearer {new_access}"},
    )
    assert logout_resp.status_code == 200
    after_logout = browser_client.post("/api/v1/auth/refresh", json={}, headers=origin_hdr)
    assert after_logout.status_code == 401

    # 8. Missing cookie without body returns 401
    empty_client = TestClient(app)
    assert empty_client.post("/api/v1/auth/refresh", json={}, headers=origin_hdr).status_code == 401
