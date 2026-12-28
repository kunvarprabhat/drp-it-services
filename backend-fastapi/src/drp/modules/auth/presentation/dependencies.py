from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from uuid import UUID

from fastapi import Depends, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from drp.core.config import settings
from drp.core.exceptions import AppError, ForbiddenError, UnauthorizedError
from drp.core.security import TokenService
from drp.modules.access_control.domain.entities.rbac import RoleScopeType
from drp.modules.access_control.domain.interfaces.rbac_repository import (
    AccessControlRepository,
)
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
    SqlAlchemyAccessControlRepository,
)
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    SqlAlchemyAuditRepository,
)
from drp.modules.audit.presentation.dependencies import _in_memory_audit_repo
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
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
    SqlAlchemyAuthRepository,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    SqlAlchemyEmployeeRepository,
)
from drp.modules.employees.presentation.dependencies import _in_memory_emp_repo
from drp.modules.organization.domain.branch_context import BranchContext
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    SqlAlchemyOrganizationRepository,
)
from drp.modules.organization.presentation.dependencies import _in_memory_org_repo
from drp.shared.database.audit_context import reset_actor_id, set_actor_id
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork
from drp.shared.permissions.rbac import AuthPrincipal, ensure_permissions

_bearer_scheme = HTTPBearer(auto_error=False)
_in_memory_auth_repo = InMemoryAuthRepository()
_in_memory_rbac_repo = InMemoryAccessControlRepository()


