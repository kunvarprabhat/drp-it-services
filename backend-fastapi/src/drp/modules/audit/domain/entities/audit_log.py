from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

from drp.modules.audit.domain.redaction import redact_sensitive_data


@dataclass(frozen=True, slots=True)
class AuditLog:
    """Immutable append-only audit log domain entity."""

    id: UUID
    actor_user_id: UUID | None
    action: str
    resource_type: str
    resource_id: str | None
    company_id: UUID | None
    branch_id: UUID | None
    department_id: UUID | None
    before_data: dict[str, Any] | None
    after_data: dict[str, Any] | None
    ip_address: str | None
    user_agent: str | None
    correlation_id: str | None
    created_at: datetime

    @classmethod
    def create(
        cls,
        *,
        actor_user_id: UUID | None,
        action: str,
        resource_type: str,
        resource_id: str | UUID | None = None,
        company_id: UUID | None = None,
        branch_id: UUID | None = None,
        department_id: UUID | None = None,
        before_data: dict[str, Any] | None = None,
        after_data: dict[str, Any] | None = None,
        ip_address: str | None = None,
        user_agent: str | None = None,
        correlation_id: str | None = None,
    ) -> "AuditLog":
        return cls(
            id=uuid4(),
            actor_user_id=actor_user_id,
            action=action.strip(),
            resource_type=resource_type.strip(),
            resource_id=str(resource_id) if resource_id is not None else None,
            company_id=company_id,
            branch_id=branch_id,
            department_id=department_id,
            before_data=redact_sensitive_data(before_data) if before_data is not None else None,
            after_data=redact_sensitive_data(after_data) if after_data is not None else None,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
            correlation_id=correlation_id,
            created_at=datetime.now(UTC),
        )
