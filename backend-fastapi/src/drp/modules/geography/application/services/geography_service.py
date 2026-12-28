from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from drp.core.exceptions import ConflictError, NotFoundError
from drp.modules.geography.domain.entities.geography import City, Country, State
from drp.modules.geography.domain.interfaces.geography_repository import GeographyRepository
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


class GeographyService:
    """Application service for Country, State, and City master records."""

    def __init__(
        self,
        repo: GeographyRepository,
        uow: UnitOfWork | None = None,
    ) -> None:
        self._repo = repo
        self._uow = uow or InMemoryUnitOfWork()

    # Countries
    async def list_countries(
        self, *, active_only: bool = False, search: str | None = None
    ) -> list[Country]:
        return await self._repo.list_countries(active_only=active_only, search=search)

    async def get_country(self, country_id: UUID) -> Country:
        country = await self._repo.get_country_by_id(country_id)
        if country is None:
            raise NotFoundError("Country not found.")
        return country

    async def create_country(
        self, *, code: str, name: str, phone_code: str | None = None
    ) -> Country:
        async with self._uow:
            entity = Country.create(code=code, name=name, phone_code=phone_code)
            if await self._repo.get_country_by_code(entity.code) is not None:
                raise ConflictError(f"Country with code '{entity.code}' already exists.")
            if await self._repo.get_country_by_name(entity.name) is not None:
                raise ConflictError(f"Country '{entity.name}' already exists.")
            saved = await self._repo.save_country(entity)
            await self._uow.commit()
            return saved

    async def update_country(
        self,
        country_id: UUID,
        *,
        name: str | None = None,
        phone_code: str | None = None,
        is_active: bool | None = None,
    ) -> Country:
        async with self._uow:
            existing = await self.get_country(country_id)
            next_name = name.strip() if name is not None and name.strip() else existing.name
            if next_name.lower() != existing.name.lower():
                dup = await self._repo.get_country_by_name(next_name)
                if dup is not None and dup.id != country_id:
                    raise ConflictError(f"Country '{next_name}' already exists.")
            updated = replace(
                existing,
                name=next_name,
                phone_code=(
                    phone_code.strip() or None if phone_code is not None else existing.phone_code
                ),
                is_active=existing.is_active if is_active is None else is_active,
                updated_at=datetime.now(UTC),
            )
            saved = await self._repo.update_country(updated)
            await self._uow.commit()
            return saved

    # States
    async def list_states(
        self,
        *,
        country_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[State]:
        return await self._repo.list_states(
            country_id=country_id, active_only=active_only, search=search
        )

    async def get_state(self, state_id: UUID) -> State:
        state = await self._repo.get_state_by_id(state_id)
        if state is None:
            raise NotFoundError("State not found.")
        return state

    async def create_state(self, *, country_id: UUID, code: str, name: str) -> State:
        async with self._uow:
            country = await self._repo.get_country_by_id(country_id)
            if country is None or not country.is_active:
                raise NotFoundError("Active country not found.")
            entity = State.create(country_id=country_id, code=code, name=name)
            if await self._repo.get_state_by_code(country_id, entity.code) is not None:
                raise ConflictError(f"State with code '{entity.code}' already exists.")
            if await self._repo.get_state_by_name(country_id, entity.name) is not None:
                raise ConflictError(f"State '{entity.name}' already exists in this country.")
            saved = await self._repo.save_state(entity)
            await self._uow.commit()
            return saved

    async def update_state(
        self,
        state_id: UUID,
        *,
        name: str | None = None,
        is_active: bool | None = None,
    ) -> State:
        async with self._uow:
            existing = await self.get_state(state_id)
            next_name = name.strip() if name is not None and name.strip() else existing.name
            if next_name.lower() != existing.name.lower():
                dup = await self._repo.get_state_by_name(existing.country_id, next_name)
                if dup is not None and dup.id != state_id:
                    raise ConflictError(f"State '{next_name}' already exists in this country.")
            updated = replace(
                existing,
                name=next_name,
                is_active=existing.is_active if is_active is None else is_active,
                updated_at=datetime.now(UTC),
            )
            saved = await self._repo.update_state(updated)
            await self._uow.commit()
            return saved

    # Cities
    async def list_cities(
        self,
        *,
        state_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[City]:
        return await self._repo.list_cities(
            state_id=state_id, active_only=active_only, search=search
        )

    async def get_city(self, city_id: UUID) -> City:
        city = await self._repo.get_city_by_id(city_id)
        if city is None:
            raise NotFoundError("City not found.")
        return city

    async def create_city(self, *, state_id: UUID, name: str) -> City:
        async with self._uow:
            state = await self._repo.get_state_by_id(state_id)
            if state is None or not state.is_active:
                raise NotFoundError("Active state not found.")
            entity = City.create(state_id=state_id, name=name)
            if await self._repo.get_city_by_name(state_id, entity.name) is not None:
                raise ConflictError(f"City '{entity.name}' already exists in this state.")
            saved = await self._repo.save_city(entity)
            await self._uow.commit()
            return saved

    async def update_city(
        self,
        city_id: UUID,
        *,
        name: str | None = None,
        is_active: bool | None = None,
    ) -> City:
        async with self._uow:
            existing = await self.get_city(city_id)
            next_name = name.strip() if name is not None and name.strip() else existing.name
            if next_name.lower() != existing.name.lower():
                dup = await self._repo.get_city_by_name(existing.state_id, next_name)
                if dup is not None and dup.id != city_id:
                    raise ConflictError(f"City '{next_name}' already exists in this state.")
            updated = replace(
                existing,
                name=next_name,
                is_active=existing.is_active if is_active is None else is_active,
                updated_at=datetime.now(UTC),
            )
            saved = await self._repo.update_city(updated)
            await self._uow.commit()
            return saved
