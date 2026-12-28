from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from drp.core.exceptions import ConflictError, DomainError, NotFoundError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.organization.application.dto.organization_dto import (
    CreateDesignationCommand,
    UpdateDesignationCommand,
)
from drp.modules.organization.domain.entities.organization import (
    Designation,
    _normalize_required_text,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


class ListDesignationsUseCase:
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
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> tuple[list[Designation], int]:
        async with self._uow:
            items = await self._repository.list_designations(
                offset=offset,
                limit=limit,
                active_only=active_only,
                search=search,
                is_active=is_active,
            )
            total = await self._repository.count_designations(
                active_only=active_only, search=search, is_active=is_active
            )
            return items, total


class GetDesignationUseCase:
    def __init__(
        self, repository: OrganizationRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, designation_id: UUID) -> Designation:
        async with self._uow:
            designation = await self._repository.get_designation_by_id(designation_id)
            if designation is None:
                raise NotFoundError("Designation not found.")
            return designation


class CreateDesignationUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, command: CreateDesignationCommand) -> Designation:
        async with self._uow:
            company = await self._repository.get_company()
            if company is None:
                raise NotFoundError(
                    "Company profile must be initialized before creating designations."
                )

            designation = Designation.create(
                company_id=company.id,
                code=command.code,
                title=command.title,
                level=command.level,
            )

            if await self._repository.get_designation_by_code(company.id, designation.code):
                raise ConflictError(
                    f"Designation with code '{designation.code}' already exists."
                )

            saved = await self._repository.save_designation(designation)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.designation_created",
                    resource_type="designation",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    after_data={"code": saved.code, "title": saved.title, "level": saved.level},
                )
            await self._uow.commit()
            return saved


class UpdateDesignationUseCase:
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
        self, designation_id: UUID, command: UpdateDesignationCommand
    ) -> Designation:
        async with self._uow:
            designation = await self._repository.get_designation_by_id(designation_id)
            if designation is None:
                raise NotFoundError("Designation not found.")

            if command.level is not None and command.level < 1:
                raise DomainError("Designation level must be at least 1.")

            updated = replace(
                designation,
                title=(
                    _normalize_required_text(command.title, "designation title")
                    if command.title is not None
                    else designation.title
                ),
                level=command.level if command.level is not None else designation.level,
                updated_at=datetime.now(UTC),
            )
            saved = await self._repository.update_designation(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.designation_updated",
                    resource_type="designation",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    before_data={"title": designation.title, "level": designation.level},
                    after_data={"title": saved.title, "level": saved.level},
                )
            await self._uow.commit()
            return saved


class DeactivateDesignationUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, designation_id: UUID) -> Designation:
        async with self._uow:
            designation = await self._repository.get_designation_by_id(designation_id)
            if designation is None:
                raise NotFoundError("Designation not found.")

            deactivated = replace(designation, is_active=False, updated_at=datetime.now(UTC))
            saved = await self._repository.update_designation(deactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.designation_deactivated",
                    resource_type="designation",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    before_data={"is_active": True},
                    after_data={"is_active": False},
                )
            await self._uow.commit()
            return saved


class ReactivateDesignationUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, designation_id: UUID) -> Designation:
        async with self._uow:
            designation = await self._repository.get_designation_by_id(designation_id)
            if designation is None:
                raise NotFoundError("Designation not found.")
            if designation.is_active:
                return designation
            reactivated = replace(designation, is_active=True, updated_at=datetime.now(UTC))
            saved = await self._repository.update_designation(reactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.designation_reactivated",
                    resource_type="designation",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    before_data={"is_active": False},
                    after_data={"is_active": True},
                )
            await self._uow.commit()
            return saved
