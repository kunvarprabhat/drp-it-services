import asyncio
from uuid import UUID, uuid4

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
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.employees.presentation.dependencies import (
    get_employee_org_repository,
    get_employee_repository,
    get_employee_uow,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.modules.organization.presentation import routes as org_routes
from drp.modules.organization.presentation.dependencies import (
    get_organization_repository,
    get_organization_uow,
)
from drp.shared.database.audit_context import get_actor_id
from drp.shared.database.uow import InMemoryUnitOfWork

client = TestClient(app)


@pytest.fixture(autouse=True)
def _isolated_employee_repos(request):
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    admin = AuthUser.create(
        email="hr-admin@drpits.com",
        password_hash=PasswordService.hash_password("AdminPass#2026"),
        is_company_admin=True,
    )
    asyncio.run(auth_repo.save_user(admin))
    request.node._admin_id = admin.id

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_organization_repository] = lambda: org_repo
    app.dependency_overrides[get_organization_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_employee_org_repository] = lambda: org_repo
    app.dependency_overrides[get_employee_repository] = lambda: emp_repo
    app.dependency_overrides[get_employee_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    try:
        yield
    finally:
        app.dependency_overrides = prev


def _auth_headers(actor_id: UUID) -> dict[str, str]:
    token = TokenService.create_access_token(str(actor_id))
    return {"Authorization": f"Bearer {token}"}


def test_employee_endpoints_reject_unauthenticated_requests():
    emp_id = uuid4()
    assert client.get("/api/v1/employees").status_code == 401
    assert client.post("/api/v1/employees", json={}).status_code == 401
    assert client.get(f"/api/v1/employees/{emp_id}").status_code == 401
    assert client.patch(f"/api/v1/employees/{emp_id}", json={}).status_code == 401
    assert client.post(f"/api/v1/employees/{emp_id}/deactivate").status_code == 401
    assert client.post(f"/api/v1/employees/{emp_id}/reactivate").status_code == 401
    assert client.post(f"/api/v1/employees/{emp_id}/terminate", json={}).status_code == 401


def test_employee_api_lifecycle_and_actor_attribution(monkeypatch, request):
    monkeypatch.setattr(org_routes.settings, "environment", "development")
    headers = _auth_headers(request.node._admin_id)

    # Bootstrap company + Head Office
    boot = client.post("/api/v1/erp/bootstrap", json={}, headers=headers)
    assert boot.status_code == 200
    ho_id = boot.json()["data"]["head_office"]["id"]

    # Create employee
    created = client.post(
        "/api/v1/employees",
        json={
            "employee_code": "DRP-E01",
            "first_name": "Rohan",
            "last_name": "Kapoor",
            "work_email": "rohan@drpits.com",
            "phone": "+91 9811111111",
            "joining_date": "2025-03-01",
            "primary_branch_id": ho_id,
        },
        headers=headers,
    )
    assert created.status_code == 201
    emp_id = created.json()["data"]["id"]
    assert created.json()["data"]["employment_status"] == "active"
    # Actor context must be reset after request completes
    assert get_actor_id() is None

    # List & filter
    listed = client.get(
        f"/api/v1/employees?branch_id={ho_id}&search=rohan&page=1&page_size=10",
        headers=headers,
    )
    assert listed.status_code == 200
    assert listed.json()["data"]["total"] == 1

    # Update
    updated = client.patch(
        f"/api/v1/employees/{emp_id}",
        json={"city": "Noida"},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["data"]["city"] == "Noida"

    # Deactivate & Reactivate
    deact = client.post(f"/api/v1/employees/{emp_id}/deactivate", headers=headers)
    assert deact.status_code == 200
    assert deact.json()["data"]["employment_status"] == "inactive"

    react = client.post(f"/api/v1/employees/{emp_id}/reactivate", headers=headers)
    assert react.status_code == 200
    assert react.json()["data"]["employment_status"] == "active"

    # Terminate
    term = client.post(
        f"/api/v1/employees/{emp_id}/terminate",
        json={"termination_date": "2025-12-01", "termination_reason": "Contract ended"},
        headers=headers,
    )
    assert term.status_code == 200
    assert term.json()["data"]["employment_status"] == "terminated"
    assert term.json()["data"]["is_active"] is False
