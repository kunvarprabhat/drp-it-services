from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str | None = Field(default=None, min_length=10)


class LogoutRequest(BaseModel):
    refresh_token: str | None = Field(default=None, min_length=10)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class SetupAccountRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)


class TokenPairResponse(BaseModel):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"


class AuthMeResponse(BaseModel):
    user_id: str
    email: str
    is_company_admin: bool
    is_company_wide: bool
    roles: list[str]
    permissions: list[str]
    branch_ids: list[str]
    department_ids: list[str]
    default_branch_id: str | None
    employee_id: str | None = None
    full_name: str | None = None
    profile_photo_url: str | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    employee_id: UUID | None
    email: str
    is_active: bool
    is_company_admin: bool
    last_login_at: datetime | None
    created_at: datetime
    updated_at: datetime


class CreateUserRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    employee_id: UUID | None = None
    is_company_admin: bool = False


class UpdateUserRequest(BaseModel):
    email: EmailStr | None = None
    employee_id: UUID | None = None
    clear_employee_id: bool = False


class UpdateUserStatusRequest(BaseModel):
    is_active: bool
