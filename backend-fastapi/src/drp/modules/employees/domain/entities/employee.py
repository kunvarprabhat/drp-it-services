from dataclasses import dataclass
from datetime import UTC, date, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError


class Gender(StrEnum):
    MALE = "male"
    FEMALE = "female"
    NON_BINARY = "non_binary"
    PREFER_NOT_TO_SAY = "prefer_not_to_say"


class EmploymentType(StrEnum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    CONTRACT = "contract"
    INTERN = "intern"


class EmploymentStatus(StrEnum):
    ACTIVE = "active"
    PROBATION = "probation"
    CONFIRMED = "confirmed"
    NOTICE_PERIOD = "notice_period"
    RESIGNED = "resigned"
    INACTIVE = "inactive"
    TERMINATED = "terminated"


def _req(value: str, field: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise DomainError(f"Employee {field} cannot be empty.")
    return cleaned


def _opt(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _opt_email(value: str | None) -> str | None:
    cleaned = _opt(value)
    return cleaned.lower() if cleaned else None


@dataclass(frozen=True, slots=True)
class Employee:
    """Employee domain entity (independent of ERP login User account)."""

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
    termination_date: date | None
    termination_reason: str | None
    is_active: bool
    created_at: datetime
    created_by: UUID | None
    updated_at: datetime
    updated_by: UUID | None
    # E2 extended optional master fields (default None for backward compatibility)
    blood_group: str | None = None
    marital_status: str | None = None
    work_location: str | None = None
    probation_period_months: int | None = None
    confirmation_date: date | None = None
    current_address_line1: str | None = None
    permanent_address_line1: str | None = None

    @classmethod
    def create(
        cls,
        *,
        company_id: UUID,
        employee_code: str,
        first_name: str,
        last_name: str,
        phone: str,
        joining_date: date,
        primary_branch_id: UUID,
        middle_name: str | None = None,
        work_email: str | None = None,
        personal_email: str | None = None,
        alternate_phone: str | None = None,
        date_of_birth: date | None = None,
        gender: Gender | None = None,
        employment_type: EmploymentType = EmploymentType.FULL_TIME,
        department_id: UUID | None = None,
        designation_id: UUID | None = None,
        manager_id: UUID | None = None,
        profile_photo_ref: str | None = None,
        address_line1: str | None = None,
        city: str | None = None,
        state: str | None = None,
        country: str | None = None,
        postal_code: str | None = None,
        emergency_contact_name: str | None = None,
        emergency_contact_phone: str | None = None,
        emergency_contact_relation: str | None = None,
        blood_group: str | None = None,
        marital_status: str | None = None,
        work_location: str | None = None,
        probation_period_months: int | None = None,
        confirmation_date: date | None = None,
        current_address_line1: str | None = None,
        permanent_address_line1: str | None = None,
    ) -> "Employee":
        code = _req(employee_code, "employee_code").upper()
        if date_of_birth is not None and date_of_birth >= joining_date:
            raise DomainError("Date of birth must be before joining date.")
        if probation_period_months is not None and probation_period_months < 0:
            raise DomainError("Probation period cannot be negative.")
        if confirmation_date is not None and confirmation_date < joining_date:
            raise DomainError("Confirmation date cannot be before joining date.")
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            company_id=company_id,
            employee_code=code,
            first_name=_req(first_name, "first_name"),
            middle_name=_opt(middle_name),
            last_name=_req(last_name, "last_name"),
            work_email=_opt_email(work_email),
            personal_email=_opt_email(personal_email),
            phone=_req(phone, "phone"),
            alternate_phone=_opt(alternate_phone),
            date_of_birth=date_of_birth,
            gender=gender,
            joining_date=joining_date,
            employment_type=employment_type,
            employment_status=EmploymentStatus.ACTIVE,
            primary_branch_id=primary_branch_id,
            department_id=department_id,
            designation_id=designation_id,
            manager_id=manager_id,
            profile_photo_ref=_opt(profile_photo_ref),
            address_line1=_opt(address_line1),
            city=_opt(city),
            state=_opt(state),
            country=_opt(country),
            postal_code=_opt(postal_code),
            emergency_contact_name=_opt(emergency_contact_name),
            emergency_contact_phone=_opt(emergency_contact_phone),
            emergency_contact_relation=_opt(emergency_contact_relation),
            termination_date=None,
            termination_reason=None,
            is_active=True,
            created_at=now,
            created_by=None,
            updated_at=now,
            updated_by=None,
            blood_group=_opt(blood_group),
            marital_status=_opt(marital_status),
            work_location=_opt(work_location),
            probation_period_months=probation_period_months,
            confirmation_date=confirmation_date,
            current_address_line1=_opt(current_address_line1),
            permanent_address_line1=_opt(permanent_address_line1),
        )
