from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from drp.core.exceptions import ConflictError, DomainError, NotFoundError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.organization.application.dto.organization_dto import (
    CreateBranchCommand,
    UpdateBranchCommand,
)
from drp.modules.organization.domain.entities.organization import (
    Branch,
    _normalize_optional,
    _normalize_required_text,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


class ListBranchesUseCase:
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
    ) -> tuple[list[Branch], int]:
        async with self._uow:
            items = await self._repository.list_branches(
                offset=offset,
                limit=limit,
                active_only=active_only,
                search=search,
                is_active=is_active,
            )
            total = await self._repository.count_branches(
                active_only=active_only, search=search, is_active=is_active
            )
            return items, total


class GetBranchUseCase:
    def __init__(
        self, repository: OrganizationRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, branch_id: UUID) -> Branch:
        async with self._uow:
            branch = await self._repository.get_branch_by_id(branch_id)
            if branch is None:
                raise NotFoundError("Branch not found.")
            return branch


class CreateBranchUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, command: CreateBranchCommand) -> Branch:
        async with self._uow:
            company = await self._repository.get_company()
            if company is None:
                raise NotFoundError("Company profile must be initialized before creating branches.")

            branch = Branch.create(
                company_id=company.id,
                code=command.code,
                name=command.name,
                is_head_office=command.is_head_office,
                email=command.email,
                phone=command.phone,
                address_line1=command.address_line1,
                city=command.city,
                state=command.state,
                country=command.country,
                postal_code=command.postal_code,
                timezone=command.timezone,
            )

            if await self._repository.get_branch_by_code(branch.code) is not None:
                raise ConflictError(f"Branch with code '{branch.code}' already exists.")

            if branch.is_head_office:
                existing_ho = await self._repository.get_head_office(company.id)
                if existing_ho is not None:
                    raise ConflictError("An active Head Office branch already exists.")

            saved = await self._repository.save_branch(branch)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.branch_created",
                    resource_type="branch",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.id,
                    after_data={"code": saved.code, "name": saved.name},
                )
            await self._uow.commit()
            return saved


class UpdateBranchUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, branch_id: UUID, command: UpdateBranchCommand) -> Branch:
        async with self._uow:
            branch = await self._repository.get_branch_by_id(branch_id)
            if branch is None:
                raise NotFoundError("Branch not found.")

            if command.is_head_office is True and not branch.is_head_office:
                existing_ho = await self._repository.get_head_office(branch.company_id)
                if existing_ho is not None and existing_ho.id != branch.id:
                    raise ConflictError("An active Head Office branch already exists.")

            if command.is_head_office is False and branch.is_head_office:
                raise DomainError(
                    "Cannot unset Head Office status without designating another Head Office."
                )

            updated = replace(
                branch,
                name=(
                    _normalize_required_text(command.name, "branch name")
                    if command.name is not None
                    else branch.name
                ),
                is_head_office=(
                    command.is_head_office
                    if command.is_head_office is not None
                    else branch.is_head_office
                ),
                email=_normalize_optional(command.email)
                if command.email is not None
                else branch.email,
                phone=_normalize_optional(command.phone)
                if command.phone is not None
                else branch.phone,
                address_line1=(
                    _normalize_optional(command.address_line1)
                    if command.address_line1 is not None
                    else branch.address_line1
                ),
                city=_normalize_optional(command.city)
                if command.city is not None
                else branch.city,
                state=_normalize_optional(command.state)
                if command.state is not None
                else branch.state,
                country=_normalize_optional(command.country)
                if command.country is not None
                else branch.country,
                postal_code=(
                    _normalize_optional(command.postal_code)
                    if command.postal_code is not None
                    else branch.postal_code
                ),
                timezone=(
                    _normalize_required_text(command.timezone, "timezone")
                    if command.timezone is not None
                    else branch.timezone
                ),
                updated_at=datetime.now(UTC),
            )
            saved = await self._repository.update_branch(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.branch_updated",
                    resource_type="branch",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.id,
                    before_data={"name": branch.name},
                    after_data={"name": saved.name},
                )
            await self._uow.commit()
            return saved


class DeactivateBranchUseCase:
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

    async def execute(self, branch_id: UUID) -> Branch:
        async with self._uow:
            branch = await self._repository.get_branch_by_id(branch_id)
            if branch is None:
                raise NotFoundError("Branch not found.")
            if branch.is_head_office and branch.is_active:
                raise DomainError("Cannot deactivate the primary Head Office branch.")
            if await self._repository.is_branch_referenced(branch_id):
                raise ConflictError(
                    "Branch is referenced by existing departments and cannot be deactivated."
                )
            if self._has_active_employees is not None and await self._has_active_employees(
                branch_id
            ):
                raise ConflictError(
                    "Branch has active employees and cannot be deactivated."
                )

            deactivated = replace(branch, is_active=False, updated_at=datetime.now(UTC))
            saved = await self._repository.update_branch(deactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.branch_deactivated",
                    resource_type="branch",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.id,
                    before_data={"is_active": True},
                    after_data={"is_active": False},
                )
            await self._uow.commit()
            return saved


class ReactivateBranchUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, branch_id: UUID) -> Branch:
        async with self._uow:
            branch = await self._repository.get_branch_by_id(branch_id)
            if branch is None:
                raise NotFoundError("Branch not found.")
            if branch.is_active:
                return branch
            if branch.is_head_office:
                existing_ho = await self._repository.get_head_office(branch.company_id)
                if existing_ho is not None and existing_ho.id != branch.id:
                    raise ConflictError("An active Head Office branch already exists.")
            reactivated = replace(branch, is_active=True, updated_at=datetime.now(UTC))
            saved = await self._repository.update_branch(reactivated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.branch_reactivated",
                    resource_type="branch",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.id,
                    before_data={"is_active": False},
                    after_data={"is_active": True},
                )
            await self._uow.commit()
            return saved
