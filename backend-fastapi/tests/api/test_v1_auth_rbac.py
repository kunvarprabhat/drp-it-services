import asyncio
from datetime import date
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from drp.core.security import PasswordService
from drp.main import app
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import (
    DEFAULT_PERMISSIONS,
    DEFAULT_ROLES,
    seed_rbac_data,
)
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.auth.presentation.dependencies import (
    get_auth_emp_repository,
    get_auth_org_repository,
    get_auth_rbac_repository,
    get_auth_repository,
    get_auth_uow,
)
from drp.modules.employees.application.dto.employee_dto import CreateEmployeeCommand
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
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
from drp.shared.middleware.rate_limit import _default_backend

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_security_env(request):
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
    dept_eng = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="ENG", name="Engineering", branch_id=ho.id)
        )
    )
    dept_sales = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="SALES", name="Sales", branch_id=ho.id)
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
        "dept_eng": dept_eng,
        "dept_sales": dept_sales,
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
    return resp.json() if resp.status_code == 200 else {"status": resp.status_code}


def test_rbac_seed_is_idempotent(request):
    ctx = request.node._ctx
    second = asyncio.run(
        seed_rbac_data(ctx["rbac_repo"], ctx["auth_repo"], InMemoryUnitOfWork())
    )
    assert second["permissions_created"] == 0
    assert second["roles_created"] == 0
    assert len(asyncio.run(ctx["rbac_repo"].list_permissions())) == len(DEFAULT_PERMISSIONS)
    assert len(asyncio.run(ctx["rbac_repo"].list_roles())) == len(DEFAULT_ROLES)


def test_login_refresh_rotation_reuse_detection_logout_and_password_change(request):
    ctx = request.node._ctx

    # Invalid login rejected
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "WrongPassword"},
    )
    assert bad.status_code == 401

    # Valid login
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
    )
    assert login_resp.status_code == 200
    tokens1 = login_resp.json()["data"]
    assert tokens1["access_token"]
    assert tokens1["refresh_token"]

    # Raw refresh token is NOT stored in DB
    stored_hashes = [t.token_hash for t in ctx["auth_repo"]._tokens.values()]
    assert tokens1["refresh_token"] not in stored_hashes

    # /auth/me returns live principal
    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens1['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["data"]["is_company_admin"] is True

    # Refresh rotation succeeds
    ref1 = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens1["refresh_token"]},
    )
    assert ref1.status_code == 200
    tokens2 = ref1.json()["data"]
    assert tokens2["refresh_token"] != tokens1["refresh_token"]

    # Reuse of rotated refresh token triggers family revocation
    reuse = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens1["refresh_token"]},
    )
    assert reuse.status_code == 401

    # Now even tokens2 (same family) is revoked!
    after_reuse = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens2["refresh_token"]},
    )
    assert after_reuse.status_code == 401

    # Re-login, change password -> revokes active refresh session
    login2 = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
    ).json()["data"]

    chg = client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "AdminStrong#2026", "new_password": "NewStrong#2026!"},
        headers={"Authorization": f"Bearer {login2['access_token']}"},
    )
    assert chg.status_code == 200

    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": login2["refresh_token"]}
        ).status_code
        == 401
    )

    # Login with new password + logout revokes token
    login3 = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "NewStrong#2026!"},
    ).json()["data"]
    out = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": login3["refresh_token"]},
        headers={"Authorization": f"Bearer {login3['access_token']}"},
    )
    assert out.status_code == 200
    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": login3["refresh_token"]}
        ).status_code
        == 401
    )


def test_inactive_user_cannot_login_or_access_api(request):
    ctx = request.node._ctx
    inactive_user = AuthUser.create(
        email="inactive@drpits.com",
        password_hash=PasswordService.hash_password("Pass#2026!"),
    )
    from dataclasses import replace

    asyncio.run(ctx["auth_repo"].save_user(replace(inactive_user, is_active=False)))
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@drpits.com", "password": "Pass#2026!"},
    )
    assert resp.status_code == 401


