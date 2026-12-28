from dataclasses import dataclass, replace
from datetime import UTC, datetime
from uuid import UUID, uuid4

from drp.core.exceptions import ConflictError, DomainError, ForbiddenError, NotFoundError
from drp.core.logging import get_logger
from drp.modules.access_control.domain.entities.rbac import (
    Permission,
    Role,
    RoleScopeType,
    UserBranchAccess,
    UserRoleAssignment,
)
from drp.modules.access_control.domain.interfaces.rbac_repository import (
    AccessControlRepository,
)
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork
from drp.shared.permissions.rbac import AuthPrincipal

logger = get_logger("drp.rbac.security")


@dataclass(frozen=True, slots=True)
class RoleAssignmentInput:
    role_id: UUID
    scope_type: RoleScopeType
    scope_id: UUID | None = None


@dataclass(frozen=True, slots=True)
class BranchAccessInput:
    branch_id: UUID
    is_default: bool = False
    can_manage: bool = False


class ListRolesUseCase:
    def __init__(self, rbac_repo: AccessControlRepository, uow: UnitOfWork | None = None) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self) -> list[Role]:
        async with self._uow:
            return await self._rbac_repo.list_roles()


class ListPermissionsUseCase:
    def __init__(self, rbac_repo: AccessControlRepository, uow: UnitOfWork | None = None) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self) -> list[Permission]:
        async with self._uow:
            return await self._rbac_repo.list_permissions()


class GetRolePermissionsUseCase:
    def __init__(self, rbac_repo: AccessControlRepository, uow: UnitOfWork | None = None) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, role_id: UUID) -> list[Permission]:
        async with self._uow:
            role = await self._rbac_repo.get_role_by_id(role_id)
            if role is None:
                raise NotFoundError("Role not found.")
            return await self._rbac_repo.get_role_permissions(role_id)


class GetUserRolesUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, user_id: UUID) -> list[tuple[UserRoleAssignment, Role]]:
        async with self._uow:
            user = await self._auth_repo.get_user_by_id(user_id)
            if user is None:
                raise NotFoundError("User not found.")
            return await self._rbac_repo.get_user_roles(user_id)


class GetUserBranchesUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, user_id: UUID) -> list[UserBranchAccess]:
        async with self._uow:
            user = await self._auth_repo.get_user_by_id(user_id)
            if user is None:
                raise NotFoundError("User not found.")
            return await self._rbac_repo.get_user_branch_access(user_id)


class CreateRoleUseCase:
    def __init__(
        self,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        code: str,
        name: str,
        scope_type: RoleScopeType,
        description: str | None,
        actor: AuthPrincipal,
    ) -> Role:
        if scope_type == RoleScopeType.COMPANY and not actor.is_company_admin:
            raise ForbiddenError("Only a Company Admin can create company-wide roles.")

        async with self._uow:
            role = Role.create(
                code=code,
                name=name,
                scope_type=scope_type,
                description=description,
            )
            if await self._rbac_repo.get_role_by_code(role.code) is not None:
                raise ConflictError(f"Role with code '{role.code}' already exists.")
            saved = await self._rbac_repo.save_role(role)
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.role_created",
                    resource_type="role",
                    resource_id=saved.id,
                    after_data={"code": saved.code, "scope_type": saved.scope_type.value},
                )
            await self._uow.commit()
            logger.info("Role created code=%s by user_id=%s", saved.code, actor.user_id)
            return saved


class UpdateRoleUseCase:
    """Update editable fields (name, description) on non-system roles."""

    def __init__(
        self,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        role_id: UUID,
        name: str | None = None,
        description: str | None = None,
        clear_description: bool = False,
        actor: AuthPrincipal,
    ) -> Role:
        async with self._uow:
            role = await self._rbac_repo.get_role_by_id(role_id)
            if role is None:
                raise NotFoundError("Role not found.")
            if role.is_system:
                raise ForbiddenError("System roles cannot be modified.")

            new_name = role.name
            if name is not None:
                cleaned = name.strip()
                if len(cleaned) < 2:
                    raise DomainError("Role name must be at least 2 characters.")
                new_name = cleaned

            new_description = role.description
            if clear_description:
                new_description = None
            elif description is not None:
                new_description = description.strip() or None

            updated = await self._rbac_repo.update_role(
                replace(
                    role,
                    name=new_name,
                    description=new_description,
                    updated_at=datetime.now(UTC),
                )
            )
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.role_updated",
                    resource_type="role",
                    resource_id=updated.id,
                    before_data={"name": role.name, "description": role.description},
                    after_data={"name": updated.name, "description": updated.description},
                )
            await self._uow.commit()
            logger.info("Role updated role_id=%s by user_id=%s", updated.id, actor.user_id)
            return updated


