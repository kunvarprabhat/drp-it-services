import math
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response, status

from drp.core.config import settings
from drp.core.exceptions import AppError, DomainError, ForbiddenError, UnauthorizedError
from drp.core.logging import get_logger
from drp.modules.access_control.domain.interfaces.rbac_repository import (
    AccessControlRepository,
)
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
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.auth.presentation.dependencies import (
    change_password_uc,
    create_user_uc,
    get_auth_emp_repository,
    get_auth_rbac_repository,
    get_auth_repository,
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
    ForgotPasswordRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    ResetPasswordRequest,
    SetupAccountRequest,
    TokenPairResponse,
    UpdateUserRequest,
    UpdateUserStatusRequest,
    UserResponse,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.shared.middleware.rate_limit import rate_limit
from drp.shared.pagination.pagination_schema import PaginatedResponse, PaginationParams
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

logger = get_logger(__name__)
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


def _verify_csrf_origin(request: Request, *, uses_cookie: bool = False) -> None:
    """Validate Origin header on cookie-authenticated mutations to mitigate CSRF.

    - When an Origin header is present (including ``Origin: null``), it must match
      an allowed origin in ``settings.cors_origin_list``.
    - When Origin is absent AND the request relies on the HttpOnly refresh cookie
      (no explicit JSON body refresh_token), reject with 403.
    """
    origin = request.headers.get("origin")
    if not origin:
        if uses_cookie:
            raise ForbiddenError(
                "Cross-site request rejected: Origin header required for cookie auth."
            )
        return
    normalized_origin = origin.strip().rstrip("/").lower()
    allowed = {o.strip().rstrip("/").lower() for o in settings.cors_origin_list}
    if normalized_origin not in allowed:
        raise ForbiddenError("Cross-site request rejected: untrusted Origin.")


async def _assert_user_branch_scope(
    target_user_id: UUID,
    principal: AuthPrincipal,
    rbac_repo: AccessControlRepository,
    action: str,
) -> None:
    if principal.is_company_wide or str(target_user_id) == principal.user_id:
        return
    target_branches = {
        str(b.branch_id) for b in await rbac_repo.get_user_branch_access(target_user_id)
    }
    if not target_branches.intersection(principal.branch_ids):
        raise ForbiddenError(
            f"Cannot {action} user outside your authorized branches."
        )


def _is_browser_client(request: Request) -> bool:
    """Detect browser clients so refresh_token is kept exclusively in HttpOnly cookies."""
    return bool(request.headers.get("origin")) or (
        request.headers.get("x-client-type", "").strip().lower() == "browser"
    )


@auth_router.post(
    "/login",
    response_model=ApiResponse[TokenPairResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def login(
    request: Request,
    payload: LoginRequest,
    response: Response,
    use_case: LoginUseCase = Depends(login_uc),
) -> ApiResponse[TokenPairResponse]:
    access_token, refresh_token, _ = await use_case.execute(
        email=str(payload.email), password=payload.password
    )
    _set_refresh_cookie(response, refresh_token)
    body_refresh = None if _is_browser_client(request) else refresh_token
    return ApiResponse(
        data=TokenPairResponse(access_token=access_token, refresh_token=body_refresh)
    )


@auth_router.post(
    "/refresh",
    response_model=ApiResponse[TokenPairResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
)
async def refresh_tokens(
    request: Request,
    response: Response,
    payload: RefreshRequest | None = None,
    use_case: RefreshTokenUseCase = Depends(refresh_uc),
) -> ApiResponse[TokenPairResponse]:
    body_token = payload.refresh_token if payload and payload.refresh_token else None
    cookie_token = request.cookies.get(REFRESH_COOKIE_NAME)
    _verify_csrf_origin(request, uses_cookie=bool(cookie_token and not body_token))
    raw_token = body_token or cookie_token
    if not raw_token:
        raise UnauthorizedError("Refresh token not provided.")
    access_token, refresh_token = await use_case.execute(raw_refresh_token=raw_token)
    _set_refresh_cookie(response, refresh_token)
    body_refresh = None if _is_browser_client(request) else refresh_token
    return ApiResponse(
        data=TokenPairResponse(access_token=access_token, refresh_token=body_refresh)
    )


@auth_router.post("/logout", response_model=ApiResponse[None])
async def logout(
    request: Request,
    response: Response,
    payload: LogoutRequest | None = None,
    _principal: AuthPrincipal = Depends(get_current_principal),
    use_case: LogoutUseCase = Depends(logout_uc),
) -> ApiResponse[None]:
    body_token = payload.refresh_token if payload and payload.refresh_token else None
    cookie_token = request.cookies.get(REFRESH_COOKIE_NAME)
    _verify_csrf_origin(request, uses_cookie=bool(cookie_token and not body_token))
    raw_token = body_token or cookie_token
    if raw_token:
        await use_case.execute(raw_refresh_token=raw_token)
    _clear_refresh_cookie(response)
    return ApiResponse(message="Logged out successfully.")


@auth_router.get("/me", response_model=ApiResponse[AuthMeResponse])
async def get_me(
    principal: AuthPrincipal = Depends(get_current_principal),
    auth_repo: AuthRepository = Depends(get_auth_repository),
    emp_repo: EmployeeRepository = Depends(get_auth_emp_repository),
) -> ApiResponse[AuthMeResponse]:
    employee_id: str | None = None
    full_name: str | None = None
    profile_photo_url: str | None = None
    user_row = await auth_repo.get_user_by_id(UUID(principal.user_id))
    if user_row is not None and user_row.employee_id is not None:
        emp = await emp_repo.get_by_id(user_row.employee_id)
        if emp is not None:
            employee_id = str(emp.id)
            parts = [p for p in (emp.first_name, emp.middle_name, emp.last_name) if p]
            full_name = " ".join(parts) or None
            if emp.profile_photo_ref:
                profile_photo_url = f"/employees/{emp.id}/photo"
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
            employee_id=employee_id,
            full_name=full_name,
            profile_photo_url=profile_photo_url,
        )
    )


@auth_router.post(
    "/change-password",
    response_model=ApiResponse[None],
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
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


@auth_router.post(
    "/setup-account",
    response_model=ApiResponse[None],
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def setup_account(payload: SetupAccountRequest) -> ApiResponse[None]:
    """Activate a pending employee account using a single-use hashed setup token."""
    import hashlib
    from datetime import UTC, datetime

    from sqlalchemy import select

    from drp.core.security import PasswordService
    from drp.modules.auth.infrastructure.models.account_setup_token_model import (
        AccountSetupTokenModel,
    )
    from drp.modules.auth.infrastructure.models.auth_model import UserModel
    from drp.shared.database.session import get_session_factory

    session_factory = get_session_factory()
    if session_factory is None:
        raise AppError(
            "Database connection is not configured for account setup.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )

    token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
    now = datetime.now(UTC)
    async with session_factory() as session:
        result = await session.execute(
            select(AccountSetupTokenModel)
            .where(AccountSetupTokenModel.token_hash == token_hash)
            .with_for_update()
        )
        token_row = result.scalar_one_or_none()
        if (
            token_row is None
            or token_row.used_at is not None
            or token_row.revoked_at is not None
            or token_row.expires_at <= now
        ):
            raise DomainError("Invalid, expired, or already used account setup link.")

        user_res = await session.execute(
            select(UserModel).where(UserModel.id == token_row.user_id).with_for_update()
        )
        user_row = user_res.scalar_one_or_none()
        if user_row is None:
            raise DomainError("Invalid, expired, or already used account setup link.")

        user_row.password_hash = PasswordService.hash_password(payload.new_password)
        user_row.is_active = True
        user_row.password_changed_at = now
        token_row.used_at = now
        await session.commit()

    return ApiResponse(message="Account activated successfully. You can now sign in.")


@auth_router.post(
    "/forgot-password",
    response_model=ApiResponse[None],
    dependencies=[Depends(rate_limit(max_requests=5, window_seconds=60))],
)
async def forgot_password(payload: ForgotPasswordRequest) -> ApiResponse[None]:
    """Issue a single-use password reset link without disclosing account existence."""
    import hashlib
    import secrets
    from datetime import UTC, datetime, timedelta

    from sqlalchemy import select

    from drp.modules.auth.infrastructure.models.account_setup_token_model import (
        AccountSetupTokenModel,
    )
    from drp.modules.auth.infrastructure.models.auth_model import UserModel
    from drp.modules.emails.application.services.queue_worker import ensure_email_watermark
    from drp.modules.emails.infrastructure.repositories.email_repository import (
        SqlAlchemyEmailRepository,
    )
    from drp.modules.emails.presentation.routes import build_provider_adapter
    from drp.shared.database.session import get_session_factory

    generic_msg = (
        "If an active account matches that email address, a password reset link has been sent."
    )
    session_factory = get_session_factory()
    if session_factory is None:
        return ApiResponse(message=generic_msg)

    normalized_email = str(payload.email).strip().lower()
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = datetime.now(UTC)

    should_send = False
    async with session_factory() as session:
        user_res = await session.execute(
            select(UserModel).where(UserModel.email == normalized_email)
        )
        user_row = user_res.scalar_one_or_none()
        if user_row is not None:
            session.add(
                AccountSetupTokenModel(
                    user_id=user_row.id,
                    token_hash=token_hash,
                    expires_at=now + timedelta(hours=1),
                )
            )
            await session.commit()
            should_send = True

    if should_send and settings.is_production:
        from drp.modules.emails.application.services.queue_worker import (
            render_delivery_bodies,
        )
        from drp.modules.emails.infrastructure.models.email_model import (
            EmailTemplateModel,
        )

        base_url = "https://www.drpits.com"
        reset_url = f"{base_url}/erp/reset-password?token={raw_token}"
        recipient_name = (
            normalized_email.split("@", 1)[0].replace(".", " ").replace("_", " ").title()
            or "Team Member"
        )
        template_ctx = {
            "company_name": "DRP IT Services",
            "recipient_name": recipient_name,
            "recipient_email": normalized_email,
            "reset_password_url": reset_url,
            "login_url": f"{base_url}/erp/login",
            "website_url": base_url,
            "support_email": "contactdrpits@gmail.com",
            "support_phone": "+91 88699 25907",
            "current_date": now.strftime("%d %b %Y"),
        }
        fallback_subject = "Reset your DRP IT Services ERP password"
        fallback_html = ensure_email_watermark(
            '<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#f8fafc;'
            'font-family:Arial,sans-serif;color:#1e293b;">'
            '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;'
            'border-radius:10px;padding:28px;">'
            '<h2 style="margin:0 0 12px 0;font-size:20px;color:#0f172a;">'
            "Reset Your ERP Password</h2>"
            '<p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;">'
            "We received a request to reset the password for your DRP IT Services ERP account. "
            "Click the button below to choose a new password. This link expires in 1 hour.</p>"
            f'<p style="margin:24px 0;"><a href="{reset_url}" '
            'style="display:inline-block;background:#2b7bba;color:#ffffff;padding:12px 24px;'
            'border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;">'
            "Reset Password</a></p>"
            '<p style="margin:16px 0 0 0;font-size:12px;color:#64748b;">'
            "If you did not request this, you can safely ignore this email.</p>"
            "</div></body></html>"
        )
        fallback_text = (
            "We received a request to reset your DRP IT Services ERP password.\n\n"
            f"Reset link (expires in 1 hour): {reset_url}\n\n"
            "If you did not request this, you can safely ignore this email."
        )
        try:
            async with session_factory() as session:
                tpl_res = await session.execute(
                    select(EmailTemplateModel).where(
                        EmailTemplateModel.slug == "password_reset",
                        EmailTemplateModel.status != "archived",
                    )
                )
                tpl = tpl_res.scalar_one_or_none()
                if tpl is not None and (tpl.published_html or tpl.rendered_html):
                    raw_subject = tpl.subject or fallback_subject
                    raw_html = tpl.published_html or tpl.rendered_html
                    raw_text = tpl.published_plain_text or tpl.plain_text or fallback_text
                    _, rendered_subject = render_delivery_bodies(
                        "", raw_subject, template_ctx
                    )
                    html_body, text_body = render_delivery_bodies(
                        raw_html, raw_text, template_ctx
                    )
                    html_body = ensure_email_watermark(html_body)
                    subject = rendered_subject
                else:
                    subject = fallback_subject
                    html_body = fallback_html
                    text_body = fallback_text

                email_repo = SqlAlchemyEmailRepository(session)
                providers = await email_repo.list_providers()
                active = next((p for p in providers if p.is_default and p.is_active), None)
                if active is not None and active.smtp_host and active.from_email:
                    sender = build_provider_adapter(active)
                    send_res = await sender.send(
                        to_email=normalized_email,
                        subject=subject,
                        html_body=html_body,
                        text_body=text_body,
                    )
                    if not send_res.success:
                        logger.warning(
                            "Forgot password email send failed: %s",
                            send_res.error,
                        )
        except Exception:
            logger.exception("Forgot password email dispatch error")

    return ApiResponse(message=generic_msg)


@auth_router.post(
    "/reset-password",
    response_model=ApiResponse[None],
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def reset_password(payload: ResetPasswordRequest) -> ApiResponse[None]:
    """Reset a user's password using a single-use hashed reset token."""
    import hashlib
    from datetime import UTC, datetime

    from sqlalchemy import select

    from drp.core.security import PasswordService
    from drp.modules.auth.infrastructure.models.account_setup_token_model import (
        AccountSetupTokenModel,
    )
    from drp.modules.auth.infrastructure.models.auth_model import UserModel
    from drp.shared.database.session import get_session_factory

    session_factory = get_session_factory()
    if session_factory is None:
        raise AppError(
            "Database connection is not configured for password reset.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )

    token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
    now = datetime.now(UTC)
    async with session_factory() as session:
        result = await session.execute(
            select(AccountSetupTokenModel)
            .where(AccountSetupTokenModel.token_hash == token_hash)
            .with_for_update()
        )
        token_row = result.scalar_one_or_none()
        if (
            token_row is None
            or token_row.used_at is not None
            or token_row.revoked_at is not None
            or token_row.expires_at <= now
        ):
            raise DomainError("Invalid, expired, or already used password reset link.")

        user_res = await session.execute(
            select(UserModel).where(UserModel.id == token_row.user_id).with_for_update()
        )
        user_row = user_res.scalar_one_or_none()
        if user_row is None:
            raise DomainError("Invalid, expired, or already used password reset link.")

        user_row.password_hash = PasswordService.hash_password(payload.new_password)
        user_row.is_active = True
        user_row.password_changed_at = now
        token_row.used_at = now
        await session.commit()

    return ApiResponse(message="Password reset successfully. You can now sign in.")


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
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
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
    principal: AuthPrincipal = Depends(get_current_principal),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    use_case: GetUserUseCase = Depends(get_user_uc),
) -> ApiResponse[UserResponse]:
    user = await use_case.execute(user_id)
    await _assert_user_branch_scope(user.id, principal, rbac_repo, "view")
    return ApiResponse(data=UserResponse.model_validate(user))


@users_router.patch("/{user_id}", response_model=ApiResponse[UserResponse])
async def update_user(
    user_id: UUID,
    payload: UpdateUserRequest,
    principal: AuthPrincipal = Depends(require_permissions("users:manage")),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    use_case: UpdateUserUseCase = Depends(update_user_uc),
) -> ApiResponse[UserResponse]:
    await _assert_user_branch_scope(user_id, principal, rbac_repo, "update")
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
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    get_uc: GetUserUseCase = Depends(get_user_uc),
    use_case: UpdateUserStatusUseCase = Depends(update_user_status_uc),
) -> ApiResponse[UserResponse]:
    target = await get_uc.execute(user_id)
    if target.is_company_admin and not principal.is_company_admin:
        raise ForbiddenError("Only a Company Admin can change a Company Admin account status.")
    await _assert_user_branch_scope(user_id, principal, rbac_repo, "change status for")
    user = await use_case.execute(
        target_user_id=user_id,
        is_active=payload.is_active,
        actor_user_id=UUID(principal.user_id),
    )
    return ApiResponse(data=UserResponse.model_validate(user))
