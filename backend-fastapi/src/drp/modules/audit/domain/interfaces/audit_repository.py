from datetime import datetime
from typing import Protocol
from uuid import UUID

from drp.modules.audit.domain.entities.audit_log import AuditLog


class AuditRepository(Protocol):
    """Append-only repository interface for AuditLog (no update or delete)."""

    async def save(self, log: AuditLog) -> AuditLog: ...

    async def list_logs(
        self,
        *,
        offset: int,
        limit: int,
        actor_user_id: UUID | None = None,
        action: str | None = None,
        resource_type: str | None = None,
        branch_id: UUID | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        search: str | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> list[AuditLog]: ...

    async def count_logs(
        self,
        *,
        actor_user_id: UUID | None = None,
        action: str | None = None,
        resource_type: str | None = None,
        branch_id: UUID | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        search: str | None = None,
        allowed_branch_ids: set[UUID] | None = None,
        allowed_department_ids: set[UUID] | None = None,
    ) -> int: ...
