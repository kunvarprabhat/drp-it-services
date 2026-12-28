from dataclasses import dataclass
from uuid import UUID

from drp.core.exceptions import DomainError


@dataclass(frozen=True, slots=True)
class BranchContext:
    """Server-resolved branch access context for DRP IT Services ERP."""

    active_branch_id: UUID | None = None
    allowed_branch_ids: frozenset[UUID] = frozenset()
    is_company_wide: bool = False

    def can_access_branch(self, branch_id: UUID) -> bool:
        if self.is_company_wide:
            return True
        return branch_id in self.allowed_branch_ids

    def require_branch(self) -> UUID:
        if self.active_branch_id is None:
            raise DomainError("An active branch context is required for this operation.")
        if not self.can_access_branch(self.active_branch_id):
            raise DomainError("Access to the requested branch is not permitted.")
        return self.active_branch_id
