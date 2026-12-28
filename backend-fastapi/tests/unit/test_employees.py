import asyncio
from datetime import date
from uuid import uuid4

import pytest

from drp.core.exceptions import ConflictError, DomainError, NotFoundError
from drp.modules.employees.application.dto.employee_dto import (
    CreateEmployeeCommand,
    ListEmployeesQuery,
    TerminateEmployeeCommand,
    UpdateEmployeeCommand,
)
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
    DeactivateEmployeeUseCase,
    GetEmployeeUseCase,
    ListEmployeesUseCase,
    ReactivateEmployeeUseCase,
    TerminateEmployeeUseCase,
    UpdateEmployeeUseCase,
)
from drp.modules.employees.domain.entities.employee import EmploymentStatus
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.organization.application.dto.organization_dto import (
    CreateBranchCommand,
    CreateDepartmentCommand,
    CreateDesignationCommand,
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
from drp.modules.organization.application.use_cases.designation_use_cases import (
    CreateDesignationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)


def _setup_org():
    org_repo = InMemoryOrganizationRepository()
    _, ho, _ = asyncio.run(BootstrapOrganizationUseCase(repository=org_repo).execute())
    blr = asyncio.run(
        CreateBranchUseCase(repository=org_repo).execute(
            CreateBranchCommand(code="BLR", name="Bengaluru")
        )
    )
    ho_dept = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="ENG-HO", name="HO Engineering", branch_id=ho.id)
        )
    )
    blr_dept = asyncio.run(
        CreateDepartmentUseCase(repository=org_repo).execute(
            CreateDepartmentCommand(code="ENG-BLR", name="BLR Engineering", branch_id=blr.id)
        )
    )
    desig = asyncio.run(
        CreateDesignationUseCase(repository=org_repo).execute(
            CreateDesignationCommand(code="SWE", title="Software Engineer", level=4)
        )
    )
    return org_repo, ho, blr, ho_dept, blr_dept, desig


def test_create_get_and_duplicate_employee_checks():
    org_repo, ho, _, ho_dept, _, desig = _setup_org()
    emp_repo = InMemoryEmployeeRepository()
    create_uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)
    get_uc = GetEmployeeUseCase(emp_repo=emp_repo)

    emp = asyncio.run(
        create_uc.execute(
            CreateEmployeeCommand(
                employee_code="drp-001",
                first_name="Aarav",
                last_name="Sharma",
                work_email="Aarav@drpits.com",
                phone="+91 9876543210",
                joining_date=date(2025, 1, 15),
                primary_branch_id=ho.id,
                department_id=ho_dept.id,
                designation_id=desig.id,
            )
        )
    )
    assert emp.employee_code == "DRP-001"
    assert emp.work_email == "aarav@drpits.com"
    assert asyncio.run(get_uc.execute(emp.id)).id == emp.id

    # Duplicate employee_code
    with pytest.raises(ConflictError, match="employee_code|code"):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-001",
                    first_name="Other",
                    last_name="User",
                    phone="+91 9000000000",
                    joining_date=date(2025, 2, 1),
                    primary_branch_id=ho.id,
                )
            )
        )

    # Duplicate work_email
    with pytest.raises(ConflictError, match="work_email"):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-002",
                    first_name="Other",
                    last_name="User",
                    work_email="aarav@drpits.com",
                    phone="+91 9000000000",
                    joining_date=date(2025, 2, 1),
                    primary_branch_id=ho.id,
                )
            )
        )


def test_employee_rejects_invalid_branch_and_incompatible_department():
    org_repo, ho, _, _, blr_dept, _ = _setup_org()
    emp_repo = InMemoryEmployeeRepository()
    create_uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)

    # Invalid branch
    with pytest.raises(NotFoundError, match="branch"):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-003",
                    first_name="Test",
                    last_name="User",
                    phone="+91 9000000000",
                    joining_date=date(2025, 2, 1),
                    primary_branch_id=uuid4(),
                )
            )
        )

    # Incompatible department (BLR department assigned to HO employee)
    with pytest.raises(DomainError, match="different branch"):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-004",
                    first_name="Test",
                    last_name="User",
                    phone="+91 9000000000",
                    joining_date=date(2025, 2, 1),
                    primary_branch_id=ho.id,
                    department_id=blr_dept.id,
                )
            )
        )


