from typing import Protocol
from uuid import UUID

from drp.modules.organization.domain.entities.organization import (
    Branch,
    Company,
    Department,
    Designation,
)


class OrganizationRepository(Protocol):
    """Repository abstraction for single-company organization entities."""

    # Company
    async def get_company(self) -> Company | None: ...
    async def save_company(self, company: Company) -> Company: ...
    async def update_company(self, company: Company) -> Company: ...

    # Branch
    async def list_branches(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Branch]: ...
    async def count_branches(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int: ...
    async def get_branch_by_id(self, branch_id: UUID) -> Branch | None: ...
    async def get_branch_by_code(self, code: str) -> Branch | None: ...
    async def get_head_office(self, company_id: UUID) -> Branch | None: ...
    async def save_branch(self, branch: Branch) -> Branch: ...
    async def update_branch(self, branch: Branch) -> Branch: ...
    async def is_branch_referenced(self, branch_id: UUID) -> bool: ...

    # Department
    async def list_departments(
        self,
        *,
        offset: int,
        limit: int,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Department]: ...
    async def count_departments(
        self,
        *,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int: ...
    async def get_department_by_id(self, department_id: UUID) -> Department | None: ...
    async def get_department_by_code(
        self, company_id: UUID, code: str
    ) -> Department | None: ...
    async def save_department(self, department: Department) -> Department: ...
    async def update_department(self, department: Department) -> Department: ...
    async def is_department_referenced(self, department_id: UUID) -> bool: ...

    # Designation
    async def list_designations(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Designation]: ...
    async def count_designations(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int: ...
    async def get_designation_by_id(self, designation_id: UUID) -> Designation | None: ...
    async def get_designation_by_code(
        self, company_id: UUID, code: str
    ) -> Designation | None: ...
    async def save_designation(self, designation: Designation) -> Designation: ...
    async def update_designation(self, designation: Designation) -> Designation: ...
