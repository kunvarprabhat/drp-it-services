from datetime import date

import pytest

from drp.core.exceptions import ConflictError
from drp.modules.employees.application.dto.employee_dto import CreateEmployeeCommand
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
)
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.geography.application.services.geography_service import GeographyService
from drp.modules.geography.infrastructure.repositories.geography_repository import (
    InMemoryGeographyRepository,
)
from drp.modules.geography.infrastructure.seed.geography_seed import seed_geography_data
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork


@pytest.mark.anyio
async def test_geography_seed_is_idempotent_and_crud_enforces_uniqueness() -> None:
    repo = InMemoryGeographyRepository()
    uow = InMemoryUnitOfWork()
    first = await seed_geography_data(repo, uow)
    assert first["countries_created"] > 0
    assert first["states_created"] > 0
    assert first["cities_created"] > 0

    second = await seed_geography_data(repo, uow)
    assert second == {"countries_created": 0, "states_created": 0, "cities_created": 0}

    service = GeographyService(repo=repo, uow=uow)
    india = await repo.get_country_by_code("IN")
    assert india is not None
    states = await service.list_states(country_id=india.id, active_only=True)
    assert len(states) > 0

    up = await repo.get_state_by_code(india.id, "UP")
    assert up is not None
    cities = await service.list_cities(state_id=up.id, active_only=True)
    assert any(c.name == "Noida" for c in cities)

    with pytest.raises(ConflictError):
        await service.create_country(code="IN", name="India Duplicate")

    with pytest.raises(ConflictError):
        await service.create_state(country_id=india.id, code="UP", name="UP Duplicate")

    with pytest.raises(ConflictError):
        await service.create_city(state_id=up.id, name="Noida")


@pytest.mark.anyio
async def test_auto_employee_code_generation_sequential() -> None:
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    _, ho, _ = await BootstrapOrganizationUseCase(repository=org_repo).execute()
    uc = CreateEmployeeUseCase(emp_repo=emp_repo, org_repo=org_repo, uow=InMemoryUnitOfWork())

    e1 = await uc.execute(
        CreateEmployeeCommand(
            first_name="Aarav",
            last_name="Sharma",
            phone="+919876543210",
            joining_date=date(2026, 1, 15),
            primary_branch_id=ho.id,
        )
    )
    e2 = await uc.execute(
        CreateEmployeeCommand(
            employee_code="   ",
            first_name="Priya",
            last_name="Verma",
            phone="+919876543211",
            joining_date=date(2026, 1, 16),
            primary_branch_id=ho.id,
        )
    )
    e3 = await uc.execute(
        CreateEmployeeCommand(
            employee_code="CUSTOM-99",
            first_name="Rohan",
            last_name="Singh",
            phone="+919876543212",
            joining_date=date(2026, 1, 17),
            primary_branch_id=ho.id,
        )
    )

    assert e1.employee_code == "DRP-EMP-0001"
    assert e2.employee_code == "DRP-EMP-0002"
    assert e3.employee_code == "CUSTOM-99"
