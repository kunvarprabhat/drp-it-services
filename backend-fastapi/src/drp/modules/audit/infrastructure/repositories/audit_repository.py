from datetime import datetime
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.audit.domain.entities.audit_log import AuditLog
from drp.modules.audit.infrastructure.models.audit_model import AuditLogModel


def _to_audit_log(m: AuditLogModel) -> AuditLog:
    return AuditLog(
        id=m.id,
        actor_user_id=m.actor_user_id,
        action=m.action,
        resource_type=m.resource_type,
        resource_id=m.resource_id,
        company_id=m.company_id,
        branch_id=m.branch_id,
        department_id=m.department_id,
        before_data=m.before_data,
        after_data=m.after_data,
        ip_address=m.ip_address,
        user_agent=m.user_agent,
        correlation_id=m.correlation_id,
        created_at=m.created_at,
    )


class InMemoryAuditRepository:
    """Append-only in-memory audit repository for unit tests & DB-less dev."""

    def __init__(self) -> None:
        self._logs: list[AuditLog] = []

    async def save(self, log: AuditLog) -> AuditLog:
        self._logs.append(log)
        return log

    def _filter(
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
    ) -> list[AuditLog]:
        term = search.strip().lower() if search and search.strip() else None
        results: list[AuditLog] = []
        for log in self._logs:
            if allowed_branch_ids is not None and log.branch_id not in allowed_branch_ids:
                continue
            if (
                allowed_department_ids is not None
                and log.department_id not in allowed_department_ids
            ):
                continue
            if actor_user_id is not None and log.actor_user_id != actor_user_id:
                continue
            if action is not None and log.action != action:
                continue
            if resource_type is not None and log.resource_type != resource_type:
                continue
            if branch_id is not None and log.branch_id != branch_id:
                continue
            if date_from is not None and log.created_at < date_from:
                continue
            if date_to is not None and log.created_at > date_to:
                continue
            if term is not None and not (
                term in log.action.lower()
                or term in log.resource_type.lower()
                or (log.ip_address is not None and term in log.ip_address.lower())
                or (log.correlation_id is not None and term in log.correlation_id.lower())
            ):
                continue
            results.append(log)
        results.sort(key=lambda item: item.created_at, reverse=True)
        return results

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
    ) -> list[AuditLog]:
        filtered = self._filter(
            actor_user_id=actor_user_id,
            action=action,
            resource_type=resource_type,
            branch_id=branch_id,
            date_from=date_from,
            date_to=date_to,
            search=search,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        return filtered[offset : offset + limit]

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
    ) -> int:
        return len(
            self._filter(
                actor_user_id=actor_user_id,
                action=action,
                resource_type=resource_type,
                branch_id=branch_id,
                date_from=date_from,
                date_to=date_to,
                search=search,
                allowed_branch_ids=allowed_branch_ids,
                allowed_department_ids=allowed_department_ids,
            )
        )


class SqlAlchemyAuditRepository:
    """Append-only SQLAlchemy repository for AuditLog."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, log: AuditLog) -> AuditLog:
        row = AuditLogModel(
            id=log.id,
            actor_user_id=log.actor_user_id,
            action=log.action,
            resource_type=log.resource_type,
            resource_id=log.resource_id,
            company_id=log.company_id,
            branch_id=log.branch_id,
            department_id=log.department_id,
            before_data=log.before_data,
            after_data=log.after_data,
            ip_address=log.ip_address,
            user_agent=log.user_agent,
            correlation_id=log.correlation_id,
            created_at=log.created_at,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_audit_log(row)

    def _apply_filters(
        self,
        stmt,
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
    ):
        if allowed_branch_ids is not None:
            stmt = stmt.where(AuditLogModel.branch_id.in_(allowed_branch_ids))
        if allowed_department_ids is not None:
            stmt = stmt.where(AuditLogModel.department_id.in_(allowed_department_ids))
        if actor_user_id is not None:
            stmt = stmt.where(AuditLogModel.actor_user_id == actor_user_id)
        if action is not None:
            stmt = stmt.where(AuditLogModel.action == action)
        if resource_type is not None:
            stmt = stmt.where(AuditLogModel.resource_type == resource_type)
        if branch_id is not None:
            stmt = stmt.where(AuditLogModel.branch_id == branch_id)
        if date_from is not None:
            stmt = stmt.where(AuditLogModel.created_at >= date_from)
        if date_to is not None:
            stmt = stmt.where(AuditLogModel.created_at <= date_to)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    AuditLogModel.action.ilike(pattern),
                    AuditLogModel.resource_type.ilike(pattern),
                    AuditLogModel.ip_address.ilike(pattern),
                    AuditLogModel.correlation_id.ilike(pattern),
                )
            )
        return stmt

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
    ) -> list[AuditLog]:
        stmt = self._apply_filters(
            select(AuditLogModel),
            actor_user_id=actor_user_id,
            action=action,
            resource_type=resource_type,
            branch_id=branch_id,
            date_from=date_from,
            date_to=date_to,
            search=search,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        stmt = stmt.order_by(AuditLogModel.created_at.desc()).offset(offset).limit(limit)
        rows = (await self._session.scalars(stmt)).all()
        return [_to_audit_log(r) for r in rows]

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
    ) -> int:
        stmt = self._apply_filters(
            select(func.count()).select_from(AuditLogModel),
            actor_user_id=actor_user_id,
            action=action,
            resource_type=resource_type,
            branch_id=branch_id,
            date_from=date_from,
            date_to=date_to,
            search=search,
            allowed_branch_ids=allowed_branch_ids,
            allowed_department_ids=allowed_department_ids,
        )
        return int((await self._session.scalar(stmt)) or 0)
