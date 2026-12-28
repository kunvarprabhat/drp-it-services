from collections.abc import AsyncGenerator
from uuid import UUID

from fastapi import Depends
from sqlalchemy import func, select

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    SqlAlchemyAuditRepository,
)
from drp.modules.audit.presentation.dependencies import _in_memory_audit_repo
from drp.modules.employees.infrastructure.models.employee_model import EmployeeModel
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
    DeactivateBranchUseCase,
    GetBranchUseCase,
    ListBranchesUseCase,
    ReactivateBranchUseCase,
    UpdateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
    GetCompanyUseCase,
    UpdateCompanyUseCase,
)
from drp.modules.organization.application.use_cases.department_use_cases import (
    CreateDepartmentUseCase,
    DeactivateDepartmentUseCase,
    GetDepartmentUseCase,
    ListDepartmentsUseCase,
    ReactivateDepartmentUseCase,
    UpdateDepartmentUseCase,
)
from drp.modules.organization.application.use_cases.designation_use_cases import (
    CreateDesignationUseCase,
    DeactivateDesignationUseCase,
    GetDesignationUseCase,
    ListDesignationsUseCase,
    ReactivateDesignationUseCase,
    UpdateDesignationUseCase,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
    SqlAlchemyOrganizationRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork

_in_memory_org_repo = InMemoryOrganizationRepository()


async def get_organization_uow() -> AsyncGenerator[UnitOfWork, None]:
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


def get_organization_repository(
    uow: UnitOfWork = Depends(get_organization_uow),
) -> OrganizationRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyOrganizationRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_org_repo


def get_org_audit_service(
    uow: UnitOfWork = Depends(get_organization_uow),
) -> AuditService:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return AuditService(SqlAlchemyAuditRepository(uow.session))
    return AuditService(_in_memory_audit_repo)


def get_company_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> GetCompanyUseCase:
    return GetCompanyUseCase(repository=repo, uow=uow)


def update_company_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> UpdateCompanyUseCase:
    return UpdateCompanyUseCase(repository=repo, uow=uow, audit_service=audit_service)


def bootstrap_org_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> BootstrapOrganizationUseCase:
    return BootstrapOrganizationUseCase(repository=repo, uow=uow)


def list_branches_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> ListBranchesUseCase:
    return ListBranchesUseCase(repository=repo, uow=uow)


def get_branch_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> GetBranchUseCase:
    return GetBranchUseCase(repository=repo, uow=uow)


def create_branch_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> CreateBranchUseCase:
    return CreateBranchUseCase(repository=repo, uow=uow, audit_service=audit_service)


def update_branch_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> UpdateBranchUseCase:
    return UpdateBranchUseCase(repository=repo, uow=uow, audit_service=audit_service)


def _branch_employee_checker(uow: UnitOfWork):
    async def _check(branch_id: UUID) -> bool:
        if isinstance(uow, SqlAlchemyUnitOfWork):
            cnt = await uow.session.scalar(
                select(func.count())
                .select_from(EmployeeModel)
                .where(
                    EmployeeModel.primary_branch_id == branch_id,
                    EmployeeModel.is_active.is_(True),
                )
            )
            return bool(cnt and cnt > 0)
        return False

    return _check


def _department_employee_checker(uow: UnitOfWork):
    async def _check(department_id: UUID) -> bool:
        if isinstance(uow, SqlAlchemyUnitOfWork):
            cnt = await uow.session.scalar(
                select(func.count())
                .select_from(EmployeeModel)
                .where(
                    EmployeeModel.department_id == department_id,
                    EmployeeModel.is_active.is_(True),
                )
            )
            return bool(cnt and cnt > 0)
        return False

    return _check


def deactivate_branch_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> DeactivateBranchUseCase:
    return DeactivateBranchUseCase(
        repository=repo,
        uow=uow,
        audit_service=audit_service,
        has_active_employees=_branch_employee_checker(uow),
    )


def list_departments_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> ListDepartmentsUseCase:
    return ListDepartmentsUseCase(repository=repo, uow=uow)


def get_department_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> GetDepartmentUseCase:
    return GetDepartmentUseCase(repository=repo, uow=uow)


def create_department_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> CreateDepartmentUseCase:
    return CreateDepartmentUseCase(repository=repo, uow=uow, audit_service=audit_service)


def update_department_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> UpdateDepartmentUseCase:
    return UpdateDepartmentUseCase(repository=repo, uow=uow, audit_service=audit_service)


def deactivate_department_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> DeactivateDepartmentUseCase:
    return DeactivateDepartmentUseCase(
        repository=repo,
        uow=uow,
        audit_service=audit_service,
        has_active_employees=_department_employee_checker(uow),
    )


def reactivate_branch_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> ReactivateBranchUseCase:
    return ReactivateBranchUseCase(repository=repo, uow=uow, audit_service=audit_service)


def reactivate_department_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> ReactivateDepartmentUseCase:
    return ReactivateDepartmentUseCase(repository=repo, uow=uow, audit_service=audit_service)


def reactivate_designation_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> ReactivateDesignationUseCase:
    return ReactivateDesignationUseCase(repository=repo, uow=uow, audit_service=audit_service)


def list_designations_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> ListDesignationsUseCase:
    return ListDesignationsUseCase(repository=repo, uow=uow)


def get_designation_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
) -> GetDesignationUseCase:
    return GetDesignationUseCase(repository=repo, uow=uow)


def create_designation_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> CreateDesignationUseCase:
    return CreateDesignationUseCase(repository=repo, uow=uow, audit_service=audit_service)


def update_designation_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> UpdateDesignationUseCase:
    return UpdateDesignationUseCase(repository=repo, uow=uow, audit_service=audit_service)


def deactivate_designation_uc(
    repo: OrganizationRepository = Depends(get_organization_repository),
    uow: UnitOfWork = Depends(get_organization_uow),
    audit_service: AuditService = Depends(get_org_audit_service),
) -> DeactivateDesignationUseCase:
    return DeactivateDesignationUseCase(
        repository=repo, uow=uow, audit_service=audit_service
    )
