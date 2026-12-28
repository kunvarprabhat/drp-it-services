from dataclasses import replace
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from drp.core.config import settings
from drp.core.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    UnauthorizedError,
)
from drp.core.logging import get_logger
from drp.core.security import PasswordService, TokenService
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.auth.domain.auth_user import AuthUser, RefreshToken
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork

logger = get_logger("drp.auth.security")


class LoginUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, *, email: str, password: str) -> tuple[str, str, AuthUser]:
        cleaned_email = email.strip().lower()
        async with self._uow:
            user = await self._auth_repo.get_user_by_email(cleaned_email)
            if user is None or not PasswordService.verify_password(password, user.password_hash):
                logger.warning("Failed login attempt for email=%s", cleaned_email)
                if self._audit is not None:
                    await self._audit.record(
                        action="auth.login_failed",
                        resource_type="user",
                        actor_user_id=user.id if user else None,
                        after_data={"email": cleaned_email, "reason": "invalid_credentials"},
                    )
                    await self._uow.commit()
                raise UnauthorizedError("Invalid email or password.")
            if not user.is_active:
                logger.warning("Inactive user login rejected user_id=%s", user.id)
                if self._audit is not None:
                    await self._audit.record(
                        action="auth.login_failed",
                        resource_type="user",
                        resource_id=user.id,
                        actor_user_id=user.id,
                        after_data={"email": cleaned_email, "reason": "inactive_user"},
                    )
                    await self._uow.commit()
                raise UnauthorizedError("Invalid email or password.")

            now = datetime.now(UTC)
            updated_user = await self._auth_repo.update_user(
                replace(user, last_login_at=now, updated_at=now)
            )
            access_token = TokenService.create_access_token(str(user.id))
            raw_refresh, jti = TokenService.create_refresh_token(str(user.id))
            await self._auth_repo.save_refresh_token(
                RefreshToken(
                    id=uuid4(),
                    user_id=user.id,
                    token_hash=TokenService.hash_token(raw_refresh),
                    jti=jti,
                    family_id=uuid4(),
                    expires_at=now + timedelta(days=settings.refresh_token_expire_days),
                    revoked_at=None,
                    created_at=now,
                )
            )
            if self._audit is not None:
                await self._audit.record(
                    action="auth.login_success",
                    resource_type="user",
                    resource_id=user.id,
                    actor_user_id=user.id,
                    after_data={"email": user.email},
                )
            await self._uow.commit()
            logger.info("User logged in user_id=%s", user.id)
            return access_token, raw_refresh, updated_user


class RefreshTokenUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, *, raw_refresh_token: str) -> tuple[str, str]:
        payload = TokenService.decode_token(raw_refresh_token, expected_type="refresh")
        token_hash = TokenService.hash_token(raw_refresh_token)

        async with self._uow:
            stored = await self._auth_repo.get_refresh_token_by_hash(
                token_hash, for_update=True
            )
            if stored is None:
                raise UnauthorizedError("Invalid refresh token.")

            if stored.is_revoked or stored.replaced_by_token_id is not None:
                logger.warning(
                    "Refresh token reuse detected user_id=%s family_id=%s",
                    stored.user_id,
                    stored.family_id,
                )
                await self._auth_repo.revoke_token_family(stored.family_id)
                if self._audit is not None:
                    await self._audit.record(
                        action="auth.refresh_reuse_detected",
                        resource_type="refresh_token",
                        resource_id=stored.family_id,
                        actor_user_id=stored.user_id,
                        after_data={"family_id": str(stored.family_id)},
                    )
                await self._uow.commit()
                raise UnauthorizedError("Refresh token reuse detected. Session revoked.")

            if stored.is_expired:
                raise UnauthorizedError("Refresh token has expired.")

            user = await self._auth_repo.get_user_by_id(UUID(str(payload["sub"])))
            if user is None or not user.is_active:
                raise UnauthorizedError("User account is inactive or missing.")

            now = datetime.now(UTC)
            new_raw_refresh, new_jti = TokenService.create_refresh_token(str(user.id))
            new_token = await self._auth_repo.save_refresh_token(
                RefreshToken(
                    id=uuid4(),
                    user_id=user.id,
                    token_hash=TokenService.hash_token(new_raw_refresh),
                    jti=new_jti,
                    family_id=stored.family_id,
                    expires_at=now + timedelta(days=settings.refresh_token_expire_days),
                    revoked_at=None,
                    created_at=now,
                )
            )
            await self._auth_repo.update_refresh_token(
                replace(stored, revoked_at=now, replaced_by_token_id=new_token.id)
            )
            access_token = TokenService.create_access_token(str(user.id))
            await self._uow.commit()
            return access_token, new_raw_refresh


class LogoutUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, *, raw_refresh_token: str) -> None:
        TokenService.decode_token(raw_refresh_token, expected_type="refresh")
        token_hash = TokenService.hash_token(raw_refresh_token)
        async with self._uow:
            stored = await self._auth_repo.get_refresh_token_by_hash(
                token_hash, for_update=True
            )
            if stored is not None and not stored.is_revoked:
                await self._auth_repo.update_refresh_token(
                    replace(stored, revoked_at=datetime.now(UTC))
                )
                if self._audit is not None:
                    await self._audit.record(
                        action="auth.logout",
                        resource_type="user",
                        resource_id=stored.user_id,
                        actor_user_id=stored.user_id,
                    )
                await self._uow.commit()


class ChangePasswordUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self, *, user_id: UUID, current_password: str, new_password: str
    ) -> None:
        async with self._uow:
            user = await self._auth_repo.get_user_by_id(user_id)
            if user is None or not user.is_active:
                raise NotFoundError("Active user not found.")
            if not PasswordService.verify_password(current_password, user.password_hash):
                raise UnauthorizedError("Current password is incorrect.")

            now = datetime.now(UTC)
            await self._auth_repo.update_user(
                replace(
                    user,
                    password_hash=PasswordService.hash_password(new_password),
                    password_changed_at=now,
                    updated_at=now,
                )
            )
            await self._auth_repo.revoke_all_user_tokens(user.id)
            if self._audit is not None:
                await self._audit.record(
                    action="auth.password_changed",
                    resource_type="user",
                    resource_id=user.id,
                    actor_user_id=user.id,
                )
            await self._uow.commit()
            logger.info("Password changed and sessions revoked user_id=%s", user.id)


class CreateUserUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        emp_repo: EmployeeRepository | None = None,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        email: str,
        password: str,
        employee_id: UUID | None = None,
        is_company_admin: bool = False,
        actor_is_company_admin: bool = False,
    ) -> AuthUser:
        if is_company_admin and not actor_is_company_admin:
            raise ForbiddenError("Only a Company Admin can create another Company Admin.")

        async with self._uow:
            cleaned = email.strip().lower()
            if await self._auth_repo.get_user_by_email(cleaned) is not None:
                raise ConflictError(f"User with email '{cleaned}' already exists.")

            if employee_id is not None:
                if self._emp_repo is not None:
                    emp = await self._emp_repo.get_by_id(employee_id)
                    if emp is None:
                        raise NotFoundError("Referenced employee not found.")
                if await self._auth_repo.get_user_by_employee_id(employee_id) is not None:
                    raise ConflictError("Employee is already linked to a user account.")

            user = AuthUser.create(
                email=cleaned,
                password_hash=PasswordService.hash_password(password),
                employee_id=employee_id,
                is_company_admin=is_company_admin,
            )
            saved = await self._auth_repo.save_user(user)
            if self._audit is not None:
                await self._audit.record(
                    action="user.created",
                    resource_type="user",
                    resource_id=saved.id,
                    after_data={
                        "email": saved.email,
                        "employee_id": str(saved.employee_id) if saved.employee_id else None,
                        "is_company_admin": saved.is_company_admin,
                    },
                )
            await self._uow.commit()
            logger.info("User account created user_id=%s", saved.id)
            return saved


class UpdateUserStatusUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self, *, target_user_id: UUID, is_active: bool, actor_user_id: UUID
    ) -> AuthUser:
        if target_user_id == actor_user_id and not is_active:
            raise ForbiddenError("You cannot deactivate your own account.")

        async with self._uow:
            user = await self._auth_repo.get_user_by_id(target_user_id)
            if user is None:
                raise NotFoundError("User not found.")

            updated = await self._auth_repo.update_user(
                replace(user, is_active=is_active, updated_at=datetime.now(UTC))
            )
            if not is_active:
                await self._auth_repo.revoke_all_user_tokens(user.id)
            if self._audit is not None:
                await self._audit.record(
                    action="user.status_updated",
                    resource_type="user",
                    resource_id=user.id,
                    before_data={"is_active": user.is_active},
                    after_data={"is_active": is_active},
                )
            await self._uow.commit()
            logger.info("User status updated user_id=%s is_active=%s", user.id, is_active)
            return updated


