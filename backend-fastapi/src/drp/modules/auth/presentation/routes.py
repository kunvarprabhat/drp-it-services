import math
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response, status

from drp.core.config import settings
from drp.core.exceptions import UnauthorizedError
from drp.modules.auth.application.use_cases.auth_use_cases import (
    ChangePasswordUseCase,
    CreateUserUseCase,
    GetUserUseCase,
    ListUsersUseCase,
    LoginUseCase,
    LogoutUseCase,
    RefreshTokenUseCase,
    UpdateUserStatusUseCase,
    UpdateUserUseCase,
)
from drp.modules.auth.presentation.dependencies import (
    change_password_uc,
    create_user_uc,
    get_current_principal,
    get_user_uc,
    list_users_uc,
    login_uc,
    logout_uc,
    refresh_uc,
    require_permissions,
    update_user_status_uc,
    update_user_uc,
)
from drp.modules.auth.presentation.schemas import (
    AuthMeResponse,
    ChangePasswordRequest,
    CreateUserRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    TokenPairResponse,
    UpdateUserRequest,
    UpdateUserStatusRequest,
    UserResponse,
)
from drp.shared.middleware.rate_limit import rate_limit
from drp.shared.pagination.pagination_schema import PaginatedResponse, PaginationParams
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

auth_router = APIRouter(prefix="/auth", tags=["Auth"])
users_router = APIRouter(prefix="/users", tags=["Users"])

REFRESH_COOKIE_NAME = "drp_refresh_token"
REFRESH_COOKIE_PATH = "/api/v1/auth"


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.is_production,
        samesite="none" if settings.is_production else "lax",
        path=REFRESH_COOKIE_PATH,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        httponly=True,
        secure=settings.is_production,
        samesite="none" if settings.is_production else "lax",
        path=REFRESH_COOKIE_PATH,
    )


