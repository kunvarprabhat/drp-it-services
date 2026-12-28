from uuid import uuid4

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

from drp.shared.database.audit_context import (
    RequestAuditMetadata,
    reset_request_metadata,
    set_request_metadata,
)
from drp.shared.middleware.rate_limit import _resolve_client_ip


class RequestAuditMiddleware(BaseHTTPMiddleware):
    """Capture IP, User-Agent, and correlation ID for audit logging."""

    async def dispatch(self, request: Request, call_next):
        correlation_id = request.headers.get("x-request-id") or str(uuid4())
        token = set_request_metadata(
            RequestAuditMetadata(
                ip_address=_resolve_client_ip(request),
                user_agent=request.headers.get("user-agent"),
                correlation_id=correlation_id,
            )
        )
        try:
            response = await call_next(request)
            response.headers["X-Request-Id"] = correlation_id
            return response
        finally:
            reset_request_metadata(token)