async def get_auth_uow() -> AsyncGenerator[UnitOfWork, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        yield InMemoryUnitOfWork()
        return
    async with session_factory() as session:
        yield SqlAlchemyUnitOfWork(session)


def get_auth_repository(uow: UnitOfWork = Depends(get_auth_uow)) -> AuthRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyAuthRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_auth_repo


def get_auth_rbac_repository(
    uow: UnitOfWork = Depends(get_auth_uow),
) -> AccessControlRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyAccessControlRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_rbac_repo


def get_auth_emp_repository(
    uow: UnitOfWork = Depends(get_auth_uow),
) -> EmployeeRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyEmployeeRepository(uow.session)
    return _in_memory_emp_repo


def get_auth_org_repository(
    uow: UnitOfWork = Depends(get_auth_uow),
) -> OrganizationRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyOrganizationRepository(uow.session)
    return _in_memory_org_repo


async def get_current_principal(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    auth_uow: UnitOfWork = Depends(get_auth_uow),
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
) -> AsyncGenerator[AuthPrincipal, None]:
    """Verify JWT and resolve live user roles, permissions, and branch/dept scopes from DB."""
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Authentication credentials were not provided.")

    payload = TokenService.decode_token(credentials.credentials, expected_type="access")
    try:
        user_uuid = UUID(str(payload["sub"]))
    except ValueError as exc:
        raise UnauthorizedError("Invalid authentication subject.") from exc

    user = await auth_repo.get_user_by_id(user_uuid)
    if user is None or not user.is_active:
        raise UnauthorizedError("User account is inactive or no longer exists.")

    if user.password_changed_at is not None:
        token_iat = datetime.fromtimestamp(int(payload["iat"]), tz=UTC)
        if token_iat < user.password_changed_at.replace(microsecond=0):
            raise UnauthorizedError(
                "Session invalidated due to password change. Please log in again."
            )

    role_assignments = await rbac_repo.get_user_roles(user.id)
    effective_perms = await rbac_repo.resolve_user_effective_permissions(user.id)
    branch_accesses = await rbac_repo.get_user_branch_access(user.id)

    role_codes = frozenset(role.code for _, role in role_assignments)
    is_company_wide = user.is_company_admin or any(
        assignment.scope_type == RoleScopeType.COMPANY for assignment, _ in role_assignments
    )
    branch_ids = {str(acc.branch_id) for acc in branch_accesses}
    for assignment, _ in role_assignments:
        if assignment.scope_type == RoleScopeType.BRANCH and assignment.scope_id is not None:
            branch_ids.add(str(assignment.scope_id))

    dept_ids = {
        str(assignment.scope_id)
        for assignment, _ in role_assignments
        if assignment.scope_type == RoleScopeType.DEPARTMENT and assignment.scope_id is not None
    }
    default_branch = next((str(acc.branch_id) for acc in branch_accesses if acc.is_default), None)

    principal = AuthPrincipal(
        user_id=str(user.id),
        email=user.email,
        is_company_admin=user.is_company_admin,
        roles=role_codes,
        permissions=frozenset(effective_perms),
        branch_ids=frozenset(branch_ids),
        department_ids=frozenset(dept_ids),
        default_branch_id=default_branch,
        is_company_wide=is_company_wide,
    )
    if isinstance(auth_uow, SqlAlchemyUnitOfWork):
        await auth_uow.session.close()
    token = set_actor_id(user.id)
    try:
        yield principal
    finally:
        reset_actor_id(token)


async def require_authenticated(
    principal: AuthPrincipal = Depends(get_current_principal),
) -> AuthPrincipal:
    return principal


def require_permissions(*required_permissions: str):
    """Dependency factory enforcing backend RBAC permissions."""

    async def _check(
        principal: AuthPrincipal = Depends(get_current_principal),
    ) -> AuthPrincipal:
        ensure_permissions(principal, set(required_permissions))
        return principal

    return _check


async def require_branch_access(
    x_branch_id: str | None = Header(default=None, alias="X-Branch-Id"),
    principal: AuthPrincipal = Depends(get_current_principal),
    org_repo: OrganizationRepository = Depends(get_auth_org_repository),
) -> BranchContext:
    """Validate X-Branch-Id (or default branch) against live branches & user access."""
    allowed_uuids = frozenset(UUID(bid) for bid in principal.branch_ids)
    active_branch_uuid: UUID | None = None

    if x_branch_id is not None and x_branch_id.strip():
        try:
            active_branch_uuid = UUID(x_branch_id.strip())
        except ValueError as exc:
            raise ForbiddenError("Invalid X-Branch-Id header format.") from exc

        branch = await org_repo.get_branch_by_id(active_branch_uuid)
        if branch is None or not branch.is_active:
            raise ForbiddenError("Requested branch does not exist or is inactive.")

        if not principal.is_company_wide and active_branch_uuid not in allowed_uuids:
            raise ForbiddenError("Access to the requested branch is not permitted.")
    elif not principal.is_company_wide:
        if principal.default_branch_id is not None:
            active_branch_uuid = UUID(principal.default_branch_id)
        elif len(allowed_uuids) == 1:
            active_branch_uuid = next(iter(allowed_uuids))
        elif not allowed_uuids and not principal.department_ids:
            raise ForbiddenError("No branch or department access assigned to this user.")

    return BranchContext(
        active_branch_id=active_branch_uuid,
        allowed_branch_ids=allowed_uuids,
        is_company_wide=principal.is_company_wide,
    )


def get_auth_audit_service(uow: UnitOfWork = Depends(get_auth_uow)) -> AuditService:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return AuditService(SqlAlchemyAuditRepository(uow.session))
    return AuditService(_in_memory_audit_repo)


# --- Use case providers ---
def login_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> LoginUseCase:
    return LoginUseCase(auth_repo=auth_repo, uow=uow, audit_service=audit_service)


def refresh_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> RefreshTokenUseCase:
    return RefreshTokenUseCase(auth_repo=auth_repo, uow=uow, audit_service=audit_service)


def logout_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> LogoutUseCase:
    return LogoutUseCase(auth_repo=auth_repo, uow=uow, audit_service=audit_service)


def change_password_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> ChangePasswordUseCase:
    return ChangePasswordUseCase(auth_repo=auth_repo, uow=uow, audit_service=audit_service)


def create_user_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    emp_repo: EmployeeRepository = Depends(get_auth_emp_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> CreateUserUseCase:
    return CreateUserUseCase(
        auth_repo=auth_repo, emp_repo=emp_repo, uow=uow, audit_service=audit_service
    )


def update_user_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    emp_repo: EmployeeRepository = Depends(get_auth_emp_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> UpdateUserUseCase:
    return UpdateUserUseCase(
        auth_repo=auth_repo, emp_repo=emp_repo, uow=uow, audit_service=audit_service
    )


def update_user_status_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> UpdateUserStatusUseCase:
    return UpdateUserStatusUseCase(
        auth_repo=auth_repo, uow=uow, audit_service=audit_service
    )


def list_users_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> ListUsersUseCase:
    return ListUsersUseCase(auth_repo=auth_repo, uow=uow, rbac_repo=rbac_repo)


def get_user_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> GetUserUseCase:
    return GetUserUseCase(auth_repo=auth_repo, uow=uow)
