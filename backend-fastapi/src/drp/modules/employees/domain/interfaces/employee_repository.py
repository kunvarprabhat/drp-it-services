from typing import Protocol
from uuid import UUID

from drp.modules.employees.domain.entities.employee import Employee, EmploymentStatus


class EmployeeRepository(Protocol):
    """Repository abstraction for Employee persistence."""

    async def get_by_id(self, employee_id: UUID) -> Employee | None: ...
    async def get_by_code(self, employee_code: str) -> Employee | None: ...
    async def get_by_work_email(self, work_email: str) -> Employee | None: ...
    async def get_next_employee_code(self, company_code: str = "DRP") -> str: ...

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
    ) -> list[Employee]: ...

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
    ) -> int: ...

    async def save(self, employee: Employee) -> Employee: ...
    async def update(self, employee: Employee) -> Employee: ...