def test_employee_manager_validation_and_cycle_rejection():
    org_repo, ho, _, _, _, _ = _setup_org()
    emp_repo = InMemoryEmployeeRepository()
    create_uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)
    update_uc = UpdateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)

    # Invalid manager on create
    with pytest.raises(NotFoundError, match="manager"):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code="DRP-010",
                    first_name="Lead",
                    last_name="One",
                    phone="+91 9000000000",
                    joining_date=date(2025, 1, 1),
                    primary_branch_id=ho.id,
                    manager_id=uuid4(),
                )
            )
        )

    mgr = asyncio.run(
        create_uc.execute(
            CreateEmployeeCommand(
                employee_code="DRP-010",
                first_name="Lead",
                last_name="One",
                phone="+91 9000000000",
                joining_date=date(2025, 1, 1),
                primary_branch_id=ho.id,
            )
        )
    )
    sub = asyncio.run(
        create_uc.execute(
            CreateEmployeeCommand(
                employee_code="DRP-011",
                first_name="Dev",
                last_name="Two",
                phone="+91 9000000001",
                joining_date=date(2025, 1, 2),
                primary_branch_id=ho.id,
                manager_id=mgr.id,
            )
        )
    )

    # Self-manager rejection
    with pytest.raises(DomainError, match="own reporting manager"):
        asyncio.run(update_uc.execute(mgr.id, UpdateEmployeeCommand(manager_id=mgr.id)))

    # Manager cycle rejection (mgr -> sub -> mgr)
    with pytest.raises(DomainError, match="cycle"):
        asyncio.run(update_uc.execute(mgr.id, UpdateEmployeeCommand(manager_id=sub.id)))


def test_employee_lifecycle_deactivate_reactivate_and_terminate():
    org_repo, ho, _, _, _, _ = _setup_org()
    emp_repo = InMemoryEmployeeRepository()
    create_uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)
    deact_uc = DeactivateEmployeeUseCase(emp_repo=emp_repo)
    react_uc = ReactivateEmployeeUseCase(emp_repo=emp_repo)
    term_uc = TerminateEmployeeUseCase(emp_repo=emp_repo)

    emp = asyncio.run(
        create_uc.execute(
            CreateEmployeeCommand(
                employee_code="DRP-020",
                first_name="Priya",
                last_name="Verma",
                phone="+91 9000000002",
                joining_date=date(2025, 1, 10),
                primary_branch_id=ho.id,
            )
        )
    )

    inactive = asyncio.run(deact_uc.execute(emp.id))
    assert inactive.is_active is False
    assert inactive.employment_status == EmploymentStatus.INACTIVE

    active = asyncio.run(react_uc.execute(emp.id))
    assert active.is_active is True
    assert active.employment_status == EmploymentStatus.ACTIVE

    with pytest.raises(DomainError, match="earlier than joining date"):
        asyncio.run(
            term_uc.execute(
                emp.id,
                TerminateEmployeeCommand(
                    termination_date=date(2024, 12, 31),
                    termination_reason="Invalid date",
                ),
            )
        )

    terminated = asyncio.run(
        term_uc.execute(
            emp.id,
            TerminateEmployeeCommand(
                termination_date=date(2025, 6, 30),
                termination_reason="Resignation",
            ),
        )
    )
    assert terminated.is_active is False
    assert terminated.employment_status == EmploymentStatus.TERMINATED
    assert terminated.termination_date == date(2025, 6, 30)
    assert terminated.termination_reason == "Resignation"

    # Terminated employee cannot be reactivated
    with pytest.raises(DomainError, match="Terminated"):
        asyncio.run(react_uc.execute(emp.id))


def test_employee_search_branch_filter_and_pagination():
    org_repo, ho, blr, _, _, _ = _setup_org()
    emp_repo = InMemoryEmployeeRepository()
    create_uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo)
    list_uc = ListEmployeesUseCase(emp_repo=emp_repo)

    for idx, (branch, name) in enumerate(
        [(ho, "Alpha"), (ho, "Beta"), (blr, "Gamma")], start=1
    ):
        asyncio.run(
            create_uc.execute(
                CreateEmployeeCommand(
                    employee_code=f"DRP-10{idx}",
                    first_name=name,
                    last_name="Engineer",
                    phone=f"+91 900000001{idx}",
                    joining_date=date(2025, 1, idx),
                    primary_branch_id=branch.id,
                )
            )
        )

    ho_items, ho_total = asyncio.run(
        list_uc.execute(ListEmployeesQuery(offset=0, limit=10, branch_id=ho.id))
    )
    assert ho_total == 2
    assert {e.first_name for e in ho_items} == {"Alpha", "Beta"}

    search_items, search_total = asyncio.run(
        list_uc.execute(ListEmployeesQuery(offset=0, limit=10, search="gamma"))
    )
    assert search_total == 1
    assert search_items[0].first_name == "Gamma"

    paged, total = asyncio.run(list_uc.execute(ListEmployeesQuery(offset=1, limit=1)))
    assert total == 3
    assert len(paged) == 1
    assert paged[0].employee_code == "DRP-102"
