from drp.core.exceptions import NotFoundError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.organization.application.dto.organization_dto import (
    BootstrapOrganizationCommand,
    UpdateCompanyCommand,
)
from drp.modules.organization.domain.entities.organization import Branch, Company
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


class GetCompanyUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self) -> Company:
        async with self._uow:
            company = await self._repository.get_company()
            if company is None:
                raise NotFoundError("Company profile has not been initialized.")
            return company


class UpdateCompanyUseCase:
    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, command: UpdateCompanyCommand) -> Company:
        async with self._uow:
            company = await self._repository.get_company()
            if company is None:
                raise NotFoundError("Company profile has not been initialized.")
            updated = company.update(
                name=command.name,
                legal_name=command.legal_name,
                email=command.email,
                phone=command.phone,
                website=command.website,
                tax_id=command.tax_id,
            )
            saved = await self._repository.update_company(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="organization.company_updated",
                    resource_type="company",
                    resource_id=saved.id,
                    company_id=saved.id,
                    before_data={"name": company.name, "tax_id": company.tax_id},
                    after_data={"name": saved.name, "tax_id": saved.tax_id},
                )
            await self._uow.commit()
            return saved


class BootstrapOrganizationUseCase:
    """Idempotently initialize the single DRP IT Services company & Head Office."""

    def __init__(
        self,
        repository: OrganizationRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._repository = repository
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(
        self, command: BootstrapOrganizationCommand | None = None
    ) -> tuple[Company, Branch, bool]:
        cmd = command or BootstrapOrganizationCommand()
        async with self._uow:
            existing_company = await self._repository.get_company()
            created = False
            if existing_company is None:
                company = Company.create(
                    code=cmd.company_code,
                    name=cmd.company_name,
                    legal_name=cmd.legal_name,
                    email=cmd.email,
                    phone=cmd.phone,
                    website=cmd.website,
                )
                existing_company = await self._repository.save_company(company)
                created = True

            head_office = await self._repository.get_head_office(existing_company.id)
            if head_office is None:
                head_office = await self._repository.get_branch_by_code(
                    cmd.head_office_code.strip().upper()
                )
            if head_office is None:
                head_office = await self._repository.save_branch(
                    Branch.create(
                        company_id=existing_company.id,
                        code=cmd.head_office_code,
                        name=cmd.head_office_name,
                        is_head_office=True,
                        email=cmd.email,
                        phone=cmd.phone,
                        timezone=cmd.timezone,
                    )
                )
                created = True

            await self._uow.commit()
            return existing_company, head_office, created
