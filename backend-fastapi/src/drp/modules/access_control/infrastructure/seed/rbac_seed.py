import asyncio
import os
from datetime import UTC, datetime
from uuid import uuid4

import drp.shared.database.model_registry  # noqa: F401
from drp.core.security import PasswordService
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
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    SqlAlchemyAccessControlRepository,
)
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    SqlAlchemyAuthRepository,
)
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    SqlAlchemyOrganizationRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import SqlAlchemyUnitOfWork, UnitOfWork

DEFAULT_PERMISSIONS: tuple[tuple[str, str], ...] = (
    ("company:read", "Read DRP IT Services company profile"),
    ("company:update", "Update DRP IT Services company profile"),
    ("branches:read", "List and view branches"),
    ("branches:create", "Create new branches"),
    ("branches:update", "Update or deactivate branches"),
    ("branches:assign", "Assign user branch access"),
    ("departments:read", "List and view departments"),
    ("departments:manage", "Create, update, and deactivate departments"),
    ("designations:read", "List and view designations"),
    ("designations:manage", "Create, update, and deactivate designations"),
    ("employees:read", "List and view employees"),
    ("employees:create", "Create employee records"),
    ("employees:update", "Update employee records"),
    ("employees:manage", "Deactivate, reactivate, and terminate employees"),
    ("employees:sensitive_read", "View masked employee identity and bank details"),
    ("employees:sensitive_manage", "Create or update employee identity and bank details"),
    ("employees:documents_read", "List and download private employee documents"),
    ("employees:documents_manage", "Upload or archive private employee documents"),
    ("employees:history_read", "View employee employment history timeline"),
    ("employees:export", "Export employee directory reports"),
    ("employees:login_manage", "Provision or manage linked employee ERP login accounts"),
    ("users:read", "List and view ERP users"),
    ("users:manage", "Create users and manage status/roles"),
    ("roles:manage", "Create roles and update role permissions"),
    ("audit:read", "View audit logs"),
    ("emails:read", "View email templates, recipients, groups, and brand settings"),
    ("emails:manage", "Create, edit, publish, archive email templates and manage recipients"),
    ("emails:send", "Send test emails and compose ERP email campaigns"),
    ("emails:export", "Export email recipient lists"),
)

DEFAULT_ROLES: tuple[tuple[str, str, RoleScopeType, tuple[str, ...]], ...] = (
    (
        "company_admin",
        "Company Administrator",
        RoleScopeType.COMPANY,
        tuple(code for code, _ in DEFAULT_PERMISSIONS),
    ),
    (
        "hr_manager",
        "HR Manager",
        RoleScopeType.COMPANY,
        (
            "company:read",
            "branches:read",
            "departments:read",
            "departments:manage",
            "designations:read",
            "designations:manage",
            "employees:read",
            "employees:create",
            "employees:update",
            "employees:manage",
            "employees:sensitive_read",
            "employees:sensitive_manage",
            "employees:documents_read",
            "employees:documents_manage",
            "employees:history_read",
            "employees:export",
            "employees:login_manage",
            "users:read",
            "emails:read",
            "emails:send",
        ),
    ),
    (
        "branch_manager",
        "Branch Manager",
        RoleScopeType.BRANCH,
        (
            "company:read",
            "branches:read",
            "departments:read",
            "designations:read",
            "employees:read",
            "employees:create",
            "employees:update",
            "employees:documents_read",
            "employees:history_read",
        ),
    ),
    (
        "department_manager",
        "Department Manager",
        RoleScopeType.DEPARTMENT,
        (
            "company:read",
            "branches:read",
            "departments:read",
            "designations:read",
            "employees:read",
        ),
    ),
    (
        "employee",
        "Employee",
        RoleScopeType.BRANCH,
        ("company:read", "branches:read", "departments:read", "designations:read"),
    ),
)


