from collections.abc import AsyncGenerator

from fastapi import Depends

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.geography.application.services.geography_service import GeographyService
from drp.modules.geography.domain.interfaces.geography_repository import GeographyRepository
from drp.modules.geography.infrastructure.repositories.geography_repository import (
    InMemoryGeographyRepository,
    SqlAlchemyGeographyRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork

_in_memory_geo_repo = InMemoryGeographyRepository()


async def get_geography_uow() -> AsyncGenerator[UnitOfWork, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        if settings.is_production:
            raise AppError(
                "Database connection is not configured for production.",
                details={"code": "DATABASE_UNAVAILABLE"},
            )
        yield InMemoryUnitOfWork()
        return
    async with session_factory() as session:
        yield SqlAlchemyUnitOfWork(session)


def get_geography_repo(
    uow: UnitOfWork = Depends(get_geography_uow),
) -> GeographyRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyGeographyRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_geo_repo


def get_geography_service(
    repo: GeographyRepository = Depends(get_geography_repo),
    uow: UnitOfWork = Depends(get_geography_uow),
) -> GeographyService:
    return GeographyService(repo=repo, uow=uow)
