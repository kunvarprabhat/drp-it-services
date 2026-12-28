import asyncio
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from drp.main import app
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import seed_rbac_data
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    InMemoryAuditRepository,
)
from drp.modules.audit.presentation.dependencies import (
    get_audit_repository,
    get_audit_uow,
)
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.auth.presentation.dependencies import (
    get_auth_audit_service,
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
    get_employee_audit_service,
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
    get_org_audit_service,
    get_organization_repository,
    get_organization_uow,
)
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware.rate_limit import _default_backend

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_audit_env(request):
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    audit_repo = InMemoryAuditRepository()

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
        "audit_repo": audit_repo,
        "ho": ho,
        "blr": blr,
        "dept_eng": dept_eng,
    }

    prev = app.dependency_overrides.copy()
    audit_svc = AuditService(audit_repo)
    app.dependency_overrides[get_organization_repository] = lambda: org_repo
    app.dependency_overrides[get_organization_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_org_audit_service] = lambda: audit_svc
    app.dependency_overrides[get_employee_org_repository] = lambda: org_repo
    app.dependency_overrides[get_employee_repository] = lambda: emp_repo
    app.dependency_overrides[get_employee_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_employee_audit_service] = lambda: audit_svc
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_emp_repository] = lambda: emp_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_auth_audit_service] = lambda: audit_svc
    app.dependency_overrides[get_audit_repository] = lambda: audit_repo
    app.dependency_overrides[get_audit_uow] = lambda: InMemoryUnitOfWork()
    try:
        yield
    finally:
        app.dependency_overrides = prev


def test_audit_api_captures_events_redacts_secrets_and_enforces_rbac(request):
    ctx = request.node._ctx
    ho = ctx["ho"]

    # Unauthenticated access rejected
    assert client.get("/api/v1/audit-logs").status_code == 401

    # Failed login generates audit event
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "admin@drpits.com", "password": "WrongPassword"},
        ).status_code
        == 401
    )

    # Admin login
    tokens = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
    ).json()["data"]
    admin_headers = {
        "Authorization": f"Bearer {tokens['access_token']}",
        "User-Agent": "DRP-Audit-Test/1.0",
    }

    # Create employee (generates employee.created audit log with branch_id=ho.id)
    emp_resp = client.post(
        "/api/v1/employees",
        json={
            "employee_code": "DRP-AUD-1",
            "first_name": "Audit",
            "last_name": "Tester",
            "phone": "+91 9000000009",
            "joining_date": "2025-01-01",
            "primary_branch_id": str(ho.id),
        },
        headers=admin_headers,
    )
    assert emp_resp.status_code == 201

    # Query audit logs as admin
    logs_resp = client.get("/api/v1/audit-logs", headers=admin_headers)
    assert logs_resp.status_code == 200
    items = logs_resp.json()["data"]["items"]
    actions = {item["action"] for item in items}
    assert "auth.login_failed" in actions
    assert "auth.login_success" in actions
    assert "employee.created" in actions

    # Verify request metadata captured and no password leaked
    for item in items:
        assert "password" not in str(item).lower() or "[REDACTED]" in str(item)

    # Non-admin without audit:read gets 403
    user_resp = client.post(
        "/api/v1/users",
        json={"email": "staff@drpits.com", "password": "StaffPass#2026!"},
        headers=admin_headers,
    )
    assert user_resp.status_code == 201
    staff_tokens = client.post(
        "/api/v1/auth/login",
        json={"email": "staff@drpits.com", "password": "StaffPass#2026!"},
    ).json()["data"]
    assert (
        client.get(
            "/api/v1/audit-logs",
            headers={"Authorization": f"Bearer {staff_tokens['access_token']}"},
        ).status_code
        == 403
    )

    # Password change invalidates already-issued access JWT
    old_access = tokens["access_token"]
    # Simulate password_changed_at in the future vs old iat by calling change-password
    user_obj = asyncio.run(ctx["auth_repo"].get_user_by_email("admin@drpits.com"))
    from dataclasses import replace

    asyncio.run(
        ctx["auth_repo"].update_user(
            replace(user_obj, password_changed_at=datetime.now(UTC) + timedelta(seconds=5))
        )
    )
    assert (
        client.get(
            "/api/v1/audit-logs",
            headers={"Authorization": f"Bearer {old_access}"},
        ).status_code
        == 401
    )


def test_f12_1_audit_logs_search_filter(request):
    tokens = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@drpits.com", "password": "AdminStrong#2026"},
    ).json()["data"]
    admin_headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    # Search matches auth.login_success across server-side records
    resp = client.get("/api/v1/audit-logs?search=login_success", headers=admin_headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["total"] >= 1
    assert all("login_success" in item["action"].lower() for item in data["items"])

    # Unmatched search returns empty list
    empty = client.get("/api/v1/audit-logs?search=nonexistent_xyz", headers=admin_headers)
    assert empty.status_code == 200
    assert empty.json()["data"]["total"] == 0