class UpdateUserUseCase:
    """Edit safe user profile fields (email, employee link) without changing password or roles."""

    def __init__(
        self,
        auth_repo: AuthRepository,
        emp_repo: EmployeeRepository | None = None,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._emp_repo = emp_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        target_user_id: UUID,
        email: str | None = None,
        employee_id: UUID | None = None,
        clear_employee_id: bool = False,
        actor_user_id: UUID,
        actor_is_company_admin: bool = False,
    ) -> AuthUser:
        async with self._uow:
            user = await self._auth_repo.get_user_by_id(target_user_id)
            if user is None:
                raise NotFoundError("User not found.")
            if user.is_company_admin and not actor_is_company_admin:
                raise ForbiddenError("Only a Company Admin can modify a Company Admin account.")

            new_email = user.email
            if email is not None:
                cleaned = email.strip().lower()
                if cleaned != user.email:
                    existing = await self._auth_repo.get_user_by_email(cleaned)
                    if existing is not None and existing.id != user.id:
                        raise ConflictError(f"User with email '{cleaned}' already exists.")
                    new_email = cleaned

            new_employee_id = user.employee_id
            if clear_employee_id:
                new_employee_id = None
            elif employee_id is not None and employee_id != user.employee_id:
                if self._emp_repo is not None:
                    emp = await self._emp_repo.get_by_id(employee_id)
                    if emp is None:
                        raise NotFoundError("Referenced employee not found.")
                linked = await self._auth_repo.get_user_by_employee_id(employee_id)
                if linked is not None and linked.id != user.id:
                    raise ConflictError("Employee is already linked to another user account.")
                new_employee_id = employee_id

            now = datetime.now(UTC)
            updated = await self._auth_repo.update_user(
                replace(
                    user,
                    email=new_email,
                    employee_id=new_employee_id,
                    updated_at=now,
                    updated_by=actor_user_id,
                )
            )
            if self._audit is not None:
                await self._audit.record(
                    action="user.updated",
                    resource_type="user",
                    resource_id=user.id,
                    actor_user_id=actor_user_id,
                    before_data={
                        "email": user.email,
                        "employee_id": str(user.employee_id) if user.employee_id else None,
                    },
                    after_data={
                        "email": updated.email,
                        "employee_id": str(updated.employee_id) if updated.employee_id else None,
                    },
                )
            await self._uow.commit()
            logger.info("User profile updated user_id=%s by actor=%s", user.id, actor_user_id)
            return updated


class ListUsersUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        uow: UnitOfWork | None = None,
        rbac_repo=None,
    ) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._rbac_repo = rbac_repo

    async def execute(
        self,
        *,
        offset: int,
        limit: int,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
    ) -> tuple[list[AuthUser], int]:
        async with self._uow:
            # In-memory test double helper for branch_id filtering without SQLAlchemy
            if (
                branch_id is not None
                and self._rbac_repo is not None
                and hasattr(self._rbac_repo, "_user_branches")
            ):
                matching_ids = {
                    uid
                    for uid, accesses in self._rbac_repo._user_branches.items()
                    if any(a.branch_id == branch_id for a in accesses)
                }
                return (
                    await self._auth_repo.list_users(  # type: ignore[call-arg]
                        offset=offset,
                        limit=limit,
                        search=search,
                        is_active=is_active,
                        branch_id=branch_id,
                        user_ids=matching_ids,
                    ),
                    await self._auth_repo.count_users(  # type: ignore[call-arg]
                        search=search,
                        is_active=is_active,
                        branch_id=branch_id,
                        user_ids=matching_ids,
                    ),
                )
            return (
                await self._auth_repo.list_users(
                    offset=offset,
                    limit=limit,
                    search=search,
                    is_active=is_active,
                    branch_id=branch_id,
                ),
                await self._auth_repo.count_users(
                    search=search,
                    is_active=is_active,
                    branch_id=branch_id,
                ),
            )


class GetUserUseCase:
    def __init__(self, auth_repo: AuthRepository, uow: UnitOfWork | None = None) -> None:
        self._auth_repo = auth_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, user_id: UUID) -> AuthUser:
        async with self._uow:
            user = await self._auth_repo.get_user_by_id(user_id)
            if user is None:
                raise NotFoundError("User not found.")
            return user
