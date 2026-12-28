from uuid import UUID

from fastapi import APIRouter, Depends, status

from drp.modules.access_control.application.use_cases.rbac_use_cases import (
    AssignUserBranchesUseCase,
    AssignUserRolesUseCase,
    BranchAccessInput,
    CreateRoleUseCase,
    ListPermissionsUseCase,
    ListRolesUseCase,
    RoleAssignmentInput,
    UpdateRolePermissionsUseCase,
)
from drp.modules.access_control.presentation.dependencies import (
    assign_user_branches_uc,
    assign_user_roles_uc,
    create_role_uc,
    list_permissions_uc,
    list_roles_uc,
    update_role_permissions_uc,
)
from drp.modules.access_control.presentation.schemas import (
    AssignUserBranchesRequest,
    AssignUserRolesRequest,
    CreateRoleRequest,
    PermissionResponse,
    RoleResponse,
    UpdateRolePermissionsRequest,
    UserBranchAccessResponse,
    UserRoleAssignmentResponse,
)
from drp.modules.auth.presentation.dependencies import require_permissions
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

rbac_router = APIRouter(tags=["RBAC"])


@rbac_router.get(
    "/roles",
    response_model=ApiResponse[list[RoleResponse]],
    dependencies=[Depends(require_permissions("roles:manage"))],
)
async def list_roles(
    use_case: ListRolesUseCase = Depends(list_roles_uc),
) -> ApiResponse[list[RoleResponse]]:
    roles = await use_case.execute()
    return ApiResponse(data=[RoleResponse.model_validate(r) for r in roles])


@rbac_router.post(
    "/roles",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[RoleResponse],
)
async def create_role(
    payload: CreateRoleRequest,
    principal: AuthPrincipal = Depends(require_permissions("roles:manage")),
    use_case: CreateRoleUseCase = Depends(create_role_uc),
) -> ApiResponse[RoleResponse]:
    role = await use_case.execute(
        code=payload.code,
        name=payload.name,
        scope_type=payload.scope_type,
        description=payload.description,
        actor=principal,
    )
    return ApiResponse(data=RoleResponse.model_validate(role))


@rbac_router.put(
    "/roles/{role_id}/permissions",
    response_model=ApiResponse[list[PermissionResponse]],
)
async def update_role_permissions(
    role_id: UUID,
    payload: UpdateRolePermissionsRequest,
    principal: AuthPrincipal = Depends(require_permissions("roles:manage")),
    use_case: UpdateRolePermissionsUseCase = Depends(update_role_permissions_uc),
) -> ApiResponse[list[PermissionResponse]]:
    perms = await use_case.execute(
        role_id=role_id, permission_codes=payload.permission_codes, actor=principal
    )
    return ApiResponse(data=[PermissionResponse.model_validate(p) for p in perms])


@rbac_router.get(
    "/permissions",
    response_model=ApiResponse[list[PermissionResponse]],
    dependencies=[Depends(require_permissions("roles:manage"))],
)
async def list_permissions(
    use_case: ListPermissionsUseCase = Depends(list_permissions_uc),
) -> ApiResponse[list[PermissionResponse]]:
    perms = await use_case.execute()
    return ApiResponse(data=[PermissionResponse.model_validate(p) for p in perms])


@rbac_router.put(
    "/users/{user_id}/roles",
    response_model=ApiResponse[list[UserRoleAssignmentResponse]],
)
async def assign_user_roles(
    user_id: UUID,
    payload: AssignUserRolesRequest,
    principal: AuthPrincipal = Depends(require_permissions("users:manage")),
    use_case: AssignUserRolesUseCase = Depends(assign_user_roles_uc),
) -> ApiResponse[list[UserRoleAssignmentResponse]]:
    assigned = await use_case.execute(
        target_user_id=user_id,
        assignments=[
            RoleAssignmentInput(
                role_id=a.role_id, scope_type=a.scope_type, scope_id=a.scope_id
            )
            for a in payload.assignments
        ],
        actor=principal,
    )
    return ApiResponse(
        data=[
            UserRoleAssignmentResponse(
                id=ur.id,
                role_id=ur.role_id,
                role_code=role.code,
                role_name=role.name,
                scope_type=ur.scope_type,
                scope_id=ur.scope_id,
            )
            for ur, role in assigned
        ]
    )


@rbac_router.put(
    "/users/{user_id}/branches",
    response_model=ApiResponse[list[UserBranchAccessResponse]],
)
async def assign_user_branches(
    user_id: UUID,
    payload: AssignUserBranchesRequest,
    principal: AuthPrincipal = Depends(require_permissions("branches:assign")),
    use_case: AssignUserBranchesUseCase = Depends(assign_user_branches_uc),
) -> ApiResponse[list[UserBranchAccessResponse]]:
    accesses = await use_case.execute(
        target_user_id=user_id,
        branches=[
            BranchAccessInput(
                branch_id=b.branch_id, is_default=b.is_default, can_manage=b.can_manage
            )
            for b in payload.branches
        ],
        actor=principal,
    )
    return ApiResponse(data=[UserBranchAccessResponse.model_validate(a) for a in accesses])
