from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from drp.modules.access_control.domain.entities.rbac import RoleScopeType


class PermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    code: str
    resource: str
    action: str
    description: str | None


class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    code: str
    name: str
    description: str | None
    scope_type: RoleScopeType
    is_system: bool
    is_active: bool
    created_at: datetime


class CreateRoleRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=120)
    scope_type: RoleScopeType = RoleScopeType.BRANCH
    description: str | None = Field(default=None, max_length=500)


class UpdateRoleRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    clear_description: bool = False


class UpdateRolePermissionsRequest(BaseModel):
    permission_codes: list[str]


class UserRoleAssignmentItem(BaseModel):
    role_id: UUID
    scope_type: RoleScopeType
    scope_id: UUID | None = None


class AssignUserRolesRequest(BaseModel):
    assignments: list[UserRoleAssignmentItem]


class UserRoleAssignmentResponse(BaseModel):
    id: UUID
    role_id: UUID
    role_code: str
    role_name: str
    scope_type: RoleScopeType
    scope_id: UUID | None


class UserBranchAccessItem(BaseModel):
    branch_id: UUID
    is_default: bool = False
    can_manage: bool = False


class AssignUserBranchesRequest(BaseModel):
    branches: list[UserBranchAccessItem]


class UserBranchAccessResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    branch_id: UUID
    is_default: bool
    can_manage: bool