@auth_router.post(
    "/login",
    response_model=ApiResponse[TokenPairResponse],
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def login(
    payload: LoginRequest,
    response: Response,
    use_case: LoginUseCase = Depends(login_uc),
) -> ApiResponse[TokenPairResponse]:
    access_token, refresh_token, _ = await use_case.execute(
        email=str(payload.email), password=payload.password
    )
    _set_refresh_cookie(response, refresh_token)
    return ApiResponse(
        data=TokenPairResponse(access_token=access_token, refresh_token=refresh_token)
    )


@auth_router.post(
    "/refresh",
    response_model=ApiResponse[TokenPairResponse],
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
)
async def refresh_tokens(
    request: Request,
    response: Response,
    payload: RefreshRequest | None = None,
    use_case: RefreshTokenUseCase = Depends(refresh_uc),
) -> ApiResponse[TokenPairResponse]:
    raw_token = (
        payload.refresh_token if payload and payload.refresh_token else None
    ) or request.cookies.get(REFRESH_COOKIE_NAME)
    if not raw_token:
        raise UnauthorizedError("Refresh token not provided.")
    access_token, refresh_token = await use_case.execute(raw_refresh_token=raw_token)
    _set_refresh_cookie(response, refresh_token)
    return ApiResponse(
        data=TokenPairResponse(access_token=access_token, refresh_token=refresh_token)
    )


@auth_router.post("/logout", response_model=ApiResponse[None])
async def logout(
    request: Request,
    response: Response,
    payload: LogoutRequest | None = None,
    _principal: AuthPrincipal = Depends(get_current_principal),
    use_case: LogoutUseCase = Depends(logout_uc),
) -> ApiResponse[None]:
    raw_token = (
        payload.refresh_token if payload and payload.refresh_token else None
    ) or request.cookies.get(REFRESH_COOKIE_NAME)
    if raw_token:
        await use_case.execute(raw_refresh_token=raw_token)
    _clear_refresh_cookie(response)
    return ApiResponse(message="Logged out successfully.")


@auth_router.get("/me", response_model=ApiResponse[AuthMeResponse])
async def get_me(
    principal: AuthPrincipal = Depends(get_current_principal),
) -> ApiResponse[AuthMeResponse]:
    return ApiResponse(
        data=AuthMeResponse(
            user_id=principal.user_id,
            email=principal.email,
            is_company_admin=principal.is_company_admin,
            is_company_wide=principal.is_company_wide,
            roles=sorted(principal.roles),
            permissions=sorted(principal.permissions),
            branch_ids=sorted(principal.branch_ids),
            department_ids=sorted(principal.department_ids),
            default_branch_id=principal.default_branch_id,
        )
    )


@auth_router.post("/change-password", response_model=ApiResponse[None])
async def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    principal: AuthPrincipal = Depends(get_current_principal),
    use_case: ChangePasswordUseCase = Depends(change_password_uc),
) -> ApiResponse[None]:
    await use_case.execute(
        user_id=UUID(principal.user_id),
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    _clear_refresh_cookie(response)
    return ApiResponse(message="Password changed successfully. Please log in again.")


# --- Users Management ---


@users_router.get(
    "",
    response_model=ApiResponse[PaginatedResponse[UserResponse]],
    dependencies=[Depends(require_permissions("users:read"))],
)
async def list_users(
    pagination: PaginationParams = Depends(),
    search: str | None = Query(default=None, max_length=120),
    is_active: bool | None = Query(default=None),
    branch_id: UUID | None = Query(default=None),
    use_case: ListUsersUseCase = Depends(list_users_uc),
) -> ApiResponse[PaginatedResponse[UserResponse]]:
    items, total = await use_case.execute(
        offset=pagination.offset,
        limit=pagination.page_size,
        search=search,
        is_active=is_active,
        branch_id=branch_id,
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[UserResponse.model_validate(u) for u in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )


@users_router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[UserResponse],
)
async def create_user(
    payload: CreateUserRequest,
    principal: AuthPrincipal = Depends(require_permissions("users:manage")),
    use_case: CreateUserUseCase = Depends(create_user_uc),
) -> ApiResponse[UserResponse]:
    user = await use_case.execute(
        email=str(payload.email),
        password=payload.password,
        employee_id=payload.employee_id,
        is_company_admin=payload.is_company_admin,
        actor_is_company_admin=principal.is_company_admin,
    )
    return ApiResponse(data=UserResponse.model_validate(user))


@users_router.get(
    "/{user_id}",
    response_model=ApiResponse[UserResponse],
    dependencies=[Depends(require_permissions("users:read"))],
)
async def get_user(
    user_id: UUID,
    use_case: GetUserUseCase = Depends(get_user_uc),
) -> ApiResponse[UserResponse]:
    user = await use_case.execute(user_id)
    return ApiResponse(data=UserResponse.model_validate(user))


@users_router.patch("/{user_id}", response_model=ApiResponse[UserResponse])
async def update_user(
    user_id: UUID,
    payload: UpdateUserRequest,
    principal: AuthPrincipal = Depends(require_permissions("users:manage")),
    use_case: UpdateUserUseCase = Depends(update_user_uc),
) -> ApiResponse[UserResponse]:
    user = await use_case.execute(
        target_user_id=user_id,
        email=str(payload.email) if payload.email is not None else None,
        employee_id=payload.employee_id,
        clear_employee_id=payload.clear_employee_id,
        actor_user_id=UUID(principal.user_id),
        actor_is_company_admin=principal.is_company_admin,
    )
    return ApiResponse(data=UserResponse.model_validate(user))


@users_router.patch("/{user_id}/status", response_model=ApiResponse[UserResponse])
async def update_user_status(
    user_id: UUID,
    payload: UpdateUserStatusRequest,
    principal: AuthPrincipal = Depends(require_permissions("users:manage")),
    use_case: UpdateUserStatusUseCase = Depends(update_user_status_uc),
) -> ApiResponse[UserResponse]:
    user = await use_case.execute(
        target_user_id=user_id,
        is_active=payload.is_active,
        actor_user_id=UUID(principal.user_id),
    )
    return ApiResponse(data=UserResponse.model_validate(user))
