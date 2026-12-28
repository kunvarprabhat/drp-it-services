from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from drp.core.config import settings

_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _build_connect_args(database_url: str) -> dict[str, Any]:
    """Build asyncpg connect_args for Supabase/Neon cloud PostgreSQL."""
    args: dict[str, Any] = {}
    lowered = database_url.lower()
    if "supabase." in lowered or "neon.tech" in lowered:
        args["ssl"] = "require"
    if "pooler.supabase.com" in lowered or ":6543/" in lowered:
        args["statement_cache_size"] = 0
    return args


def get_engine() -> AsyncEngine | None:
    """Lazily initialize async SQLAlchemy engine when DATABASE_URL is configured."""
    global _engine, _session_factory
    if not settings.is_database_configured:
        return None
    if _engine is None:
        _engine = create_async_engine(
            settings.database_url,
            pool_pre_ping=True,
            echo=settings.environment == "development",
            connect_args=_build_connect_args(settings.database_url),
        )
        _session_factory = async_sessionmaker(
            bind=_engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
    return _engine


async def get_db_session() -> AsyncGenerator[AsyncSession | None, None]:
    """Yield an AsyncSession with transaction rollback safety, or None if DB is unconfigured."""
    get_engine()
    if _session_factory is None:
        yield None
        return

    async with _session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
