from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from drp.modules.audit.domain.entities.audit_log import AuditLog
from drp.modules.audit.domain.interfaces.audit_repository import AuditRepository
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork


@dataclass(frozen=True, slots=True)
class ListAuditLogsQuery:
    offset: int
    limit: int
    actor_user_id: UUID | None = None
    action: str | None = None
    resource_type: str | None = None
    branch_id: UUID | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    search: str | None = None
    allowed_branch_ids: set[UUID] | None = None
    allowed_department_ids: set[UUID] | None = None


class ListAuditLogsUseCase:
    def __init__(
        self, audit_repo: AuditRepository, uow: UnitOfWork | None = None
    ) -> None:
        self._audit_repo = audit_repo
        self._uow = uow or InMemoryUnitOfWork()

    async def execute(self, query: ListAuditLogsQuery) -> tuple[list[AuditLog], int]:
        async with self._uow:
            items = await self._audit_repo.list_logs(
                offset=query.offset,
                limit=query.limit,
                actor_user_id=query.actor_user_id,
                action=query.action,
                resource_type=query.resource_type,
                branch_id=query.branch_id,
                date_from=query.date_from,
                date_to=query.date_to,
                search=query.search,
                allowed_branch_ids=query.allowed_branch_ids,
                allowed_department_ids=query.allowed_department_ids,
            )
            total = await self._audit_repo.count_logs(
                actor_user_id=query.actor_user_id,
                action=query.action,
                resource_type=query.resource_type,
                branch_id=query.branch_id,
                date_from=query.date_from,
                date_to=query.date_to,
                search=query.search,
                allowed_branch_ids=query.allowed_branch_ids,
                allowed_department_ids=query.allowed_department_ids,
            )
            return items, total
