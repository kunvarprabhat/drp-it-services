from collections.abc import AsyncGenerator

from fastapi import Depends

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    SqlAlchemyAuditRepository,
)
from drp.modules.audit.presentation.dependencies import _in_memory_audit_repo
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
    DeactivateEmployeeUseCase,
    GetEmployeeUseCase,
    ListEmployeesUseCase,
    ReactivateEmployeeUseCase,
    TerminateEmployeeUseCase,
    UpdateEmployeeUseCase,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
    SqlAlchemyEmployeeRepository,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    SqlAlchemyOrganizationRepository,
)
from drp.modules.organization.presentation.dependencies import _in_memory_org_repo
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork

_in_memory_emp_repo = InMemoryEmployeeRepository()


async def get_employee_uow() -> AsyncGenerator[UnitOfWork, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        yield InMemoryUnitOfWork()
        return
    async with session_factory() as session:
        yield SqlAlchemyUnitOfWork(session)


def get_employee_repository(
    uow: UnitOfWork = Depends(get_employee_uow),
) -> EmployeeRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyEmployeeRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_emp_repo


def get_employee_org_repository(
    uow: UnitOfWork = Depends(get_employee_uow),
) -> OrganizationRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyOrganizationRepository(uow.session)
    return _in_memory_org_repo


def get_employee_audit_service(
    uow: UnitOfWork = Depends(get_employee_uow),
) -> AuditService:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return AuditService(SqlAlchemyAuditRepository(uow.session))
    return AuditService(_in_memory_audit_repo)


def create_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    org_repo: OrganizationRepository = Depends(get_employee_org_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit_service: AuditService = Depends(get_employee_audit_service),
) -> CreateEmployeeUseCase:
    return CreateEmployeeUseCase(
        emp_repo=emp_repo, org_repo=org_repo, uow=uow, audit_service=audit_service
    )


def get_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
) -> GetEmployeeUseCase:
    return GetEmployeeUseCase(emp_repo=emp_repo, uow=uow)


def list_employees_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
) -> ListEmployeesUseCase:
    return ListEmployeesUseCase(emp_repo=emp_repo, uow=uow)


def update_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    org_repo: OrganizationRepository = Depends(get_employee_org_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit_service: AuditService = Depends(get_employee_audit_service),
) -> UpdateEmployeeUseCase:
    return UpdateEmployeeUseCase(
        emp_repo=emp_repo, org_repo=org_repo, uow=uow, audit_service=audit_service
    )


def deactivate_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit_service: AuditService = Depends(get_employee_audit_service),
) -> DeactivateEmployeeUseCase:
    return DeactivateEmployeeUseCase(
        emp_repo=emp_repo, uow=uow, audit_service=audit_service
    )


def reactivate_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit_service: AuditService = Depends(get_employee_audit_service),
) -> ReactivateEmployeeUseCase:
    return ReactivateEmployeeUseCase(
        emp_repo=emp_repo, uow=uow, audit_service=audit_service
    )


def terminate_employee_uc(
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit_service: AuditService = Depends(get_employee_audit_service),
) -> TerminateEmployeeUseCase:
    return TerminateEmployeeUseCase(
        emp_repo=emp_repo, uow=uow, audit_service=audit_service
    )
