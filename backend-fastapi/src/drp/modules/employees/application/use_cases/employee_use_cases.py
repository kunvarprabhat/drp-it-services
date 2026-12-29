from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from drp.core.exceptions import ConflictError, DomainError, NotFoundError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.employees.application.dto.employee_dto import (
    CreateEmployeeCommand,
    ListEmployeesQuery,
    TerminateEmployeeCommand,
    UpdateEmployeeCommand,
)
from drp.modules.employees.domain.entities.employee import (
    Employee,
    EmploymentStatus,
    _opt,
    _opt_email,
    _req,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


async def _validate_org_assignments(
    *,
    org_repo: OrganizationRepository,
    company_id: UUID,
    branch_id: UUID,
    department_id: UUID | None,
    designation_id: UUID | None,
) -> None:
    branch = await org_repo.get_branch_by_id(branch_id)
    if branch is None or not branch.is_active or branch.company_id != company_id:
        raise NotFoundError("Active primary branch not found for this company.")

    if department_id is not None:
        dept = await org_repo.get_department_by_id(department_id)
        if dept is None or not dept.is_active or dept.company_id != company_id:
            raise NotFoundError("Active department not found for this company.")
        if dept.branch_id is not None and dept.branch_id != branch_id:
            raise DomainError(
                "Assigned department belongs to a different branch than the employee."
            )

    if designation_id is not None:
        desig = await org_repo.get_designation_by_id(designation_id)
        if desig is None or not desig.is_active or desig.company_id != company_id:
            raise NotFoundError("Active designation not found for this company.")


async def _validate_manager(
    *,
    emp_repo: EmployeeRepository,
    company_id: UUID,
    employee_id: UUID,
    manager_id: UUID | None,
) -> None:
    if manager_id is None:
        return
    if manager_id == employee_id:
        raise DomainError("An employee cannot be their own reporting manager.")

    visited: set[UUID] = {employee_id}
    current_id: UUID | None = manager_id
    first_hop = True
    while current_id is not None:
        if current_id in visited:
            raise DomainError("Reporting manager assignment cannot form a cycle.")
        visited.add(current_id)
        mgr = await emp_repo.get_by_id(current_id)
        if mgr is None or mgr.company_id != company_id:
            raise NotFoundError("Reporting manager not found in this company.")
        if first_hop and mgr.employment_status == EmploymentStatus.TERMINATED:
            raise DomainError("Cannot assign a terminated employee as reporting manager.")
        first_hop = False
        current_id = mgr.manager_id


class CreateEmployeeUseCase:
    def __init__(
        self,
        emp_repo: EmployeeRepository,
        org_repo: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._emp_repo = emp_repo
        self._org_repo = org_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, command: CreateEmployeeCommand) -> Employee:
        async with self._uow:
            company = await self._org_repo.get_company()
            if company is None:
                raise NotFoundError("Company profile must be initialized first.")

            raw_code = command.employee_code.strip() if command.employee_code else ""
            resolved_code = (
                raw_code
                if raw_code
                else await self._emp_repo.get_next_employee_code(company.code)
            )

            employee = Employee.create(
                company_id=company.id,
                employee_code=resolved_code,
                first_name=command.first_name,
                middle_name=command.middle_name,
                last_name=command.last_name,
                work_email=command.work_email,
                personal_email=command.personal_email,
                phone=command.phone,
                alternate_phone=command.alternate_phone,
                date_of_birth=command.date_of_birth,
                gender=command.gender,
                joining_date=command.joining_date,
                employment_type=command.employment_type,
                primary_branch_id=command.primary_branch_id,
                department_id=command.department_id,
                designation_id=command.designation_id,
                manager_id=command.manager_id,
                profile_photo_ref=command.profile_photo_ref,
                address_line1=command.address_line1,
                city=command.city,
                state=command.state,
                country=command.country,
                postal_code=command.postal_code,
                emergency_contact_name=command.emergency_contact_name,
                emergency_contact_phone=command.emergency_contact_phone,
                emergency_contact_relation=command.emergency_contact_relation,
                blood_group=command.blood_group,
                marital_status=command.marital_status,
                work_location=command.work_location,
                probation_period_months=command.probation_period_months,
                confirmation_date=command.confirmation_date,
                current_address_line1=command.current_address_line1,
                permanent_address_line1=command.permanent_address_line1,
            )

            if await self._emp_repo.get_by_code(employee.employee_code) is not None:
                raise ConflictError(
                    f"Employee with code '{employee.employee_code}' already exists."
                )

            if (
                employee.work_email is not None
                and await self._emp_repo.get_by_work_email(employee.work_email) is not None
            ):
                raise ConflictError(
                    f"Employee with work_email '{employee.work_email}' already exists."
                )

            await _validate_org_assignments(
                org_repo=self._org_repo,
                company_id=company.id,
                branch_id=employee.primary_branch_id,
                department_id=employee.department_id,
                designation_id=employee.designation_id,
            )
            await _validate_manager(
                emp_repo=self._emp_repo,
                company_id=company.id,
                employee_id=employee.id,
                manager_id=employee.manager_id,
            )

            saved = await self._emp_repo.save(employee)
            if self._audit is not None:
                await self._audit.record(
                    action="employee.created",
                    resource_type="employee",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.primary_branch_id,
                    department_id=saved.department_id,
                    after_data={
                        "employee_code": saved.employee_code,
                        "employment_status": saved.employment_status.value,
                    },
                )
            await self._uow.commit()
            return saved


class GetEmployeeUseCase:
    def __init__(
        self, emp_repo: EmployeeRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, employee_id: UUID) -> Employee:
        async with self._uow:
            employee = await self._emp_repo.get_by_id(employee_id)
            if employee is None:
                raise NotFoundError("Employee not found.")
            return employee


class ListEmployeesUseCase:
    def __init__(
        self, emp_repo: EmployeeRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, query: ListEmployeesQuery) -> tuple[list[Employee], int]:
        async with self._uow:
            items = await self._emp_repo.list_employees(
                offset=query.offset,
                limit=query.limit,
                search=query.search,
                branch_id=query.branch_id,
                department_id=query.department_id,
                designation_id=query.designation_id,
                employment_status=query.employment_status,
                allowed_branch_ids=query.allowed_branch_ids,
                allowed_department_ids=query.allowed_department_ids,
            )
            total = await self._emp_repo.count_employees(
                search=query.search,
                branch_id=query.branch_id,
                department_id=query.department_id,
                designation_id=query.designation_id,
                employment_status=query.employment_status,
                allowed_branch_ids=query.allowed_branch_ids,
                allowed_department_ids=query.allowed_department_ids,
            )
            return items, total


class UpdateEmployeeUseCase:
    def __init__(
        self,
        emp_repo: EmployeeRepository,
        org_repo: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._emp_repo = emp_repo
        self._org_repo = org_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, employee_id: UUID, command: UpdateEmployeeCommand) -> Employee:
        async with self._uow:
            employee = await self._emp_repo.get_by_id(employee_id)
            if employee is None:
                raise NotFoundError("Employee not found.")

            new_work_email = (
                _opt_email(command.work_email)
                if command.work_email is not None
                else employee.work_email
            )
            if new_work_email is not None and new_work_email != employee.work_email:
                existing = await self._emp_repo.get_by_work_email(new_work_email)
                if existing is not None and existing.id != employee.id:
                    raise ConflictError(
                        f"Employee with work_email '{new_work_email}' already exists."
                    )

            new_branch_id = (
                command.primary_branch_id
                if command.primary_branch_id is not None
                else employee.primary_branch_id
            )
            new_dept_id = (
                None
                if command.clear_department
                else (
                    command.department_id
                    if command.department_id is not None
                    else employee.department_id
                )
            )
            new_desig_id = (
                None
                if command.clear_designation
                else (
                    command.designation_id
                    if command.designation_id is not None
                    else employee.designation_id
                )
            )
            new_manager_id = (
                None
                if command.clear_manager
                else (
                    command.manager_id
                    if command.manager_id is not None
                    else employee.manager_id
                )
            )

            await _validate_org_assignments(
                org_repo=self._org_repo,
                company_id=employee.company_id,
                branch_id=new_branch_id,
                department_id=new_dept_id,
                designation_id=new_desig_id,
            )
            await _validate_manager(
                emp_repo=self._emp_repo,
                company_id=employee.company_id,
                employee_id=employee.id,
                manager_id=new_manager_id,
            )

            new_dob = (
                command.date_of_birth
                if command.date_of_birth is not None
                else employee.date_of_birth
            )
            if new_dob is not None and new_dob >= employee.joining_date:
                raise DomainError("Date of birth must be before joining date.")

            new_probation = (
                command.probation_period_months
                if command.probation_period_months is not None
                else employee.probation_period_months
            )
            if new_probation is not None and new_probation < 0:
                raise DomainError("Probation period cannot be negative.")

            new_confirmation = (
                command.confirmation_date
                if command.confirmation_date is not None
                else employee.confirmation_date
            )
            if new_confirmation is not None and new_confirmation < employee.joining_date:
                raise DomainError("Confirmation date cannot be before joining date.")

            updated = replace(
                employee,
                first_name=(
                    _req(command.first_name, "first_name")
                    if command.first_name is not None
                    else employee.first_name
                ),
                middle_name=(
                    _opt(command.middle_name)
                    if command.middle_name is not None
                    else employee.middle_name
                ),
                last_name=(
                    _req(command.last_name, "last_name")
                    if command.last_name is not None
                    else employee.last_name
                ),
                work_email=new_work_email,
                personal_email=(
                    _opt_email(command.personal_email)
                    if command.personal_email is not None
                    else employee.personal_email
                ),
                phone=(
                    _req(command.phone, "phone")
                    if command.phone is not None
                    else employee.phone
                ),
                alternate_phone=(
                    _opt(command.alternate_phone)
                    if command.alternate_phone is not None
                    else employee.alternate_phone
                ),
                date_of_birth=new_dob,
                gender=command.gender if command.gender is not None else employee.gender,
                employment_type=(
                    command.employment_type
                    if command.employment_type is not None
                    else employee.employment_type
                ),
                primary_branch_id=new_branch_id,
                department_id=new_dept_id,
                designation_id=new_desig_id,
                manager_id=new_manager_id,
                profile_photo_ref=(
                    _opt(command.profile_photo_ref)
                    if command.profile_photo_ref is not None
                    else employee.profile_photo_ref
                ),
                address_line1=(
                    _opt(command.address_line1)
                    if command.address_line1 is not None
                    else employee.address_line1
                ),
                city=_opt(command.city) if command.city is not None else employee.city,
                state=_opt(command.state) if command.state is not None else employee.state,
                country=(
                    _opt(command.country) if command.country is not None else employee.country
                ),
                postal_code=(
                    _opt(command.postal_code)
                    if command.postal_code is not None
                    else employee.postal_code
                ),
                emergency_contact_name=(
                    _opt(command.emergency_contact_name)
                    if command.emergency_contact_name is not None
                    else employee.emergency_contact_name
                ),
                emergency_contact_phone=(
                    _opt(command.emergency_contact_phone)
                    if command.emergency_contact_phone is not None
                    else employee.emergency_contact_phone
                ),
                emergency_contact_relation=(
                    _opt(command.emergency_contact_relation)
                    if command.emergency_contact_relation is not None
                    else employee.emergency_contact_relation
                ),
                blood_group=(
                    _opt(command.blood_group)
                    if command.blood_group is not None
                    else employee.blood_group
                ),
                marital_status=(
                    _opt(command.marital_status)
                    if command.marital_status is not None
                    else employee.marital_status
                ),
                work_location=(
                    _opt(command.work_location)
                    if command.work_location is not None
                    else employee.work_location
                ),
                probation_period_months=new_probation,
                confirmation_date=new_confirmation,
                current_address_line1=(
                    _opt(command.current_address_line1)
                    if command.current_address_line1 is not None
                    else employee.current_address_line1
                ),
                permanent_address_line1=(
                    _opt(command.permanent_address_line1)
                    if command.permanent_address_line1 is not None
                    else employee.permanent_address_line1
                ),
                updated_at=datetime.now(UTC),
            )
            saved = await self._emp_repo.update(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="employee.updated",
                    resource_type="employee",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.primary_branch_id,
                    department_id=saved.department_id,
                    before_data={
                        "primary_branch_id": str(employee.primary_branch_id),
                        "department_id": (
                            str(employee.department_id) if employee.department_id else None
                        ),
                    },
                    after_data={
                        "primary_branch_id": str(saved.primary_branch_id),
                        "department_id": (
                            str(saved.department_id) if saved.department_id else None
                        ),
                    },
                )
            await self._uow.commit()
            return saved


class DeactivateEmployeeUseCase:
    def __init__(
        self,
        emp_repo: EmployeeRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, employee_id: UUID) -> Employee:
        async with self._uow:
            employee = await self._emp_repo.get_by_id(employee_id)
            if employee is None:
                raise NotFoundError("Employee not found.")
            if employee.employment_status == EmploymentStatus.TERMINATED:
                raise DomainError("Terminated employees cannot be deactivated.")

            updated = replace(
                employee,
                is_active=False,
                employment_status=EmploymentStatus.INACTIVE,
                updated_at=datetime.now(UTC),
            )
            saved = await self._emp_repo.update(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="employee.deactivated",
                    resource_type="employee",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.primary_branch_id,
                    department_id=saved.department_id,
                    before_data={"employment_status": employee.employment_status.value},
                    after_data={"employment_status": saved.employment_status.value},
                )
            await self._uow.commit()
            return saved


class ReactivateEmployeeUseCase:
    def __init__(
        self,
        emp_repo: EmployeeRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, employee_id: UUID) -> Employee:
        async with self._uow:
            employee = await self._emp_repo.get_by_id(employee_id)
            if employee is None:
                raise NotFoundError("Employee not found.")
            if employee.employment_status == EmploymentStatus.TERMINATED:
                raise DomainError(
                    "Terminated employees cannot be reactivated; create a new record if rehired."
                )

            updated = replace(
                employee,
                is_active=True,
                employment_status=EmploymentStatus.ACTIVE,
                updated_at=datetime.now(UTC),
            )
            saved = await self._emp_repo.update(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="employee.reactivated",
                    resource_type="employee",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.primary_branch_id,
                    department_id=saved.department_id,
                    before_data={"employment_status": employee.employment_status.value},
                    after_data={"employment_status": saved.employment_status.value},
                )
            await self._uow.commit()
            return saved


class TerminateEmployeeUseCase:
    def __init__(
        self,
        emp_repo: EmployeeRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self, employee_id: UUID, command: TerminateEmployeeCommand
    ) -> Employee:
        async with self._uow:
            employee = await self._emp_repo.get_by_id(employee_id)
            if employee is None:
                raise NotFoundError("Employee not found.")
            if employee.employment_status == EmploymentStatus.TERMINATED:
                raise DomainError("Employee is already terminated.")
            if command.termination_date < employee.joining_date:
                raise DomainError("Termination date cannot be earlier than joining date.")

            updated = replace(
                employee,
                is_active=False,
                employment_status=EmploymentStatus.TERMINATED,
                termination_date=command.termination_date,
                termination_reason=_opt(command.termination_reason),
                updated_at=datetime.now(UTC),
            )
            saved = await self._emp_repo.update(updated)
            if self._audit is not None:
                await self._audit.record(
                    action="employee.terminated",
                    resource_type="employee",
                    resource_id=saved.id,
                    company_id=saved.company_id,
                    branch_id=saved.primary_branch_id,
                    department_id=saved.department_id,
                    before_data={"employment_status": employee.employment_status.value},
                    after_data={
                        "employment_status": saved.employment_status.value,
                        "termination_date": str(saved.termination_date),
                    },
                )
            await self._uow.commit()
            return saved
