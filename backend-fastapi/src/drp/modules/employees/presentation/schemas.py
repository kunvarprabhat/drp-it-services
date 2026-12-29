from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from drp.modules.employees.domain.entities.employee import (
    EmploymentStatus,
    EmploymentType,
    Gender,
)


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    employee_code: str
    first_name: str
    middle_name: str | None
    last_name: str
    work_email: str | None
    personal_email: str | None
    phone: str
    alternate_phone: str | None
    date_of_birth: date | None
    gender: Gender | None
    joining_date: date
    employment_type: EmploymentType
    employment_status: EmploymentStatus
    primary_branch_id: UUID
    department_id: UUID | None
    designation_id: UUID | None
    manager_id: UUID | None
    profile_photo_ref: str | None
    address_line1: str | None
    city: str | None
    state: str | None
    country: str | None
    postal_code: str | None
    emergency_contact_name: str | None
    emergency_contact_phone: str | None
    emergency_contact_relation: str | None
    blood_group: str | None = None
    marital_status: str | None = None
    work_location: str | None = None
    probation_period_months: int | None = None
    confirmation_date: date | None = None
    current_address_line1: str | None = None
    permanent_address_line1: str | None = None
    termination_date: date | None
    termination_reason: str | None
    is_active: bool
    created_at: datetime
    created_by: UUID | None
    updated_at: datetime
    updated_by: UUID | None


class CreateEmployeeRequest(BaseModel):
    employee_code: str | None = Field(default=None, min_length=2, max_length=32)
    first_name: str = Field(..., min_length=1, max_length=80)
    middle_name: str | None = Field(default=None, max_length=80)
    last_name: str = Field(..., min_length=1, max_length=80)
    work_email: EmailStr | None = None
    personal_email: EmailStr | None = None
    phone: str = Field(..., min_length=5, max_length=32)
    alternate_phone: str | None = Field(default=None, max_length=32)
    date_of_birth: date | None = None
    gender: Gender | None = None
    joining_date: date
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    primary_branch_id: UUID
    department_id: UUID | None = None
    designation_id: UUID | None = None
    manager_id: UUID | None = None
    profile_photo_ref: str | None = Field(default=None, max_length=500)
    address_line1: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    emergency_contact_name: str | None = Field(default=None, max_length=120)
    emergency_contact_phone: str | None = Field(default=None, max_length=32)
    emergency_contact_relation: str | None = Field(default=None, max_length=60)
    blood_group: str | None = Field(default=None, max_length=10)
    marital_status: str | None = Field(default=None, max_length=30)
    work_location: str | None = Field(default=None, max_length=120)
    probation_period_months: int | None = Field(default=None, ge=0, le=60)
    confirmation_date: date | None = None
    current_address_line1: str | None = Field(default=None, max_length=255)
    permanent_address_line1: str | None = Field(default=None, max_length=255)


class UpdateEmployeeRequest(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=80)
    middle_name: str | None = Field(default=None, max_length=80)
    last_name: str | None = Field(default=None, min_length=1, max_length=80)
    work_email: EmailStr | None = None
    personal_email: EmailStr | None = None
    phone: str | None = Field(default=None, min_length=5, max_length=32)
    alternate_phone: str | None = Field(default=None, max_length=32)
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
    profile_photo_ref: str | None = Field(default=None, max_length=500)
    address_line1: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    emergency_contact_name: str | None = Field(default=None, max_length=120)
    emergency_contact_phone: str | None = Field(default=None, max_length=32)
    emergency_contact_relation: str | None = Field(default=None, max_length=60)
    blood_group: str | None = Field(default=None, max_length=10)
    marital_status: str | None = Field(default=None, max_length=30)
    work_location: str | None = Field(default=None, max_length=120)
    probation_period_months: int | None = Field(default=None, ge=0, le=60)
    confirmation_date: date | None = None
    current_address_line1: str | None = Field(default=None, max_length=255)
    permanent_address_line1: str | None = Field(default=None, max_length=255)


class TerminateEmployeeRequest(BaseModel):
    termination_date: date
    termination_reason: str | None = Field(default=None, max_length=1000)
