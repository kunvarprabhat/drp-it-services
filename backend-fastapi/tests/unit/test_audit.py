import asyncio
from datetime import date
from uuid import uuid4

import pytest

from drp.core.exceptions import DomainError
from drp.core.security import PasswordService
from drp.modules.access_control.application.use_cases.rbac_use_cases import (
    AssignUserRolesUseCase,
    RoleAssignmentInput,
)
from drp.modules.access_control.domain.entities.rbac import Role, RoleScopeType
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.domain.redaction import redact_sensitive_data
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    InMemoryAuditRepository,
    SqlAlchemyAuditRepository,
)
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.employees.application.dto.employee_dto import CreateEmployeeCommand
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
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
from drp.shared.database.uow import SqlAlchemyUnitOfWork
from drp.shared.permissions.rbac import AuthPrincipal


def test_recursive_sensitive_data_redaction():
    raw = {
        "email": "user@drpits.com",
        "password": "PlainPassword123",
        "nested": {
            "password_hash": "$argon2id$...",
            "refresh_token": "eyJhbGci...",
            "api_key": "re_12345",
            "safe_field": "visible",
        },
        "items": [{"access_token": "tok", "name": "ok"}],
    }
    redacted = redact_sensitive_data(raw)
    assert redacted["email"] == "user@drpits.com"
    assert redacted["password"] == "[REDACTED]"
    assert redacted["nested"]["password_hash"] == "[REDACTED]"
    assert redacted["nested"]["refresh_token"] == "[REDACTED]"
    assert redacted["nested"]["api_key"] == "[REDACTED]"
    assert redacted["nested"]["safe_field"] == "visible"
    assert redacted["items"][0]["access_token"] == "[REDACTED]"
    assert redacted["items"][0]["name"] == "ok"


def test_audit_repository_is_append_only():
    for repo_cls in (InMemoryAuditRepository, SqlAlchemyAuditRepository):
        assert not hasattr(repo_cls, "update")
        assert not hasattr(repo_cls, "delete")


def test_audit_rolls_back_with_failed_uow():
    class FailingUoW:
        def __init__(self, audit_repo: InMemoryAuditRepository) -> None:
            self._audit_repo = audit_repo
            self._snapshot: int = 0

        async def __aenter__(self):
            self._snapshot = len(self._audit_repo._logs)
            return self

        async def __aexit__(self, exc_type, exc_val, exc_tb):
            if exc_type is not None:
                await self.rollback()

        async def commit(self) -> None:
            raise RuntimeError("commit failed")

        async def rollback(self) -> None:
            del self._audit_repo._logs[self._snapshot :]

    org_repo = InMemoryOrganizationRepository()
    _, ho, _ = asyncio.run(BootstrapOrganizationUseCase(repository=org_repo).execute())
    emp_repo = InMemoryEmployeeRepository()
    audit_repo = InMemoryAuditRepository()
    audit_svc = AuditService(audit_repo)
    uow = FailingUoW(audit_repo)

    uc = CreateEmployeeUseCase(
        emp_repo=emp_repo,
        org_repo=org_repo,
        uow=uow,
        audit_service=audit_svc,
    )
    with pytest.raises(RuntimeError, match="commit failed"):
        asyncio.run(
            uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-FAIL",
                    first_name="Fail",
                    last_name="Test",
                    phone="+91 9000000000",
                    joining_date=date(2025, 1, 1),
                    primary_branch_id=ho.id,
                )
            )
        )
    assert len(audit_repo._logs) == 0


def test_role_assignment_rejects_scope_type_mismatch():
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    org_repo = InMemoryOrganizationRepository()

    user = AuthUser.create(
        email="user@drpits.com",
        password_hash=PasswordService.hash_password("Pass#2026!"),
    )
    asyncio.run(auth_repo.save_user(user))

    branch_role = Role.create(
        code="branch_manager",
        name="Branch Manager",
        scope_type=RoleScopeType.BRANCH,
    )
    asyncio.run(rbac_repo.save_role(branch_role))

    admin_actor = AuthPrincipal(user_id=str(uuid4()), is_company_admin=True, is_company_wide=True)
    uc = AssignUserRolesUseCase(auth_repo=auth_repo, rbac_repo=rbac_repo, org_repo=org_repo)

    with pytest.raises(DomainError, match="scope_type='branch'"):
        asyncio.run(
            uc.execute(
                target_user_id=user.id,
                assignments=[
                    RoleAssignmentInput(
                        role_id=branch_role.id,
                        scope_type=RoleScopeType.COMPANY,
                        scope_id=None,
                    )
                ],
                actor=admin_actor,
            )
        )
    assert SqlAlchemyUnitOfWork is not None
