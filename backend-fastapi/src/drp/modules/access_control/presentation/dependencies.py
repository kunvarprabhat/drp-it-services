from fastapi import Depends

from drp.modules.access_control.application.use_cases.rbac_use_cases import (
    AssignUserBranchesUseCase,
    AssignUserRolesUseCase,
    CreateRoleUseCase,
    DeactivateRoleUseCase,
    GetRolePermissionsUseCase,
    GetUserBranchesUseCase,
    GetUserRolesUseCase,
    ListPermissionsUseCase,
    ListRolesUseCase,
    UpdateRolePermissionsUseCase,
    UpdateRoleUseCase,
)
from drp.modules.access_control.domain.interfaces.rbac_repository import (
    AccessControlRepository,
)
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.auth.presentation.dependencies import (
    get_auth_audit_service,
    get_auth_org_repository,
    get_auth_rbac_repository,
    get_auth_repository,
    get_auth_uow,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import UnitOfWork


def list_roles_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> ListRolesUseCase:
    return ListRolesUseCase(rbac_repo=rbac_repo, uow=uow)


def list_permissions_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> ListPermissionsUseCase:
    return ListPermissionsUseCase(rbac_repo=rbac_repo, uow=uow)


def create_role_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> CreateRoleUseCase:
    return CreateRoleUseCase(rbac_repo=rbac_repo, uow=uow, audit_service=audit_service)


def update_role_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> UpdateRoleUseCase:
    return UpdateRoleUseCase(rbac_repo=rbac_repo, uow=uow, audit_service=audit_service)


def deactivate_role_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> DeactivateRoleUseCase:
    return DeactivateRoleUseCase(rbac_repo=rbac_repo, uow=uow, audit_service=audit_service)


def update_role_permissions_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> UpdateRolePermissionsUseCase:
    return UpdateRolePermissionsUseCase(
        rbac_repo=rbac_repo, uow=uow, audit_service=audit_service
    )


def assign_user_roles_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    org_repo: OrganizationRepository = Depends(get_auth_org_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> AssignUserRolesUseCase:
    return AssignUserRolesUseCase(
        auth_repo=auth_repo,
        rbac_repo=rbac_repo,
        org_repo=org_repo,
        uow=uow,
        audit_service=audit_service,
    )


def assign_user_branches_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    org_repo: OrganizationRepository = Depends(get_auth_org_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
    audit_service: AuditService = Depends(get_auth_audit_service),
) -> AssignUserBranchesUseCase:
    return AssignUserBranchesUseCase(
        auth_repo=auth_repo,
        rbac_repo=rbac_repo,
        org_repo=org_repo,
        uow=uow,
        audit_service=audit_service,
    )


def get_role_permissions_uc(
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> GetRolePermissionsUseCase:
    return GetRolePermissionsUseCase(rbac_repo=rbac_repo, uow=uow)


def get_user_roles_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> GetUserRolesUseCase:
    return GetUserRolesUseCase(auth_repo=auth_repo, rbac_repo=rbac_repo, uow=uow)


def get_user_branches_uc(
    auth_repo: AuthRepository = Depends(get_auth_repository),
    rbac_repo: AccessControlRepository = Depends(get_auth_rbac_repository),
    uow: UnitOfWork = Depends(get_auth_uow),
) -> GetUserBranchesUseCase:
    return GetUserBranchesUseCase(auth_repo=auth_repo, rbac_repo=rbac_repo, uow=uow)