class DeactivateRoleUseCase:
    """Safely deactivate a non-system role with no assigned users."""

    def __init__(
        self,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(self, *, role_id: UUID, actor: AuthPrincipal) -> Role:
        async with self._uow:
            role = await self._rbac_repo.get_role_by_id(role_id)
            if role is None:
                raise NotFoundError("Role not found.")
            if role.is_system:
                raise ForbiddenError("System roles cannot be deactivated.")
            if not role.is_active:
                return role
            assigned_count = await self._rbac_repo.count_role_assignments(role.id)
            if assigned_count > 0:
                raise ConflictError(
                    f"Cannot deactivate role '{role.code}': it is assigned to "
                    f"{assigned_count} user(s)."
                )
            updated = await self._rbac_repo.update_role(
                replace(role, is_active=False, updated_at=datetime.now(UTC))
            )
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.role_deactivated",
                    resource_type="role",
                    resource_id=updated.id,
                    before_data={"is_active": True},
                    after_data={"is_active": False},
                )
            await self._uow.commit()
            logger.info("Role deactivated role_id=%s by user_id=%s", updated.id, actor.user_id)
            return updated


class UpdateRolePermissionsUseCase:
    def __init__(
        self,
        rbac_repo: AccessControlRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._rbac_repo = rbac_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self, *, role_id: UUID, permission_codes: list[str], actor: AuthPrincipal
    ) -> list[Permission]:
        async with self._uow:
            role = await self._rbac_repo.get_role_by_id(role_id)
            if role is None:
                raise NotFoundError("Role not found.")
            if role.is_system and not actor.is_company_admin:
                raise ForbiddenError("Only a Company Admin can modify system roles.")

            perms = await self._rbac_repo.get_permissions_by_codes(permission_codes)
            found_codes = {p.code for p in perms}
            requested_codes = {c.strip().lower() for c in permission_codes}
            missing = requested_codes - found_codes
            if missing:
                raise NotFoundError(f"Unknown permission codes: {sorted(missing)}")

            if not actor.is_company_admin and not requested_codes.issubset(actor.permissions):
                raise ForbiddenError(
                    "Privilege escalation denied: cannot grant permissions you do not hold."
                )

            await self._rbac_repo.replace_role_permissions(role.id, [p.id for p in perms])
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.role_permissions_updated",
                    resource_type="role",
                    resource_id=role.id,
                    after_data={"permissions": sorted(found_codes)},
                )
            await self._uow.commit()
            logger.info(
                "Role permissions updated role_id=%s by user_id=%s", role.id, actor.user_id
            )
            return perms


class AssignUserRolesUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        rbac_repo: AccessControlRepository,
        org_repo: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._rbac_repo = rbac_repo
        self._org_repo = org_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        target_user_id: UUID,
        assignments: list[RoleAssignmentInput],
        actor: AuthPrincipal,
    ) -> list[tuple[UserRoleAssignment, Role]]:
        if str(target_user_id) == actor.user_id and not actor.is_company_admin:
            raise ForbiddenError("You cannot modify your own role assignments.")

        async with self._uow:
            target_user = await self._auth_repo.get_user_by_id(target_user_id)
            if target_user is None:
                raise NotFoundError("Target user not found.")

            now = datetime.now(UTC)
            resolved: list[UserRoleAssignment] = []
            for item in assignments:
                role = await self._rbac_repo.get_role_by_id(item.role_id)
                if role is None or not role.is_active:
                    raise NotFoundError("Referenced active role not found.")
                if item.scope_type != role.scope_type:
                    raise DomainError(
                        f"Role '{role.code}' requires scope_type='{role.scope_type.value}'."
                    )

                if item.scope_type == RoleScopeType.COMPANY:
                    if not actor.is_company_admin:
                        raise ForbiddenError(
                            "Only a Company Admin can assign company-wide roles."
                        )
                    if item.scope_id is not None:
                        raise DomainError("Company-scoped role assignment must have scope_id=None.")
                elif item.scope_type == RoleScopeType.BRANCH:
                    if item.scope_id is None:
                        raise DomainError("Branch-scoped role assignment requires scope_id.")
                    branch = await self._org_repo.get_branch_by_id(item.scope_id)
                    if branch is None or not branch.is_active:
                        raise NotFoundError("Referenced active branch not found.")
                elif item.scope_type == RoleScopeType.DEPARTMENT:
                    if item.scope_id is None:
                        raise DomainError("Department-scoped role assignment requires scope_id.")
                    dept = await self._org_repo.get_department_by_id(item.scope_id)
                    if dept is None or not dept.is_active:
                        raise NotFoundError("Referenced active department not found.")

                if not actor.is_company_admin:
                    role_perms = {
                        p.code for p in await self._rbac_repo.get_role_permissions(role.id)
                    }
                    if not role_perms.issubset(actor.permissions):
                        raise ForbiddenError(
                            "Privilege escalation denied: cannot assign a role with "
                            "permissions you do not hold."
                        )

                resolved.append(
                    UserRoleAssignment(
                        id=uuid4(),
                        user_id=target_user.id,
                        role_id=role.id,
                        scope_type=item.scope_type,
                        scope_id=item.scope_id,
                        created_at=now,
                    )
                )

            await self._rbac_repo.replace_user_roles(target_user.id, resolved)
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.user_roles_updated",
                    resource_type="user",
                    resource_id=target_user.id,
                    after_data={
                        "roles": [
                            {
                                "role_id": str(a.role_id),
                                "scope_type": a.scope_type.value,
                                "scope_id": str(a.scope_id) if a.scope_id else None,
                            }
                            for a in resolved
                        ]
                    },
                )
            await self._uow.commit()
            logger.info(
                "User roles updated target_user_id=%s by user_id=%s",
                target_user.id,
                actor.user_id,
            )
            return await self._rbac_repo.get_user_roles(target_user.id)


class AssignUserBranchesUseCase:
    def __init__(
        self,
        auth_repo: AuthRepository,
        rbac_repo: AccessControlRepository,
        org_repo: OrganizationRepository,
        uow: UnitOfWork | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self._auth_repo = auth_repo
        self._rbac_repo = rbac_repo
        self._org_repo = org_repo
        self._uow = uow or InMemoryUnitOfWork()
        self._audit = audit_service

    async def execute(
        self,
        *,
        target_user_id: UUID,
        branches: list[BranchAccessInput],
        actor: AuthPrincipal,
    ) -> list[UserBranchAccess]:
        if str(target_user_id) == actor.user_id and not actor.is_company_admin:
            raise ForbiddenError("You cannot modify your own branch assignments.")

        if sum(1 for b in branches if b.is_default) > 1:
            raise DomainError("At most one branch can be marked as default.")

        async with self._uow:
            target_user = await self._auth_repo.get_user_by_id(target_user_id)
            if target_user is None:
                raise NotFoundError("Target user not found.")

            now = datetime.now(UTC)
            accesses: list[UserBranchAccess] = []
            seen_branches: set[UUID] = set()
            for item in branches:
                if item.branch_id in seen_branches:
                    raise DomainError("Duplicate branch_id in assignment.")
                seen_branches.add(item.branch_id)
                branch = await self._org_repo.get_branch_by_id(item.branch_id)
                if branch is None or not branch.is_active:
                    raise NotFoundError("Referenced active branch not found.")
                accesses.append(
                    UserBranchAccess(
                        id=uuid4(),
                        user_id=target_user.id,
                        branch_id=branch.id,
                        is_default=item.is_default,
                        can_manage=item.can_manage,
                        created_at=now,
                    )
                )

            await self._rbac_repo.replace_user_branch_access(target_user.id, accesses)
            if self._audit is not None:
                await self._audit.record(
                    action="rbac.user_branches_updated",
                    resource_type="user",
                    resource_id=target_user.id,
                    after_data={
                        "branches": [
                            {"branch_id": str(a.branch_id), "is_default": a.is_default}
                            for a in accesses
                        ]
                    },
                )
            await self._uow.commit()
            logger.info(
                "User branch access updated target_user_id=%s by user_id=%s",
                target_user.id,
                actor.user_id,
            )
            return await self._rbac_repo.get_user_branch_access(target_user.id)
