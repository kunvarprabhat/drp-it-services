import asyncio

from drp.core.constants import COMPANY_EMAIL, COMPANY_NAME, COMPANY_PHONE
from drp.modules.organization.application.dto.organization_dto import (
    BootstrapOrganizationCommand,
    CreateDepartmentCommand,
    CreateDesignationCommand,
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
from drp.modules.organization.domain.interfaces.organization_repository import (
    OrganizationRepository,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    SqlAlchemyOrganizationRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import SqlAlchemyUnitOfWork, UnitOfWork

DEFAULT_DEPARTMENTS: tuple[tuple[str, str, str | None, bool], ...] = (
    # (code, name, parent_code, is_branch_specific)
    ("EXEC", "Executive & Management", None, False),
    ("ENG", "Software Engineering", None, False),
    ("WEB", "Web & Mobile App Development", "ENG", True),
    ("CLOUD", "Cloud & DevOps", "ENG", True),
    ("QA", "Quality Assurance & Testing", "ENG", True),
    ("UIUX", "UI/UX & Product Design", None, False),
    ("SALES", "Sales & Business Development", None, False),
    ("HR", "Human Resources & Operations", None, False),
    ("FIN", "Finance & Accounts", None, False),
)

DEFAULT_DESIGNATIONS: tuple[tuple[str, str, int], ...] = (
    ("CEO", "Founder & CEO", 10),
    ("CTO", "Chief Technology Officer", 9),
    ("PM", "Project Manager", 7),
    ("ARCH", "Solutions Architect", 7),
    ("TL", "Tech Lead", 6),
    ("SSE", "Senior Software Engineer", 5),
    ("DEVOPS", "DevOps & Cloud Engineer", 5),
    ("SWE", "Software Engineer", 4),
    ("QA", "QA Engineer", 4),
    ("UIUX", "UI/UX Designer", 4),
    ("BDE", "Business Development Executive", 4),
    ("HR", "HR Executive", 4),
    ("JSE", "Junior Software Engineer", 2),
    ("INTERN", "Software Intern", 1),
)


async def seed_organization_data(
    repository: OrganizationRepository,
    uow: UnitOfWork,
) -> dict[str, int]:
    """Idempotently seed DRP IT Services company, Head Office, departments & designations."""
    company, head_office, created_org = await BootstrapOrganizationUseCase(
        repository=repository, uow=uow
    ).execute(
        BootstrapOrganizationCommand(
            company_code="DRP",
            company_name=COMPANY_NAME,
            legal_name=COMPANY_NAME,
            email=COMPANY_EMAIL,
            phone=COMPANY_PHONE,
            website="https://drpits.com",
            head_office_code="HO",
            head_office_name="DRP IT Services - Head Office",
            timezone="Asia/Kolkata",
        )
    )

    dept_uc = CreateDepartmentUseCase(repository=repository, uow=uow)
    desig_uc = CreateDesignationUseCase(repository=repository, uow=uow)

    dept_ids_by_code: dict[str, object] = {}
    departments_created = 0
    for code, name, parent_code, branch_scoped in DEFAULT_DEPARTMENTS:
        existing = await repository.get_department_by_code(company.id, code)
        if existing is not None:
            dept_ids_by_code[code] = existing.id
            continue
        parent_id = dept_ids_by_code.get(parent_code) if parent_code else None
        created_dept = await dept_uc.execute(
            CreateDepartmentCommand(
                code=code,
                name=name,
                branch_id=head_office.id if branch_scoped else None,
                parent_department_id=parent_id,  # type: ignore[arg-type]
            )
        )
        dept_ids_by_code[code] = created_dept.id
        departments_created += 1

    designations_created = 0
    for code, title, level in DEFAULT_DESIGNATIONS:
        existing_desig = await repository.get_designation_by_code(company.id, code)
        if existing_desig is not None:
            continue
        await desig_uc.execute(
            CreateDesignationCommand(code=code, title=title, level=level)
        )
        designations_created += 1

    return {
        "company_bootstrapped": int(created_org),
        "departments_created": departments_created,
        "designations_created": designations_created,
    }


async def seed_organization() -> dict[str, int]:
    """Run organization seed against configured PostgreSQL database."""
    session_factory = get_session_factory()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL must be configured to seed organization.")

    uow = SqlAlchemyUnitOfWork(session_factory())
    repo = SqlAlchemyOrganizationRepository(uow.session)
    return await seed_organization_data(repo, uow)


if __name__ == "__main__":
    summary = asyncio.run(seed_organization())
    print("Organization seed complete:", summary)
