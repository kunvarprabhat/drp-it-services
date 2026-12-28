from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True, slots=True)
class UpdateCompanyCommand:
    name: str | None = None
    legal_name: str | None = None
    email: str | None = None
    phone: str | None = None
    website: str | None = None
    tax_id: str | None = None


@dataclass(frozen=True, slots=True)
class BootstrapOrganizationCommand:
    company_code: str = "DRP"
    company_name: str = "DRP IT Services"
    legal_name: str = "DRP IT Services"
    email: str | None = None
    phone: str | None = None
    website: str | None = "https://drpits.com"
    head_office_code: str = "HO"
    head_office_name: str = "Head Office"
    timezone: str = "Asia/Kolkata"


@dataclass(frozen=True, slots=True)
class CreateBranchCommand:
    code: str
    name: str
    is_head_office: bool = False
    email: str | None = None
    phone: str | None = None
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    postal_code: str | None = None
    timezone: str = "Asia/Kolkata"


@dataclass(frozen=True, slots=True)
class UpdateBranchCommand:
    name: str | None = None
    is_head_office: bool | None = None
    email: str | None = None
    phone: str | None = None
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    postal_code: str | None = None
    timezone: str | None = None


@dataclass(frozen=True, slots=True)
class CreateDepartmentCommand:
    code: str
    name: str
    branch_id: UUID | None = None
    parent_department_id: UUID | None = None


@dataclass(frozen=True, slots=True)
class UpdateDepartmentCommand:
    name: str | None = None
    branch_id: UUID | None = None
    clear_branch: bool = False
    parent_department_id: UUID | None = None
    clear_parent: bool = False


@dataclass(frozen=True, slots=True)
class CreateDesignationCommand:
    code: str
    title: str
    level: int = 1


@dataclass(frozen=True, slots=True)
class UpdateDesignationCommand:
    title: str | None = None
    level: int | None = None
