"""Test-only database seed script for isolated E2E verification.

Strictly guarded by assert_safe_test_database_url().
Never runs against production Supabase or without TEST_DATABASE_URL.
Reads credentials only from environment variables and never prints secrets.
"""

from __future__ import annotations

import asyncio
import os
from dataclasses import replace
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from drp.core.config import settings
from drp.core.security import PasswordService
from drp.modules.access_control.domain.entities.rbac import (
    RoleScopeType,
    UserBranchAccess,
    UserRoleAssignment,
)
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    SqlAlchemyAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import seed_rbac_data
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    SqlAlchemyAuthRepository,
)
from drp.modules.organization.application.dto.organization_dto import (
    CreateBranchCommand,
    CreateDepartmentCommand,
    CreateDesignationCommand,
)
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.application.use_cases.department_use_cases import (
    CreateDepartmentUseCase,
)
from drp.modules.organization.application.use_cases.designation_use_cases import (
    CreateDesignationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    SqlAlchemyOrganizationRepository,
)
from drp.shared.database.session import _build_connect_args
from drp.shared.database.test_guard import assert_safe_test_database_url
from drp.shared.database.uow import SqlAlchemyUnitOfWork


async def _seed_test_env() -> None:
    test_db_url = assert_safe_test_database_url(
        os.getenv("TEST_DATABASE_URL", ""),
        production_url=settings.database_url,
    )
    admin_email = os.getenv("E2E_ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("E2E_ADMIN_PASSWORD", "")
    staff_email = os.getenv("E2E_STAFF_EMAIL", "").strip().lower()
    staff_password = os.getenv("E2E_STAFF_PASSWORD", "")

    if not admin_email or not admin_password:
        raise RuntimeError("E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD must be set.")
    if not staff_email or not staff_password:
        raise RuntimeError("E2E_STAFF_EMAIL and E2E_STAFF_PASSWORD must be set.")

    engine = create_async_engine(
        test_db_url,
        poolclass=NullPool,
        connect_args=_build_connect_args(test_db_url),
    )
    session_factory = async_sessionmaker(
        bind=engine, class_=AsyncSession, expire_on_commit=False
    )

    try:
        # 1. Organization: company + HO + test branch + dept + designation
        async with SqlAlchemyUnitOfWork(session_factory()) as uow:
            org_repo = SqlAlchemyOrganizationRepository(uow.session)
            company, ho, _ = await BootstrapOrganizationUseCase(
                repository=org_repo, uow=uow
            ).execute()

            test_branch = await org_repo.get_branch_by_code("TEST-BLR")
            if test_branch is None:
                test_branch = await CreateBranchUseCase(
                    repository=org_repo, uow=uow
                ).execute(
                    CreateBranchCommand(
                        code="TEST-BLR",
                        name="Test Bengaluru Branch",
                        city="Bengaluru",
                    )
                )

            if await org_repo.get_department_by_code(company.id, "ENG") is None:
                await CreateDepartmentUseCase(repository=org_repo, uow=uow).execute(
                    CreateDepartmentCommand(
                        code="ENG", name="Engineering", branch_id=ho.id
                    )
                )

            if await org_repo.get_designation_by_code(company.id, "SWE") is None:
                await CreateDesignationUseCase(repository=org_repo, uow=uow).execute(
                    CreateDesignationCommand(
                        code="SWE", title="Software Engineer", level=2
                    )
                )

        # 2. RBAC permissions, system roles, and dedicated E2E Company Admin
        async with SqlAlchemyUnitOfWork(session_factory()) as uow:
            rbac_repo = SqlAlchemyAccessControlRepository(uow.session)
            auth_repo = SqlAlchemyAuthRepository(uow.session)
            await seed_rbac_data(
                rbac_repo,
                auth_repo,
                uow,
                admin_email=admin_email,
                admin_password=admin_password,
            )

        # 3. Dedicated restricted Staff user (scoped ONLY to HO with employee role)
        async with SqlAlchemyUnitOfWork(session_factory()) as uow:
            rbac_repo = SqlAlchemyAccessControlRepository(uow.session)
            auth_repo = SqlAlchemyAuthRepository(uow.session)
            org_repo = SqlAlchemyOrganizationRepository(uow.session)

            ho = await org_repo.get_branch_by_code("HO")
            assert ho is not None
            staff = await auth_repo.get_user_by_email(staff_email)
            if staff is None:
                staff = await auth_repo.save_user(
                    AuthUser.create(
                        email=staff_email,
                        password_hash=PasswordService.hash_password(staff_password),
                        is_company_admin=False,
                    )
                )
            else:
                staff = await auth_repo.update_user(
                    replace(staff, is_active=True, is_company_admin=False)
                )

            emp_role = await rbac_repo.get_role_by_code("employee")
            if emp_role is not None:
                await rbac_repo.replace_user_roles(
                    staff.id,
                    [
                        UserRoleAssignment(
                            id=uuid4(),
                            user_id=staff.id,
                            role_id=emp_role.id,
                            scope_type=RoleScopeType.BRANCH,
                            scope_id=ho.id,
                            created_at=staff.created_at,
                        )
                    ],
                )
            await rbac_repo.replace_user_branch_access(
                staff.id,
                [
                    UserBranchAccess(
                        id=uuid4(),
                        user_id=staff.id,
                        branch_id=ho.id,
                        is_default=True,
                        can_manage=False,
                        created_at=staff.created_at,
                    )
                ],
            )
            await uow.commit()

        print("Test environment seeded successfully (credentials not printed).")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(_seed_test_env())
