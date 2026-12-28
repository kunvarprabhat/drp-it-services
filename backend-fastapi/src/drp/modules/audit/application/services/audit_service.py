from typing import Any
from uuid import UUID

from drp.modules.audit.domain.entities.audit_log import AuditLog
from drp.modules.audit.domain.interfaces.audit_repository import AuditRepository
from drp.shared.database.audit_context import get_actor_id, get_request_metadata
from drp.shared.database.uow import UnitOfWork


class AuditService:
    """Service for recording append-only, redacted audit events."""

    def __init__(self, audit_repo: AuditRepository) -> None:
        self._audit_repo = audit_repo

    async def record(
        self,
        *,
        action: str,
        resource_type: str,
        resource_id: str | UUID | None = None,
        actor_user_id: UUID | None = None,
        company_id: UUID | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        before_data: dict[str, Any] | None = None,
        after_data: dict[str, Any] | None = None,
    ) -> AuditLog:
        """Record an audit entry inside the caller's active transaction."""
        meta = get_request_metadata()
        effective_actor = actor_user_id if actor_user_id is not None else get_actor_id()
        entry = AuditLog.create(
            actor_user_id=effective_actor,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            company_id=company_id,
            branch_id=branch_id,
            department_id=department_id,
            before_data=before_data,
            after_data=after_data,
            ip_address=meta.ip_address,
            user_agent=meta.user_agent,
            correlation_id=meta.correlation_id,
        )
        return await self._audit_repo.save(entry)

    async def record_standalone(
        self,
        *,
        uow: UnitOfWork,
        action: str,
        resource_type: str,
        resource_id: str | UUID | None = None,
        actor_user_id: UUID | None = None,
        after_data: dict[str, Any] | None = None,
    ) -> AuditLog:
        """Record a security event (e.g., failed login) in an independent transaction."""
        async with uow:
            entry = await self.record(
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                actor_user_id=actor_user_id,
                after_data=after_data,
            )
            await uow.commit()
            return entry
