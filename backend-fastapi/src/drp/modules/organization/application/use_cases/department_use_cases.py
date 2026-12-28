from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from drp.core.exceptions import ConflictError, DomainError, NotFoundError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.organization.application.dto.organization_dto import (
    CreateDepartmentCommand,
    UpdateDepartmentCommand,
)
from drp.modules.organization.domain.entities.organization import (
    Department,
    _normalize_required_text,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


async def _ensure_no_department_cycle(
    repository: OrganizationRepository,
    department_id: UUID,
    new_parent_id: UUID | None,
) -> None:
    """Walk ancestor chain to prevent self-referencing or cyclic parent links."""
    visited: set[UUID] = {department_id}
    current_id = new_parent_id
    while current_id is not None:
        if current_id in visited:
            raise DomainError("Department parent relationship cannot form a cycle.")
        visited.add(current_id)
        parent = await repository.get_department_by_id(current_id)
        if parent is None:
            raise NotFoundError("Parent department not found.")
        current_id = parent.parent_department_id


class ListDepartmentsUseCase:
    def __init__(
        self, repository: OrganizationRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(
        self,
        *,
        offset: int,
        limit: int,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> tuple[list[Department], int]:
        async with self._uow:
            items = await self._repository.list_departments(
                offset=offset,
                limit=limit,
                branch_id=branch_id,
                active_only=active_only,
                search=search,
                is_active=is_active,
            )
            total = await self._repository.count_departments(
                branch_id=branch_id,
                active_only=active_only,
                search=search,
                is_active=is_active,
            )
            return items, total


class GetDepartmentUseCase:
    def __init__(
        self, repository: OrganizationRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, department_id: UUID) -> Department:
        async with self._uow:
            department = await self._repository.get_department_by_id(department_id)
            if department is None:
                raise NotFoundError("Department not found.")
            return department


class CreateDepartmentUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, command: CreateDepartmentCommand) -> Department:
        async with self._uow:
            company = await self._repository.get_company()
            if company is None:
                raise NotFoundError(
                    "Company profile must be initialized before creating departments."
                )

            if command.branch_id is not None:
                branch = await self._repository.get_branch_by_id(command.branch_id)
                if branch is None or not branch.is_active:
                    raise NotFoundError("Referenced active branch not found.")

            if command.parent_department_id is not None:
                parent = await self._repository.get_department_by_id(command.parent_department_id)
                if parent is None:
                    raise NotFoundError("Parent department not found.")

            department = Department.create(
                company_id=company.id,
                code=command.code,
                name=command.name,
                branch_id=command.branch_id,
                parent_department_id=command.parent_department_id,
            )

            if await self._repository.get_department_by_code(company.id, department.code):
                raise ConflictError(f"Department with code '{department.code}' already exists.")

            saved = await self._repository.save_department(department)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.department_created",
                    resource_type="department",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.branch_id,
                    department_id=saved.id,
                    after_data={"code": saved.code, "name": saved.name},
                )
            await self._uow.commit()
            return saved


class UpdateDepartmentUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self, department_id: UUID, command: UpdateDepartmentCommand
    ) -> Department:
        async with self._uow:
            department = await self._repository.get_department_by_id(department_id)
            if department is None:
                raise NotFoundError("Department not found.")

            new_branch_id = department.branch_id
            if command.clear_branch:
                new_branch_id = None
            elif command.branch_id is not None:
                branch = await self._repository.get_branch_by_id(command.branch_id)
                if branch is None or not branch.is_active:
                    raise NotFoundError("Referenced active branch not found.")
                new_branch_id = command.branch_id

            new_parent_id = department.parent_department_id
            if command.clear_parent:
                new_parent_id = None
            elif command.parent_department_id is not None:
                await _ensure_no_department_cycle(
                    self._repository, department.id, command.parent_department_id
                )
                new_parent_id = command.parent_department_id

            updated = replace(
                department,
                name=(
                    _normalize_required_text(command.name, "department name")
                    if command.name is not None
                    else department.name
                ),
                branch_id=new_branch_id,
                parent_department_id=new_parent_id,
                updated_at=datetime.now(UTC),
            )
            saved = await self._repository.update_department(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.department_updated",
                    resource_type="department",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.branch_id,
                    department_id=saved.id,
                    before_data={"name": department.name},
                    after_data={"name": saved.name},
                )
            await self._uow.commit()
            return saved


class DeactivateDepartmentUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
        has_active_employees=None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service
        self._has_active_employees = has_active_employees

    async def execute(self, department_id: UUID) -> Department:
        async with self._uow:
            department = await self._repository.get_department_by_id(department_id)
            if department is None:
                raise NotFoundError("Department not found.")
            if await self._repository.is_department_referenced(department_id):
                raise ConflictError(
                    "Department has active child departments and cannot be deactivated."
                )
            if self._has_active_employees is not None and await self._has_active_employees(
                department_id
            ):
                raise ConflictError(
                    "Department has active employees and cannot be deactivated."
                )

            deactivated = replace(department, is_active=False, updated_at=datetime.now(UTC))
            saved = await self._repository.update_department(deactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.department_deactivated",
                    resource_type="department",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.branch_id,
                    department_id=saved.id,
                    before_data={"is_active": True},
                    after_data={"is_active": False},
                )
            await self._uow.commit()
            return saved


class ReactivateDepartmentUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, department_id: UUID) -> Department:
        async with self._uow:
            department = await self._repository.get_department_by_id(department_id)
            if department is None:
                raise NotFoundError("Department not found.")
            if department.is_active:
                return department
            reactivated = replace(department, is_active=True, updated_at=datetime.now(UTC))
            saved = await self._repository.update_department(reactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.department_reactivated",
                    resource_type="department",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.branch_id,
                    department_id=saved.id,
                    before_data={"is_active": False},
                    after_data={"is_active": True},
                )
            await self._uow.commit()
            return saved
