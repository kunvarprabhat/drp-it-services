from dataclasses import dataclass
from datetime import date
from uuid import UUID

from drp.modules.employees.domain.entities.employee import (
    EmploymentStatus,
    EmploymentType,
    Gender,
)


@dataclass(frozen=True, slots=True)
class CreateEmployeeCommand:
    first_name: str
    last_name: str
    phone: str
    joining_date: date
    primary_branch_id: UUID
    employee_code: str | None = None
    middle_name: str | None = None
    work_email: str | None = None
    personal_email: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    department_id: UUID | None = None
    designation_id: UUID | None = None
    manager_id: UUID | None = None
    profile_photo_ref: str | None = None
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    postal_code: str | None = None
    emergency_contact_name: str | None = None
    emergency_contact_phone: str | None = None
    emergency_contact_relation: str | None = None
    blood_group: str | None = None
    marital_status: str | None = None
    work_location: str | None = None
    probation_period_months: int | None = None
    confirmation_date: date | None = None
    current_address_line1: str | None = None
    permanent_address_line1: str | None = None


@dataclass(frozen=True, slots=True)
class UpdateEmployeeCommand:
    first_name: str | None = None
    middle_name: str | None = None
    last_name: str | None = None
    work_email: str | None = None
    personal_email: str | None = None
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    employment_type: EmploymentType | None = None
    primary_branch_id: UUID | None = None
    department_id: UUID | None = None
    clear_department: bool = False
    designation_id: UUID | None = None
    clear_designation: bool = False
    manager_id: UUID | None = None
    clear_manager: bool = False
    profile_photo_ref: str | None = None
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    postal_code: str | None = None
    emergency_contact_name: str | None = None
    emergency_contact_phone: str | None = None
    emergency_contact_relation: str | None = None
    blood_group: str | None = None
    marital_status: str | None = None
    work_location: str | None = None
    probation_period_months: int | None = None
    confirmation_date: date | None = None
    current_address_line1: str | None = None
    permanent_address_line1: str | None = None


@dataclass(frozen=True, slots=True)
class TerminateEmployeeCommand:
    termination_date: date
    termination_reason: str | None = None


@dataclass(frozen=True, slots=True)
class ListEmployeesQuery:
    offset: int
    limit: int
    search: str | None = None
    branch_id: UUID | None = None
    department_id: UUID | None = None
    designation_id: UUID | None = None
    employment_status: EmploymentStatus | None = None
    allowed_branch_ids: set[UUID] | None = None
    allowed_department_ids: set[UUID] | None = None
