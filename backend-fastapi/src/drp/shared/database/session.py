from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy import event
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from drp.core.config import settings

_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _build_connect_args(database_url: str) -> dict[str, Any]:
    """Build asyncpg connect_args for Supabase/Neon cloud PostgreSQL."""
    args: dict[str, Any] = {"timeout": 15, "command_timeout": 20}
    lowered = database_url.lower()
    if "supabase." in lowered or "neon.tech" in lowered:
        args["ssl"] = "require"
    if "pooler.supabase.com" in lowered or ":6543/" in lowered:
        args["statement_cache_size"] = 0
    return args


def should_use_null_pool() -> bool:
    """Use NullPool on serverless (Vercel) or when explicitly configured."""
    if settings.db_pool_mode == "null":
        return True
    if settings.db_pool_mode == "queue":
        return False
    return settings.is_serverless


def get_engine() -> AsyncEngine | None:
    """Lazily initialize async SQLAlchemy engine when DATABASE_URL is configured."""
    global _engine, _session_factory
    if not settings.is_database_configured:
        return None
    if _engine is None:
        use_null_pool = should_use_null_pool()
        engine_kwargs: dict[str, Any] = {
            "pool_pre_ping": not use_null_pool,
            "echo": settings.environment == "development",
            "connect_args": _build_connect_args(settings.database_url),
        }
        if use_null_pool:
            engine_kwargs["poolclass"] = NullPool
        else:
            engine_kwargs["pool_size"] = settings.db_pool_size
            engine_kwargs["max_overflow"] = settings.db_max_overflow
            engine_kwargs["pool_recycle"] = settings.db_pool_recycle

        _engine = create_async_engine(settings.database_url, **engine_kwargs)
        _session_factory = async_sessionmaker(
            bind=_engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
    return _engine


def get_session_factory() -> async_sessionmaker[AsyncSession] | None:
    """Return the configured async session factory, or None if DB is unconfigured."""
    get_engine()
    return _session_factory


def _mark_session_writes(session: AsyncSession) -> None:
    """Track whether ORM writes/flushes occurred in the current session."""
    session.info["_has_writes"] = False

    @event.listens_for(session.sync_session, "after_flush")
    def _on_after_flush(sync_session, _flush_context) -> None:
        sync_session.info["_has_writes"] = True


def _session_has_writes(session: AsyncSession) -> bool:
    return bool(
        session.info.get("_has_writes")
        or session.new
        or session.dirty
        or session.deleted
    )


async def get_db_session() -> AsyncGenerator[AsyncSession | None, None]:
    """Yield an AsyncSession, committing only when writes occurred."""
    get_engine()
    if _session_factory is None:
        yield None
        return

    async with _session_factory() as session:
        _mark_session_writes(session)
        try:
            yield session
            if _session_has_writes(session):
                await session.commit()
            elif session.in_transaction():
                await session.rollback()
        except Exception:
            await session.rollback()
            raise
