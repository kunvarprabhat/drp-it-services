from dataclasses import dataclass
from typing import Protocol

from drp.core.exceptions import ForbiddenError


@dataclass(frozen=True, slots=True)
class TenantContext:
    """Server-resolved tenant context for multi-tenant ERP modules.

    Public website visitors do not belong to a tenant (`tenant_id=None`).
    Tenant isolation must always derive from verified auth claims, never raw client headers.
    """

    tenant_id: str | None = None

    def require_tenant(self) -> str:
        if not self.tenant_id:
            raise ForbiddenError("Tenant context is required for this ERP operation.")
        return self.tenant_id


class TenantScopedRepository(Protocol):
    """Marker protocol for ERP repositories enforcing tenant_id isolation."""

    tenant_id: str
