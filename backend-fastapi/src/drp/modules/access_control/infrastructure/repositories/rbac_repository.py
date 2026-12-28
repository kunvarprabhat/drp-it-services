from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.access_control.domain.entities.rbac import (
    Permission,
    Role,
    RoleScopeType,
    UserBranchAccess,
    UserRoleAssignment,
)
from drp.modules.access_control.infrastructure.models.rbac_model import (
    PermissionModel,
    RoleModel,
    RolePermissionModel,
    UserBranchAccessModel,
    UserRoleModel,
)


def _to_role(m: RoleModel) -> Role:
    return Role(
        id=m.id,
        code=m.code,
        name=m.name,
        description=m.description,
        scope_type=RoleScopeType(m.scope_type),
        is_system=m.is_system,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_permission(m: PermissionModel) -> Permission:
    return Permission(
        id=m.id,
        code=m.code,
        resource=m.resource,
        action=m.action,
        description=m.description,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


class InMemoryAccessControlRepository:
    def __init__(self) -> None:
        self._roles: dict[UUID, Role] = {}
        self._permissions: dict[UUID, Permission] = {}
        self._role_permissions: dict[UUID, list[UUID]] = {}
        self._user_roles: dict[UUID, list[UserRoleAssignment]] = {}
        self._user_branches: dict[UUID, list[UserBranchAccess]] = {}

    async def list_roles(self) -> list[Role]:
        return sorted(self._roles.values(), key=lambda r: r.code)

    async def get_role_by_id(self, role_id: UUID) -> Role | None:
        return self._roles.get(role_id)

    async def get_role_by_code(self, code: str) -> Role | None:
        cleaned = code.strip().lower()
        return next((r for r in self._roles.values() if r.code == cleaned), None)

    async def save_role(self, role: Role) -> Role:
        self._roles[role.id] = role
        return role

    async def update_role(self, role: Role) -> Role:
        self._roles[role.id] = role
        return role

    async def count_role_assignments(self, role_id: UUID) -> int:
        return sum(
            1
            for assignments in self._user_roles.values()
            for a in assignments
            if a.role_id == role_id
        )

    async def list_permissions(self) -> list[Permission]:
        return sorted(self._permissions.values(), key=lambda p: p.code)

    async def get_permission_by_code(self, code: str) -> Permission | None:
        cleaned = code.strip().lower()
        return next((p for p in self._permissions.values() if p.code == cleaned), None)

    async def get_permissions_by_codes(self, codes: list[str]) -> list[Permission]:
        wanted = {c.strip().lower() for c in codes}
        return [p for p in self._permissions.values() if p.code in wanted]

    async def save_permission(self, permission: Permission) -> Permission:
        self._permissions[permission.id] = permission
        return permission

    async def get_role_permissions(self, role_id: UUID) -> list[Permission]:
        perm_ids = self._role_permissions.get(role_id, [])
        return [self._permissions[pid] for pid in perm_ids if pid in self._permissions]

    async def replace_role_permissions(self, role_id: UUID, permission_ids: list[UUID]) -> None:
        self._role_permissions[role_id] = list(dict.fromkeys(permission_ids))

    async def get_user_roles(self, user_id: UUID) -> list[tuple[UserRoleAssignment, Role]]:
        assignments = self._user_roles.get(user_id, [])
        result: list[tuple[UserRoleAssignment, Role]] = []
        for assignment in assignments:
            role = self._roles.get(assignment.role_id)
            if role is not None and role.is_active:
                result.append((assignment, role))
        return result

    async def replace_user_roles(
        self, user_id: UUID, assignments: list[UserRoleAssignment]
    ) -> None:
        self._user_roles[user_id] = list(assignments)

    async def get_user_branch_access(self, user_id: UUID) -> list[UserBranchAccess]:
        return list(self._user_branches.get(user_id, []))

    async def replace_user_branch_access(
        self, user_id: UUID, accesses: list[UserBranchAccess]
    ) -> None:
        self._user_branches[user_id] = list(accesses)

    async def resolve_user_effective_permissions(self, user_id: UUID) -> set[str]:
        effective: set[str] = set()
        for _, role in await self.get_user_roles(user_id):
            for perm in await self.get_role_permissions(role.id):
                effective.add(perm.code)
        return effective


class SqlAlchemyAccessControlRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_roles(self) -> list[Role]:
        rows = (await self._session.scalars(select(RoleModel).order_by(RoleModel.code))).all()
        return [_to_role(r) for r in rows]

    async def get_role_by_id(self, role_id: UUID) -> Role | None:
        row = await self._session.get(RoleModel, role_id)
        return _to_role(row) if row is not None else None

    async def get_role_by_code(self, code: str) -> Role | None:
        row = await self._session.scalar(
            select(RoleModel).where(RoleModel.code == code.strip().lower())
        )
        return _to_role(row) if row is not None else None

    async def save_role(self, role: Role) -> Role:
        row = RoleModel(
            id=role.id,
            code=role.code,
            name=role.name,
            description=role.description,
            scope_type=role.scope_type.value,
            is_system=role.is_system,
            is_active=role.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_role(row)

    async def update_role(self, role: Role) -> Role:
        row = await self._session.get(RoleModel, role.id)
        assert row is not None
        row.name = role.name
        row.description = role.description
        row.is_active = role.is_active
        await self._session.flush()
        return _to_role(row)

    async def count_role_assignments(self, role_id: UUID) -> int:
        stmt = (
            select(func.count())
            .select_from(UserRoleModel)
            .where(UserRoleModel.role_id == role_id)
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def list_permissions(self) -> list[Permission]:
        rows = (
            await self._session.scalars(
                select(PermissionModel).order_by(PermissionModel.code)
            )
        ).all()
        return [_to_permission(p) for p in rows]

    async def get_permission_by_code(self, code: str) -> Permission | None:
        row = await self._session.scalar(
            select(PermissionModel).where(PermissionModel.code == code.strip().lower())
        )
        return _to_permission(row) if row is not None else None

    async def get_permissions_by_codes(self, codes: list[str]) -> list[Permission]:
        cleaned = [c.strip().lower() for c in codes]
        if not cleaned:
            return []
        rows = (
            await self._session.scalars(
                select(PermissionModel).where(PermissionModel.code.in_(cleaned))
            )
        ).all()
        return [_to_permission(p) for p in rows]

    async def save_permission(self, permission: Permission) -> Permission:
        row = PermissionModel(
            id=permission.id,
            code=permission.code,
            resource=permission.resource,
            action=permission.action,
            description=permission.description,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_permission(row)

    async def get_role_permissions(self, role_id: UUID) -> list[Permission]:
        stmt = (
            select(PermissionModel)
            .join(RolePermissionModel, RolePermissionModel.permission_id == PermissionModel.id)
            .where(RolePermissionModel.role_id == role_id)
            .order_by(PermissionModel.code)
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_permission(p) for p in rows]

    async def replace_role_permissions(self, role_id: UUID, permission_ids: list[UUID]) -> None:
        await self._session.execute(
            delete(RolePermissionModel).where(RolePermissionModel.role_id == role_id)
        )
        for pid in dict.fromkeys(permission_ids):
            self._session.add(RolePermissionModel(role_id=role_id, permission_id=pid))
        await self._session.flush()

    async def get_user_roles(self, user_id: UUID) -> list[tuple[UserRoleAssignment, Role]]:
        stmt = (
            select(UserRoleModel, RoleModel)
            .join(RoleModel, RoleModel.id == UserRoleModel.role_id)
            .where(UserRoleModel.user_id == user_id, RoleModel.is_active.is_(True))
        )
        rows = (await self._session.execute(stmt)).all()
        return [
            (
                UserRoleAssignment(
                    id=ur.id,
                    user_id=ur.user_id,
                    role_id=ur.role_id,
                    scope_type=RoleScopeType(ur.scope_type),
                    scope_id=ur.scope_id,
                    created_at=ur.created_at,
                ),
                _to_role(rm),
            )
            for ur, rm in rows
        ]

    async def replace_user_roles(
        self, user_id: UUID, assignments: list[UserRoleAssignment]
    ) -> None:
        await self._session.execute(
            delete(UserRoleModel).where(UserRoleModel.user_id == user_id)
        )
        for a in assignments:
            self._session.add(
                UserRoleModel(
                    id=a.id,
                    user_id=a.user_id,
                    role_id=a.role_id,
                    scope_type=a.scope_type.value,
                    scope_id=a.scope_id,
                )
            )
        await self._session.flush()

    async def get_user_branch_access(self, user_id: UUID) -> list[UserBranchAccess]:
        rows = (
            await self._session.scalars(
                select(UserBranchAccessModel).where(UserBranchAccessModel.user_id == user_id)
            )
        ).all()
        return [
            UserBranchAccess(
                id=r.id,
                user_id=r.user_id,
                branch_id=r.branch_id,
                is_default=r.is_default,
                can_manage=r.can_manage,
                created_at=r.created_at,
            )
            for r in rows
        ]

    async def replace_user_branch_access(
        self, user_id: UUID, accesses: list[UserBranchAccess]
    ) -> None:
        await self._session.execute(
            delete(UserBranchAccessModel).where(UserBranchAccessModel.user_id == user_id)
        )
        for acc in accesses:
            self._session.add(
                UserBranchAccessModel(
                    id=acc.id,
                    user_id=acc.user_id,
                    branch_id=acc.branch_id,
                    is_default=acc.is_default,
                    can_manage=acc.can_manage,
                )
            )
        await self._session.flush()

    async def resolve_user_effective_permissions(self, user_id: UUID) -> set[str]:
        stmt = (
            select(PermissionModel.code)
            .join(RolePermissionModel, RolePermissionModel.permission_id == PermissionModel.id)
            .join(RoleModel, RoleModel.id == RolePermissionModel.role_id)
            .join(UserRoleModel, UserRoleModel.role_id == RoleModel.id)
            .where(UserRoleModel.user_id == user_id, RoleModel.is_active.is_(True))
        )
        return set((await self._session.scalars(stmt)).all())
