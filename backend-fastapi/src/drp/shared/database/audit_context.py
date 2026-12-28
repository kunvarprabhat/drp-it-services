from contextvars import ContextVar, Token
from dataclasses import dataclass
from uuid import UUID

_current_actor_id: ContextVar[UUID | None] = ContextVar("drp_current_actor_id", default=None)


@dataclass(frozen=True, slots=True)
class RequestAuditMetadata:
    ip_address: str | None = None
    user_agent: str | None = None
    correlation_id: str | None = None


_request_metadata: ContextVar[RequestAuditMetadata | None] = ContextVar(
    "drp_request_audit_metadata", default=None
)


def get_actor_id() -> UUID | None:
    """Return the authenticated actor UUID for the current async context, if any."""
    return _current_actor_id.get()


def set_actor_id(actor_id: UUID | None) -> Token[UUID | None]:
    """Bind the authenticated actor UUID to the current async context."""
    return _current_actor_id.set(actor_id)


def reset_actor_id(token: Token[UUID | None]) -> None:
    """Restore the previous actor context."""
    _current_actor_id.reset(token)


def get_request_metadata() -> RequestAuditMetadata:
    return _request_metadata.get() or RequestAuditMetadata()


def set_request_metadata(metadata: RequestAuditMetadata) -> Token[RequestAuditMetadata | None]:
    return _request_metadata.set(metadata)


def reset_request_metadata(token: Token[RequestAuditMetadata | None]) -> None:
    _request_metadata.reset(token)
