import asyncio

import drp.shared.database.model_registry  # noqa: F401
from drp.modules.geography.domain.entities.geography import City, Country, State
from drp.modules.geography.domain.interfaces.geography_repository import GeographyRepository
from drp.modules.geography.infrastructure.repositories.geography_repository import (
    SqlAlchemyGeographyRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import SqlAlchemyUnitOfWork, UnitOfWork

DEFAULT_COUNTRIES: tuple[tuple[str, str, str], ...] = (("IN", "India", "+91"),)

# All 75 districts of Uttar Pradesh plus Noida & Greater Noida urban hubs.
ALL_UP_CITIES: tuple[str, ...] = (
    "Agra",
    "Aligarh",
    "Ambedkar Nagar",
    "Amethi",
    "Amroha",
    "Auraiya",
    "Ayodhya",
    "Azamgarh",
    "Baghpat",
    "Bahraich",
    "Ballia",
    "Balrampur",
    "Banda",
    "Barabanki",
    "Bareilly",
    "Basti",
    "Bhadohi",
    "Bijnor",
    "Budaun",
    "Bulandshahr",
    "Chandauli",
    "Chitrakoot",
    "Deoria",
    "Etah",
    "Etawah",
    "Farrukhabad",
    "Fatehpur",
    "Firozabad",
    "Gautam Buddha Nagar",
    "Ghaziabad",
    "Ghazipur",
    "Gonda",
    "Gorakhpur",
    "Greater Noida",
    "Hamirpur",
    "Hapur",
    "Hardoi",
    "Hathras",
    "Jalaun",
    "Jaunpur",
    "Jhansi",
    "Kannauj",
    "Kanpur Dehat",
    "Kanpur Nagar",
    "Kasganj",
    "Kaushambi",
    "Kushinagar",
    "Lakhimpur Kheri",
    "Lalitpur",
    "Lucknow",
    "Maharajganj",
    "Mahoba",
    "Mainpuri",
    "Mathura",
    "Mau",
    "Meerut",
    "Mirzapur",
    "Moradabad",
    "Muzaffarnagar",
    "Noida",
    "Pilibhit",
    "Pratapgarh",
    "Prayagraj",
    "Raebareli",
    "Rampur",
    "Saharanpur",
    "Sambhal",
    "Sant Kabir Nagar",
    "Shahjahanpur",
    "Shamli",
    "Shravasti",
    "Siddharthnagar",
    "Sitapur",
    "Sonbhadra",
    "Sultanpur",
    "Unnao",
    "Varanasi",
)

DEFAULT_INDIA_STATES_AND_CITIES: tuple[tuple[str, str, tuple[str, ...]], ...] = (
    ("UP", "Uttar Pradesh", ALL_UP_CITIES),
)


async def seed_geography_data(
    repo: GeographyRepository,
    uow: UnitOfWork,
) -> dict[str, int]:
    """Idempotently seed Country (India), State (Uttar Pradesh), and all UP cities."""
    countries_created = 0
    states_created = 0
    cities_created = 0

    async with uow:
        country_by_code: dict[str, Country] = {}
        for code, name, phone_code in DEFAULT_COUNTRIES:
            existing = await repo.get_country_by_code(code)
            if existing is None:
                existing = await repo.save_country(
                    Country.create(code=code, name=name, phone_code=phone_code)
                )
                countries_created += 1
            country_by_code[code] = existing

        india = country_by_code["IN"]
        for state_code, state_name, city_names in DEFAULT_INDIA_STATES_AND_CITIES:
            state = await repo.get_state_by_code(india.id, state_code)
            if state is None:
                state = await repo.save_state(
                    State.create(country_id=india.id, code=state_code, name=state_name)
                )
                states_created += 1
            for city_name in city_names:
                existing_city = await repo.get_city_by_name(state.id, city_name)
                if existing_city is None:
                    await repo.save_city(City.create(state_id=state.id, name=city_name))
                    cities_created += 1

        await uow.commit()

    return {
        "countries_created": countries_created,
        "states_created": states_created,
        "cities_created": cities_created,
    }


async def seed_geography() -> dict[str, int]:
    session_factory = get_session_factory()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL must be configured to seed geography.")
    async with session_factory() as session:
        uow = SqlAlchemyUnitOfWork(session)
        return await seed_geography_data(SqlAlchemyGeographyRepository(session), uow)


if __name__ == "__main__":
    print("Geography seed complete:", asyncio.run(seed_geography()))
