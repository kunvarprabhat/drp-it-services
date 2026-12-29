from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.employees.domain.entities.employee import (
    Employee,
    EmploymentStatus,
    EmploymentType,
    Gender,
)
from drp.modules.employees.infrastructure.models.employee_model import EmployeeModel


def _to_employee(m: EmployeeModel) -> Employee:
    return Employee(
        id=m.id,
        company_id=m.company_id,
        employee_code=m.employee_code,
        first_name=m.first_name,
        middle_name=m.middle_name,
        last_name=m.last_name,
        work_email=m.work_email,
        personal_email=m.personal_email,
        phone=m.phone,
        alternate_phone=m.alternate_phone,
        date_of_birth=m.date_of_birth,
        gender=Gender(m.gender) if m.gender else None,
        joining_date=m.joining_date,
        employment_type=EmploymentType(m.employment_type),
        employment_status=EmploymentStatus(m.employment_status),
        primary_branch_id=m.primary_branch_id,
        department_id=m.department_id,
        designation_id=m.designation_id,
        manager_id=m.manager_id,
        profile_photo_ref=m.profile_photo_ref,
        address_line1=m.address_line1,
        city=m.city,
        state=m.state,
        country=m.country,
        postal_code=m.postal_code,
        emergency_contact_name=m.emergency_contact_name,
        emergency_contact_phone=m.emergency_contact_phone,
        emergency_contact_relation=m.emergency_contact_relation,
        blood_group=m.blood_group,
        marital_status=m.marital_status,
        work_location=m.work_location,
        probation_period_months=m.probation_period_months,
        confirmation_date=m.confirmation_date,
        current_address_line1=m.current_address_line1,
        permanent_address_line1=m.permanent_address_line1,
        termination_date=m.termination_date,
        termination_reason=m.termination_reason,
        is_active=m.is_active,
        created_at=m.created_at,
        created_by=m.created_by,
        updated_at=m.updated_at,
        updated_by=m.updated_by,
    )