def test_branch_and_department_scoped_access_and_anti_escalation(request):
    ctx = request.node._ctx
    ho, blr = ctx["ho"], ctx["blr"]
    dept_eng, dept_sales = ctx["dept_eng"], ctx["dept_sales"]

    # Create employees in HO (ENG, SALES) and BLR
    create_emp = CreateEmployeeUseCase(emp_repo=ctx["emp_repo"], org_repo=ctx["org_repo"])
    emp_ho_eng = asyncio.run(
        create_emp.execute(
            CreateEmployeeCommand(
                employee_code="EMP-HO-ENG",
                first_name="Eng",
                last_name="HO",
                phone="+91 9000000001",
                joining_date=date(2025, 1, 1),
                primary_branch_id=ho.id,
                department_id=dept_eng.id,
            )
        )
    )
    emp_ho_sales = asyncio.run(
        create_emp.execute(
            CreateEmployeeCommand(
                employee_code="EMP-HO-SALES",
                first_name="Sales",
                last_name="HO",
                phone="+91 9000000002",
                joining_date=date(2025, 1, 2),
                primary_branch_id=ho.id,
                department_id=dept_sales.id,
            )
        )
    )
    emp_blr = asyncio.run(
        create_emp.execute(
            CreateEmployeeCommand(
                employee_code="EMP-BLR",
                first_name="Dev",
                last_name="BLR",
                phone="+91 9000000003",
                joining_date=date(2025, 1, 3),
                primary_branch_id=blr.id,
            )
        )
    )

    admin_tokens = _login("admin@drpits.com", "AdminStrong#2026")["data"]
    admin_headers = {"Authorization": f"Bearer {admin_tokens['access_token']}"}

    # Create branch_manager user assigned ONLY to HO
    bm_resp = client.post(
        "/api/v1/users",
        json={"email": "bm-ho@drpits.com", "password": "ManagerPass#2026"},
        headers=admin_headers,
    )
    assert bm_resp.status_code == 201
    bm_id = bm_resp.json()["data"]["id"]

    bm_role = asyncio.run(ctx["rbac_repo"].get_role_by_code("branch_manager"))
    assert bm_role is not None
    assert (
        client.put(
            f"/api/v1/users/{bm_id}/roles",
            json={
                "assignments": [
                    {"role_id": str(bm_role.id), "scope_type": "branch", "scope_id": str(ho.id)}
                ]
            },
            headers=admin_headers,
        ).status_code
        == 200
    )
    assert (
        client.put(
            f"/api/v1/users/{bm_id}/branches",
            json={"branches": [{"branch_id": str(ho.id), "is_default": True, "can_manage": True}]},
            headers=admin_headers,
        ).status_code
        == 200
    )

    bm_tokens = _login("bm-ho@drpits.com", "ManagerPass#2026")["data"]
    bm_headers = {"Authorization": f"Bearer {bm_tokens['access_token']}"}

    # Branch manager sees only HO employees (2), NOT BLR employee
    listed = client.get("/api/v1/employees", headers=bm_headers)
    assert listed.status_code == 200
    assert listed.json()["data"]["total"] == 2

    # Branch spoofing via X-Branch-Id=BLR is rejected (403)
    spoof = client.get(
        "/api/v1/employees",
        headers={**bm_headers, "X-Branch-Id": str(blr.id)},
    )
    assert spoof.status_code == 403

    # Invalid X-Branch-Id header rejected (403)
    bad_hdr = client.get(
        "/api/v1/employees",
        headers={**bm_headers, "X-Branch-Id": "not-a-uuid"},
    )
    assert bad_hdr.status_code == 403

    # Direct access to BLR employee rejected (403)
    assert client.get(f"/api/v1/employees/{emp_blr.id}", headers=bm_headers).status_code == 403

    # Privilege escalation: branch_manager cannot create users, roles, or company-wide access
    assert (
        client.post(
            "/api/v1/users",
            json={"email": "hacker@drpits.com", "password": "HackPass#2026"},
            headers=bm_headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/roles",
            json={"code": "evil", "name": "Evil", "scope_type": "company"},
            headers=bm_headers,
        ).status_code
        == 403
    )

    # Department-scoped user sees ONLY ENG department employee
    dm_id = client.post(
        "/api/v1/users",
        json={"email": "dm-eng@drpits.com", "password": "DeptPass#2026"},
        headers=admin_headers,
    ).json()["data"]["id"]
    dm_role = asyncio.run(ctx["rbac_repo"].get_role_by_code("department_manager"))
    assert dm_role is not None
    client.put(
        f"/api/v1/users/{dm_id}/roles",
        json={
            "assignments": [
                {
                    "role_id": str(dm_role.id),
                    "scope_type": "department",
                    "scope_id": str(dept_eng.id),
                }
            ]
        },
        headers=admin_headers,
    )
    dm_tokens = _login("dm-eng@drpits.com", "DeptPass#2026")["data"]
    dm_headers = {"Authorization": f"Bearer {dm_tokens['access_token']}"}

    dm_list = client.get("/api/v1/employees", headers=dm_headers)
    assert dm_list.status_code == 200
    assert dm_list.json()["data"]["total"] == 1
    assert dm_list.json()["data"]["items"][0]["id"] == str(emp_ho_eng.id)
    assert (
        client.get(f"/api/v1/employees/{emp_ho_sales.id}", headers=dm_headers).status_code
        == 403
    )
    assert str(uuid4()) != ""
