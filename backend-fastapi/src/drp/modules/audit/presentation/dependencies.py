from collections.abc import AsyncGenerator

from fastapi import Depends

from drp.core.config import settings
from drp.core.exceptions import AppError
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.application.use_cases.audit_use_cases import ListAuditLogsUseCase
from drp.modules.audit.domain.interfaces.audit_repository import AuditRepository
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    InMemoryAuditRepository,
    SqlAlchemyAuditRepository,
)
from drp.shared.database.session import get_session_factory
from drp.shared.database.uow import InMemoryUnitOfWork, SqlAlchemyUnitOfWork, UnitOfWork

_in_memory_audit_repo = InMemoryAuditRepository()


async def get_audit_uow() -> AsyncGenerator[UnitOfWork, None]:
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


def get_audit_repository(
    uow: UnitOfWork = Depends(get_audit_uow),
) -> AuditRepository:
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyAuditRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_audit_repo


def get_audit_service(
    repo: AuditRepository = Depends(get_audit_repository),
) -> AuditService:
    return AuditService(audit_repo=repo)


def list_audit_logs_uc(
    repo: AuditRepository = Depends(get_audit_repository),
    uow: UnitOfWork = Depends(get_audit_uow),
) -> ListAuditLogsUseCase:
    return ListAuditLogsUseCase(audit_repo=repo, uow=uow)
