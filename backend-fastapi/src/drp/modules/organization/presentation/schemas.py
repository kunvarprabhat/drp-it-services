from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class _OrmSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class CompanyResponse(_OrmSchema):
    id: UUID
    code: str
    name: str
    legal_name: str
    email: str | None
    phone: str | None
    website: str | None
    tax_id: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UpdateCompanyRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    legal_name: str | None = Field(default=None, min_length=2, max_length=200)
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=32)
    website: str | None = Field(default=None, max_length=255)
    tax_id: str | None = Field(default=None, max_length=64)


class BootstrapOrganizationRequest(BaseModel):
    company_code: str = Field(default="DRP", min_length=2, max_length=32)
    company_name: str = Field(default="DRP IT Services", min_length=2, max_length=160)
    legal_name: str = Field(default="DRP IT Services", min_length=2, max_length=200)
    email: str | None = Field(default="contactdrpits@gmail.com", max_length=254)
    phone: str | None = Field(default="+91 88699 25907", max_length=32)
    website: str | None = Field(default="https://drpits.com", max_length=255)
    head_office_code: str = Field(default="HO", min_length=2, max_length=32)
    head_office_name: str = Field(default="Head Office", min_length=2, max_length=160)
    timezone: str = Field(default="Asia/Kolkata", min_length=2, max_length=64)


class BranchResponse(_OrmSchema):
    id: UUID
    company_id: UUID
    code: str
    name: str
    is_head_office: bool
    email: str | None
    phone: str | None
    address_line1: str | None
    city: str | None
    state: str | None
    country: str | None
    postal_code: str | None
    timezone: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BootstrapOrganizationResponse(BaseModel):
    company: CompanyResponse
    head_office: BranchResponse
    created: bool


class CreateBranchRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    name: str = Field(..., min_length=2, max_length=160)
    is_head_office: bool = False
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=32)
    address_line1: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    timezone: str = Field(default="Asia/Kolkata", min_length=2, max_length=64)


class UpdateBranchRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    is_head_office: bool | None = None
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=32)
    address_line1: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    timezone: str | None = Field(default=None, min_length=2, max_length=64)


class DepartmentResponse(_OrmSchema):
    id: UUID
    company_id: UUID
    branch_id: UUID | None
    parent_department_id: UUID | None
    code: str
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateDepartmentRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    name: str = Field(..., min_length=2, max_length=160)
    branch_id: UUID | None = None
    parent_department_id: UUID | None = None


class UpdateDepartmentRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    branch_id: UUID | None = None
    clear_branch: bool = False
    parent_department_id: UUID | None = None
    clear_parent: bool = False


class DesignationResponse(_OrmSchema):
    id: UUID
    company_id: UUID
    code: str
    title: str
    level: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateDesignationRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    title: str = Field(..., min_length=2, max_length=160)
    level: int = Field(default=1, ge=1, le=50)


class UpdateDesignationRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    level: int | None = Field(default=None, ge=1, le=50)
