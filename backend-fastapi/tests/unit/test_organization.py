import asyncio

import pytest

from drp.core.exceptions import ConflictError, DomainError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    InMemoryAuditRepository,
)
from drp.modules.organization.application.dto.organization_dto import (
    BootstrapOrganizationCommand,
    CreateBranchCommand,
    CreateDepartmentCommand,
    CreateDesignationCommand,
    UpdateDepartmentCommand,
    UpdateDesignationCommand,
)
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
    DeactivateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.application.use_cases.department_use_cases import (
    CreateDepartmentUseCase,
    DeactivateDepartmentUseCase,
    UpdateDepartmentUseCase,
)
from drp.modules.organization.application.use_cases.designation_use_cases import (
    CreateDesignationUseCase,
    DeactivateDesignationUseCase,
    UpdateDesignationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.modules.organization.infrastructure.seed.bootstrap import (
    DEFAULT_DEPARTMENTS,
    DEFAULT_DESIGNATIONS,
    seed_organization_data,
)
from drp.shared.database.uow import InMemoryUnitOfWork


def test_bootstrap_organization_is_idempotent_with_dynamic_uuids():
    repo = InMemoryOrganizationRepository()
    uc = BootstrapOrganizationUseCase(repository=repo)

    c1, ho1, created1 = asyncio.run(uc.execute(BootstrapOrganizationCommand()))
    c2, ho2, created2 = asyncio.run(uc.execute(BootstrapOrganizationCommand()))

    assert created1 is True
    assert created2 is False
    assert c1.id == c2.id
    assert ho1.id == ho2.id
    assert ho1.is_head_office is True
    assert ho1.company_id == c1.id


def test_branch_rules_unique_code_single_head_office_and_safe_deactivation():
    repo = InMemoryOrganizationRepository()
    asyncio.run(BootstrapOrganizationUseCase(repository=repo).execute())

    create_uc = CreateBranchUseCase(repository=repo)
    deactivate_uc = DeactivateBranchUseCase(repository=repo)

    # Cannot create second Head Office
    with pytest.raises(ConflictError, match="Head Office"):
        asyncio.run(
            create_uc.execute(
                CreateBranchCommand(code="BLR", name="Bengaluru", is_head_office=True)
            )
        )

    blr = asyncio.run(create_uc.execute(CreateBranchCommand(code="blr", name="Bengaluru")))
    assert blr.code == "BLR"

    # Duplicate code rejected
    with pytest.raises(ConflictError, match="already exists"):
        asyncio.run(create_uc.execute(CreateBranchCommand(code="BLR", name="Dup")))

    # Cannot deactivate primary Head Office
    ho = asyncio.run(repo.get_head_office(blr.company_id))
    assert ho is not None
    with pytest.raises(DomainError, match="Head Office"):
        asyncio.run(deactivate_uc.execute(ho.id))

    # Referenced branch cannot be deactivated
    asyncio.run(
        CreateDepartmentUseCase(repository=repo).execute(
            CreateDepartmentCommand(code="ENG-BLR", name="BLR Engineering", branch_id=blr.id)
        )
    )
    with pytest.raises(ConflictError, match="referenced"):
        asyncio.run(deactivate_uc.execute(blr.id))


def test_department_cycle_detection_and_deactivation_guard():
    repo = InMemoryOrganizationRepository()
    asyncio.run(BootstrapOrganizationUseCase(repository=repo).execute())

    create_dept = CreateDepartmentUseCase(repository=repo)
    update_dept = UpdateDepartmentUseCase(repository=repo)
    deactivate_dept = DeactivateDepartmentUseCase(repository=repo)

    root = asyncio.run(create_dept.execute(CreateDepartmentCommand(code="ENG", name="Engineering")))
    child = asyncio.run(
        create_dept.execute(
            CreateDepartmentCommand(code="PLAT", name="Platform", parent_department_id=root.id)
        )
    )

    # Self-cycle rejected
    with pytest.raises(DomainError, match="cycle"):
        asyncio.run(
            update_dept.execute(root.id, UpdateDepartmentCommand(parent_department_id=root.id))
        )

    # Multi-hop cycle (root -> child -> root) rejected
    with pytest.raises(DomainError, match="cycle"):
        asyncio.run(
            update_dept.execute(root.id, UpdateDepartmentCommand(parent_department_id=child.id))
        )

    # Parent with active child cannot be deactivated
    with pytest.raises(ConflictError, match="child departments"):
        asyncio.run(deactivate_dept.execute(root.id))

    # Child can be deactivated, then parent can be deactivated
    deactivated_child = asyncio.run(deactivate_dept.execute(child.id))
    assert deactivated_child.is_active is False
    deactivated_root = asyncio.run(deactivate_dept.execute(root.id))
    assert deactivated_root.is_active is False


def test_designation_validation_and_duplicate_code():
    repo = InMemoryOrganizationRepository()
    asyncio.run(BootstrapOrganizationUseCase(repository=repo).execute())
    create_desig = CreateDesignationUseCase(repository=repo)

    swe = asyncio.run(
        create_desig.execute(CreateDesignationCommand(code="SWE2", title="Software Engineer II"))
    )
    assert swe.code == "SWE2"

    with pytest.raises(ConflictError, match="already exists"):
        asyncio.run(create_desig.execute(CreateDesignationCommand(code="swe2", title="Dup")))

    with pytest.raises(DomainError, match="level"):
        asyncio.run(
            create_desig.execute(CreateDesignationCommand(code="BAD", title="Bad", level=0))
        )


def test_seed_organization_data_is_idempotent():
    repo = InMemoryOrganizationRepository()
    uow = InMemoryUnitOfWork()

    first = asyncio.run(seed_organization_data(repo, uow))
    assert first["company_bootstrapped"] == 1
    assert first["departments_created"] == len(DEFAULT_DEPARTMENTS)
    assert first["designations_created"] == len(DEFAULT_DESIGNATIONS)

    second = asyncio.run(seed_organization_data(repo, uow))
    assert second["company_bootstrapped"] == 0
    assert second["departments_created"] == 0
    assert second["designations_created"] == 0


def test_department_and_designation_auditing_and_employee_deactivation_guards():
    repo = InMemoryOrganizationRepository()
    audit_repo = InMemoryAuditRepository()
    audit_svc = AuditService(audit_repo)
    _, ho, _ = asyncio.run(BootstrapOrganizationUseCase(repository=repo).execute())

    blr = asyncio.run(
        CreateBranchUseCase(repository=repo, audit_service=audit_svc).execute(
            CreateBranchCommand(code="BLR", name="Bengaluru")
        )
    )
    dept = asyncio.run(
        CreateDepartmentUseCase(repository=repo, audit_service=audit_svc).execute(
            CreateDepartmentCommand(code="SEC", name="Security")
        )
    )
    asyncio.run(
        UpdateDepartmentUseCase(repository=repo, audit_service=audit_svc).execute(
            dept.id, UpdateDepartmentCommand(name="InfoSec")
        )
    )
    desig = asyncio.run(
        CreateDesignationUseCase(repository=repo, audit_service=audit_svc).execute(
            CreateDesignationCommand(code="SEC1", title="Security Analyst", level=4)
        )
    )
    asyncio.run(
        UpdateDesignationUseCase(repository=repo, audit_service=audit_svc).execute(
            desig.id, UpdateDesignationCommand(title="Senior Security Analyst", level=5)
        )
    )
    asyncio.run(
        DeactivateDesignationUseCase(repository=repo, audit_service=audit_svc).execute(desig.id)
    )

    # Branch & department with active employees cannot be deactivated
    async def _has_emp(_id):
        return True

    with pytest.raises(ConflictError, match="active employees"):
        asyncio.run(
            DeactivateBranchUseCase(
                repository=repo, audit_service=audit_svc, has_active_employees=_has_emp
            ).execute(blr.id)
        )
    with pytest.raises(ConflictError, match="active employees"):
        asyncio.run(
            DeactivateDepartmentUseCase(
                repository=repo, audit_service=audit_svc, has_active_employees=_has_emp
            ).execute(dept.id)
        )

    # Without active employees, department deactivation succeeds and logs audit
    asyncio.run(
        DeactivateDepartmentUseCase(repository=repo, audit_service=audit_svc).execute(dept.id)
    )
    actions = {log.action for log in audit_repo._logs}
    assert {
        "organization.branch_created",
        "organization.department_created",
        "organization.department_updated",
        "organization.department_deactivated",
        "organization.designation_created",
        "organization.designation_updated",
        "organization.designation_deactivated",
    }.issubset(actions)
