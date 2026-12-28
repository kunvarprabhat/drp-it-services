from types import TracebackType
from typing import Protocol, Self

from sqlalchemy.ext.asyncio import AsyncSession


class UnitOfWork(Protocol):
    """Transaction boundary abstraction decoupled from HTTP transport."""

    async def __aenter__(self) -> Self: ...

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None: ...

    async def commit(self) -> None: ...

    async def rollback(self) -> None: ...


class InMemoryUnitOfWork:
    """No-op Unit of Work for stateless dev/test repositories."""

    def __init__(self) -> None:
        self.committed = False
        self.rolled_back = False

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        if exc_type is not None or not self.committed:
            await self.rollback()

    async def commit(self) -> None:
        self.committed = True

    async def rollback(self) -> None:
        self.rolled_back = True


class SqlAlchemyUnitOfWork:
    """Async SQLAlchemy Unit of Work managing commit, rollback, and session closure."""

    def __init__(self, session: AsyncSession, *, close_on_exit: bool = True) -> None:
        self._session = session
        self._close_on_exit = close_on_exit
        self._committed = False

    @property
    def session(self) -> AsyncSession:
        return self._session

    async def __aenter__(self) -> Self:
        self._committed = False
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        try:
            if exc_type is not None or not self._committed:
                await self.rollback()
        finally:
            if self._close_on_exit:
                await self._session.close()

    async def commit(self) -> None:
        if self._session.in_transaction():
            await self._session.commit()
        self._committed = True

    async def rollback(self) -> None:
        if self._session.in_transaction():
            await self._session.rollback()