async def seed_rbac_data(
    rbac_repo: AccessControlRepository,
    auth_repo: AuthRepository,
    uow: UnitOfWork,
    *,
    admin_email: str | None = None,
    admin_password: str | None = None,
    org_repo: OrganizationRepository | None = None,
) -> dict[str, int]:
    """Idempotently seed permissions, default roles, and optional env-driven Company Admin."""
    perms_created = 0
    roles_created = 0
    admin_created = 0

    async with uow:
        perm_by_code: dict[str, Permission] = {}
        for code, desc in DEFAULT_PERMISSIONS:
            existing = await rbac_repo.get_permission_by_code(code)
            if existing is None:
                existing = await rbac_repo.save_permission(
                    Permission.create(code=code, description=desc)
                )
                perms_created += 1
            perm_by_code[code] = existing

        for code, name, scope_type, perm_codes in DEFAULT_ROLES:
            role = await rbac_repo.get_role_by_code(code)
            if role is None:
                role = await rbac_repo.save_role(
                    Role.create(
                        code=code,
                        name=name,
                        scope_type=scope_type,
                        is_system=True,
                    )
                )
                roles_created += 1
            await rbac_repo.replace_role_permissions(
                role.id, [perm_by_code[c].id for c in perm_codes]
            )

        if admin_email and admin_password:
            existing_admin = await auth_repo.get_user_by_email(admin_email)
            if existing_admin is None:
                existing_admin = await auth_repo.save_user(
                    AuthUser.create(
                        email=admin_email,
                        password_hash=PasswordService.hash_password(admin_password),
                        is_company_admin=True,
                    )
                )
                admin_created = 1

            company_admin_role = await rbac_repo.get_role_by_code("company_admin")
            company = await org_repo.get_company() if org_repo is not None else None
            if company_admin_role is not None:
                existing_roles = await rbac_repo.get_user_roles(existing_admin.id)
                if not existing_roles:
                    await rbac_repo.replace_user_roles(
                        existing_admin.id,
                        [
                            UserRoleAssignment(
                                id=uuid4(),
                                user_id=existing_admin.id,
                                role_id=company_admin_role.id,
                                scope_type=RoleScopeType.COMPANY,
                                scope_id=company.id if company is not None else None,
                                created_at=datetime.now(UTC),
                            )
                        ],
                    )

            if org_repo is not None:
                existing_branches = await rbac_repo.get_user_branch_access(existing_admin.id)
                if not existing_branches:
                    branches = await org_repo.list_branches(
                        offset=0, limit=50, active_only=True
                    )
                    ho_branch = next(
                        (b for b in branches if b.is_head_office),
                        branches[0] if branches else None,
                    )
                    if ho_branch is not None:
                        await rbac_repo.replace_user_branch_access(
                            existing_admin.id,
                            [
                                UserBranchAccess(
                                    id=uuid4(),
                                    user_id=existing_admin.id,
                                    branch_id=ho_branch.id,
                                    is_default=True,
                                    can_manage=True,
                                    created_at=datetime.now(UTC),
                                )
                            ],
                        )

        await uow.commit()

    return {
        "permissions_created": perms_created,
        "roles_created": roles_created,
        "admin_created": admin_created,
    }


async def seed_rbac() -> dict[str, int]:
    session_factory = get_session_factory()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL must be configured to seed RBAC.")
    uow = SqlAlchemyUnitOfWork(session_factory())
    return await seed_rbac_data(
        SqlAlchemyAccessControlRepository(uow.session),
        SqlAlchemyAuthRepository(uow.session),
        uow,
        admin_email=os.getenv("ERP_ADMIN_EMAIL") or os.getenv("BOOTSTRAP_ADMIN_EMAIL"),
        admin_password=os.getenv("ERP_ADMIN_PASSWORD")
        or os.getenv("BOOTSTRAP_ADMIN_PASSWORD"),
        org_repo=SqlAlchemyOrganizationRepository(uow.session),
    )


if __name__ == "__main__":
    print("RBAC seed complete:", asyncio.run(seed_rbac()))