class InMemoryEmployeeRepository:
    """In-memory Employee repository for unit tests and DB-less dev."""

    def __init__(self) -> None:
        self._employees: dict[UUID, Employee] = {}

    async def get_by_id(self, employee_id: UUID) -> Employee | None:
        return self._employees.get(employee_id)

    async def get_by_code(self, employee_code: str) -> Employee | None:
        code = employee_code.strip().upper()
        return next((e for e in self._employees.values() if e.employee_code == code), None)

    async def get_by_work_email(self, work_email: str) -> Employee | None:
        email = work_email.strip().lower()
        return next((e for e in self._employees.values() if e.work_email == email), None)

    async def get_next_employee_code(self, company_code: str = "DRP") -> str:
        prefix = f"{company_code.strip().upper()}-EMP-"
        max_num = 0
        for emp in self._employees.values():
            if emp.employee_code.startswith(prefix):
                suffix = emp.employee_code[len(prefix) :]
                if suffix.isdigit():
                    max_num = max(max_num, int(suffix))
        return f"{prefix}{max_num + 1:04d}"

    def _filter(
        self,
        *,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> list[Employee]:
        term = search.strip().lower() if search and search.strip() else None
        results: list[Employee] = []
        for emp in self._employees.values():
            if allowed_branch_ids is not None and emp.primary_branch_id not in allowed_branch_ids:
                continue
            if (
                allowed_department_ids is not None
                and emp.department_id not in allowed_department_ids
            ):
                continue
            if branch_id is not None and emp.primary_branch_id != branch_id:
                continue
            if department_id is not None and emp.department_id != department_id:
                continue
            if designation_id is not None and emp.designation_id != designation_id:
                continue
            if employment_status is not None and emp.employment_status != employment_status:
                continue
            if term is not None:
                haystack = " ".join(
                    filter(
                        None,
                        [
                            emp.employee_code,
                            emp.first_name,
                            emp.middle_name,
                            emp.last_name,
                            emp.work_email,
                        ],
                    )
                ).lower()
                if term not in haystack:
                    continue
            results.append(emp)
        results.sort(key=lambda e: (e.employee_code, str(e.id)))
        return results

    async def list_employees(
        self,
        *,
        offset: int,
        limit: int,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> list[Employee]:
        filtered = self._filter(
            search=search,
            branch_id=branch_id,
            department_id=department_id,
            designation_id=designation_id,
            employment_status=employment_status,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        return filtered[offset : offset + limit]

    async def count_employees(
        self,
        *,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> int:
        return len(
            self._filter(
                search=search,
                branch_id=branch_id,
                department_id=department_id,
                designation_id=designation_id,
                employment_status=employment_status,
                allowed_branch_ids=allowed_branch_ids,
                allowed_department_ids=allowed_department_ids,
            )
        )

    async def save(self, employee: Employee) -> Employee:
        self._employees[employee.id] = employee
        return employee

    async def update(self, employee: Employee) -> Employee:
        self._employees[employee.id] = employee
        return employee


class SqlAlchemyEmployeeRepository:
    """Async SQLAlchemy repository for Employee persistence."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, employee_id: UUID) -> Employee | None:
        row = await self._session.get(EmployeeModel, employee_id)
        return _to_employee(row) if row is not None else None

    async def get_by_code(self, employee_code: str) -> Employee | None:
        row = await self._session.scalar(
            select(EmployeeModel).where(
                EmployeeModel.employee_code == employee_code.strip().upper()
            )
        )
        return _to_employee(row) if row is not None else None

    async def get_by_work_email(self, work_email: str) -> Employee | None:
        row = await self._session.scalar(
            select(EmployeeModel).where(
                EmployeeModel.work_email == work_email.strip().lower()
            )
        )
        return _to_employee(row) if row is not None else None

    async def get_next_employee_code(self, company_code: str = "DRP") -> str:
        prefix = f"{company_code.strip().upper()}-EMP-"
        rows = (
            await self._session.scalars(
                select(EmployeeModel.employee_code).where(
                    EmployeeModel.employee_code.like(f"{prefix}%")
                )
            )
        ).all()
        max_num = 0
        for code in rows:
            suffix = code[len(prefix) :]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
        return f"{prefix}{max_num + 1:04d}"

    def _apply_filters(
        self,
        stmt,
        *,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ):
        if allowed_branch_ids is not None:
            stmt = stmt.where(EmployeeModel.primary_branch_id.in_(allowed_branch_ids))
        if allowed_department_ids is not None:
            stmt = stmt.where(EmployeeModel.department_id.in_(allowed_department_ids))
        if branch_id is not None:
            stmt = stmt.where(EmployeeModel.primary_branch_id == branch_id)
        if department_id is not None:
            stmt = stmt.where(EmployeeModel.department_id == department_id)
        if designation_id is not None:
            stmt = stmt.where(EmployeeModel.designation_id == designation_id)
        if employment_status is not None:
            stmt = stmt.where(EmployeeModel.employment_status == employment_status.value)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    EmployeeModel.employee_code.ilike(pattern),
                    EmployeeModel.first_name.ilike(pattern),
                    EmployeeModel.last_name.ilike(pattern),
                    EmployeeModel.work_email.ilike(pattern),
                )
            )
        return stmt

    async def list_employees(
        self,
        *,
        offset: int,
        limit: int,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> list[Employee]:
        stmt = self._apply_filters(
            select(EmployeeModel),
            search=search,
            branch_id=branch_id,
            department_id=department_id,
            designation_id=designation_id,
            employment_status=employment_status,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        stmt = (
            stmt.order_by(EmployeeModel.employee_code, EmployeeModel.id)
            .offset(offset)
            .limit(limit)
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_employee(r) for r in rows]

    async def count_employees(
        self,
        *,
        search: str | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        employment_status: EmploymentStatus | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> int:
        stmt = self._apply_filters(
            select(func.count()).select_from(EmployeeModel),
            search=search,
            branch_id=branch_id,
            department_id=department_id,
            designation_id=designation_id,
            employment_status=employment_status,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def save(self, employee: Employee) -> Employee:
        row = EmployeeModel(
            id=employee.id,
            company_id=employee.company_id,
            employee_code=employee.employee_code,
            first_name=employee.first_name,
            middle_name=employee.middle_name,
            last_name=employee.last_name,
            work_email=employee.work_email,
            personal_email=employee.personal_email,
            phone=employee.phone,
            alternate_phone=employee.alternate_phone,
            date_of_birth=employee.date_of_birth,
            gender=employee.gender.value if employee.gender else None,
            joining_date=employee.joining_date,
            employment_type=employee.employment_type.value,
            employment_status=employee.employment_status.value,
            primary_branch_id=employee.primary_branch_id,
            department_id=employee.department_id,
            designation_id=employee.designation_id,
            manager_id=employee.manager_id,
            profile_photo_ref=employee.profile_photo_ref,
            address_line1=employee.address_line1,
            city=employee.city,
            state=employee.state,
            country=employee.country,
            postal_code=employee.postal_code,
            emergency_contact_name=employee.emergency_contact_name,
            emergency_contact_phone=employee.emergency_contact_phone,
            emergency_contact_relation=employee.emergency_contact_relation,
            blood_group=employee.blood_group,
            marital_status=employee.marital_status,
            work_location=employee.work_location,
            probation_period_months=employee.probation_period_months,
            confirmation_date=employee.confirmation_date,
            current_address_line1=employee.current_address_line1,
            permanent_address_line1=employee.permanent_address_line1,
            termination_date=employee.termination_date,
            termination_reason=employee.termination_reason,
            is_active=employee.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_employee(row)

    async def update(self, employee: Employee) -> Employee:
        row = await self._session.get(EmployeeModel, employee.id)
        assert row is not None
        row.first_name = employee.first_name
        row.middle_name = employee.middle_name
        row.last_name = employee.last_name
        row.work_email = employee.work_email
        row.personal_email = employee.personal_email
        row.phone = employee.phone
        row.alternate_phone = employee.alternate_phone
        row.date_of_birth = employee.date_of_birth
        row.gender = employee.gender.value if employee.gender else None
        row.employment_type = employee.employment_type.value
        row.employment_status = employee.employment_status.value
        row.primary_branch_id = employee.primary_branch_id
        row.department_id = employee.department_id
        row.designation_id = employee.designation_id
        row.manager_id = employee.manager_id
        row.profile_photo_ref = employee.profile_photo_ref
        row.address_line1 = employee.address_line1
        row.city = employee.city
        row.state = employee.state
        row.country = employee.country
        row.postal_code = employee.postal_code
        row.emergency_contact_name = employee.emergency_contact_name
        row.emergency_contact_phone = employee.emergency_contact_phone
        row.emergency_contact_relation = employee.emergency_contact_relation
        row.blood_group = employee.blood_group
        row.marital_status = employee.marital_status
        row.work_location = employee.work_location
        row.probation_period_months = employee.probation_period_months
        row.confirmation_date = employee.confirmation_date
        row.current_address_line1 = employee.current_address_line1
        row.permanent_address_line1 = employee.permanent_address_line1
        row.termination_date = employee.termination_date
        row.termination_reason = employee.termination_reason
        row.is_active = employee.is_active
        await self._session.flush()
        return _to_employee(row)
