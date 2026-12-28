from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.geography.domain.entities.geography import City, Country, State
from drp.modules.geography.infrastructure.models.geography_model import (
    CityModel,
    CountryModel,
    StateModel,
)


def _to_country(m: CountryModel) -> Country:
    return Country(
        id=m.id,
        code=m.code,
        name=m.name,
        phone_code=m.phone_code,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_state(m: StateModel) -> State:
    return State(
        id=m.id,
        country_id=m.country_id,
        code=m.code,
        name=m.name,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_city(m: CityModel) -> City:
    return City(
        id=m.id,
        state_id=m.state_id,
        name=m.name,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


class InMemoryGeographyRepository:
    def __init__(self) -> None:
        self._countries: dict[UUID, Country] = {}
        self._states: dict[UUID, State] = {}
        self._cities: dict[UUID, City] = {}

    async def list_countries(
        self, *, active_only: bool = False, search: str | None = None
    ) -> list[Country]:
        term = search.strip().lower() if search and search.strip() else None
        items = [
            c
            for c in self._countries.values()
            if (not active_only or c.is_active)
            and (term is None or term in c.name.lower() or term in c.code.lower())
        ]
        return sorted(items, key=lambda c: c.name.lower())

    async def get_country_by_id(self, country_id: UUID) -> Country | None:
        return self._countries.get(country_id)

    async def get_country_by_code(self, code: str) -> Country | None:
        cleaned = code.strip().upper()
        return next((c for c in self._countries.values() if c.code == cleaned), None)

    async def get_country_by_name(self, name: str) -> Country | None:
        cleaned = name.strip().lower()
        return next((c for c in self._countries.values() if c.name.lower() == cleaned), None)

    async def save_country(self, country: Country) -> Country:
        self._countries[country.id] = country
        return country

    async def update_country(self, country: Country) -> Country:
        self._countries[country.id] = country
        return country

    async def list_states(
        self,
        *,
        country_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[State]:
        term = search.strip().lower() if search and search.strip() else None
        items = [
            s
            for s in self._states.values()
            if (country_id is None or s.country_id == country_id)
            and (not active_only or s.is_active)
            and (term is None or term in s.name.lower() or term in s.code.lower())
        ]
        return sorted(items, key=lambda s: s.name.lower())

    async def get_state_by_id(self, state_id: UUID) -> State | None:
        return self._states.get(state_id)

    async def get_state_by_code(self, country_id: UUID, code: str) -> State | None:
        cleaned = code.strip().upper()
        return next(
            (
                s
                for s in self._states.values()
                if s.country_id == country_id and s.code == cleaned
            ),
            None,
        )

    async def get_state_by_name(self, country_id: UUID, name: str) -> State | None:
        cleaned = name.strip().lower()
        return next(
            (
                s
                for s in self._states.values()
                if s.country_id == country_id and s.name.lower() == cleaned
            ),
            None,
        )

    async def save_state(self, state: State) -> State:
        self._states[state.id] = state
        return state

    async def update_state(self, state: State) -> State:
        self._states[state.id] = state
        return state

    async def list_cities(
        self,
        *,
        state_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[City]:
        term = search.strip().lower() if search and search.strip() else None
        items = [
            c
            for c in self._cities.values()
            if (state_id is None or c.state_id == state_id)
            and (not active_only or c.is_active)
            and (term is None or term in c.name.lower())
        ]
        return sorted(items, key=lambda c: c.name.lower())

    async def get_city_by_id(self, city_id: UUID) -> City | None:
        return self._cities.get(city_id)

    async def get_city_by_name(self, state_id: UUID, name: str) -> City | None:
        cleaned = name.strip().lower()
        return next(
            (
                c
                for c in self._cities.values()
                if c.state_id == state_id and c.name.lower() == cleaned
            ),
            None,
        )

    async def save_city(self, city: City) -> City:
        self._cities[city.id] = city
        return city

    async def update_city(self, city: City) -> City:
        self._cities[city.id] = city
        return city


class SqlAlchemyGeographyRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_countries(
        self, *, active_only: bool = False, search: str | None = None
    ) -> list[Country]:
        stmt = select(CountryModel)
        if active_only:
            stmt = stmt.where(CountryModel.is_active.is_(True))
        if search and search.strip():
            pat = f"%{search.strip()}%"
            stmt = stmt.where(CountryModel.name.ilike(pat) | CountryModel.code.ilike(pat))
        stmt = stmt.order_by(CountryModel.name.asc())
        rows = (await self._session.scalars(stmt)).all()
        return [_to_country(r) for r in rows]

    async def get_country_by_id(self, country_id: UUID) -> Country | None:
        row = await self._session.get(CountryModel, country_id)
        return _to_country(row) if row is not None else None

    async def get_country_by_code(self, code: str) -> Country | None:
        row = await self._session.scalar(
            select(CountryModel).where(CountryModel.code == code.strip().upper())
        )
        return _to_country(row) if row is not None else None

    async def get_country_by_name(self, name: str) -> Country | None:
        row = await self._session.scalar(
            select(CountryModel).where(func.lower(CountryModel.name) == name.strip().lower())
        )
        return _to_country(row) if row is not None else None

    async def save_country(self, country: Country) -> Country:
        model = CountryModel(
            id=country.id,
            code=country.code,
            name=country.name,
            phone_code=country.phone_code,
            is_active=country.is_active,
            created_at=country.created_at,
            updated_at=country.updated_at,
        )
        self._session.add(model)
        await self._session.flush()
        return _to_country(model)

    async def update_country(self, country: Country) -> Country:
        model = await self._session.get(CountryModel, country.id)
        if model is None:
            return await self.save_country(country)
        model.name = country.name
        model.phone_code = country.phone_code
        model.is_active = country.is_active
        model.updated_at = country.updated_at
        await self._session.flush()
        return _to_country(model)

    async def list_states(
        self,
        *,
        country_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[State]:
        stmt = select(StateModel)
        if country_id is not None:
            stmt = stmt.where(StateModel.country_id == country_id)
        if active_only:
            stmt = stmt.where(StateModel.is_active.is_(True))
        if search and search.strip():
            pat = f"%{search.strip()}%"
            stmt = stmt.where(StateModel.name.ilike(pat) | StateModel.code.ilike(pat))
        stmt = stmt.order_by(StateModel.name.asc())
        rows = (await self._session.scalars(stmt)).all()
        return [_to_state(r) for r in rows]

    async def get_state_by_id(self, state_id: UUID) -> State | None:
        row = await self._session.get(StateModel, state_id)
        return _to_state(row) if row is not None else None

    async def get_state_by_code(self, country_id: UUID, code: str) -> State | None:
        row = await self._session.scalar(
            select(StateModel).where(
                StateModel.country_id == country_id,
                StateModel.code == code.strip().upper(),
            )
        )
        return _to_state(row) if row is not None else None

    async def get_state_by_name(self, country_id: UUID, name: str) -> State | None:
        row = await self._session.scalar(
            select(StateModel).where(
                StateModel.country_id == country_id,
                func.lower(StateModel.name) == name.strip().lower(),
            )
        )
        return _to_state(row) if row is not None else None

    async def save_state(self, state: State) -> State:
        model = StateModel(
            id=state.id,
            country_id=state.country_id,
            code=state.code,
            name=state.name,
            is_active=state.is_active,
            created_at=state.created_at,
            updated_at=state.updated_at,
        )
        self._session.add(model)
        await self._session.flush()
        return _to_state(model)

    async def update_state(self, state: State) -> State:
        model = await self._session.get(StateModel, state.id)
        if model is None:
            return await self.save_state(state)
        model.name = state.name
        model.is_active = state.is_active
        model.updated_at = state.updated_at
        await self._session.flush()
        return _to_state(model)

    async def list_cities(
        self,
        *,
        state_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
    ) -> list[City]:
        stmt = select(CityModel)
        if state_id is not None:
            stmt = stmt.where(CityModel.state_id == state_id)
        if active_only:
            stmt = stmt.where(CityModel.is_active.is_(True))
        if search and search.strip():
            stmt = stmt.where(CityModel.name.ilike(f"%{search.strip()}%"))
        stmt = stmt.order_by(CityModel.name.asc())
        rows = (await self._session.scalars(stmt)).all()
        return [_to_city(r) for r in rows]

    async def get_city_by_id(self, city_id: UUID) -> City | None:
        row = await self._session.get(CityModel, city_id)
        return _to_city(row) if row is not None else None

    async def get_city_by_name(self, state_id: UUID, name: str) -> City | None:
        row = await self._session.scalar(
            select(CityModel).where(
                CityModel.state_id == state_id,
                func.lower(CityModel.name) == name.strip().lower(),
            )
        )
        return _to_city(row) if row is not None else None

    async def save_city(self, city: City) -> City:
        model = CityModel(
            id=city.id,
            state_id=city.state_id,
            name=city.name,
            is_active=city.is_active,
            created_at=city.created_at,
            updated_at=city.updated_at,
        )
        self._session.add(model)
        await self._session.flush()
        return _to_city(model)

    async def update_city(self, city: City) -> City:
        model = await self._session.get(CityModel, city.id)
        if model is None:
            return await self.save_city(city)
        model.name = city.name
        model.is_active = city.is_active
        model.updated_at = city.updated_at
        await self._session.flush()
        return _to_city(model)
