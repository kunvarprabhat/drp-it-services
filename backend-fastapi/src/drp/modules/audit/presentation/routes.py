import math
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from drp.core.exceptions import ForbiddenError
from drp.modules.audit.application.use_cases.audit_use_cases import (
    ListAuditLogsQuery,
    ListAuditLogsUseCase,
)
from drp.modules.audit.presentation.dependencies import list_audit_logs_uc
from drp.modules.audit.presentation.schemas import AuditLogResponse
from drp.modules.auth.presentation.dependencies import (
    get_current_principal,
    require_branch_access,
    require_permissions,
)
from drp.modules.organization.domain.branch_context import BranchContext
from drp.shared.pagination.pagination_schema import PaginatedResponse, PaginationParams
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

audit_router = APIRouter(
    prefix="/audit-logs",
    tags=["Audit"],
    dependencies=[Depends(require_permissions("audit:read"))],
)


@audit_router.get("", response_model=ApiResponse[PaginatedResponse[AuditLogResponse]])
async def list_audit_logs(
    pagination: PaginationParams = Depends(),
    actor_user_id: UUID | None = Query(default=None),
    action: str | None = Query(default=None, max_length=100),
    resource_type: str | None = Query(default=None, max_length=80),
    branch_id: UUID | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: ListAuditLogsUseCase = Depends(list_audit_logs_uc),
) -> ApiResponse[PaginatedResponse[AuditLogResponse]]:
    if branch_id is not None and not branch_ctx.can_access_branch(branch_id):
        raise ForbiddenError("Access to audit logs for this branch is not permitted.")

    allowed_branches: set[UUID] | None = None
    if not branch_ctx.is_company_wide:
        allowed_branches = set(branch_ctx.allowed_branch_ids) or None

    allowed_depts = (
        {UUID(d) for d in principal.department_ids}
        if (not principal.is_company_wide and principal.department_ids)
        else None
    )

    items, total = await use_case.execute(
        ListAuditLogsQuery(
            offset=pagination.offset,
            limit=pagination.page_size,
            actor_user_id=actor_user_id,
            action=action,
            resource_type=resource_type,
            branch_id=branch_id,
            date_from=date_from,
            date_to=date_to,
            search=search,
            allowed_branch_ids=allowed_branches,
            allowed_department_ids=allowed_depts,
        )
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[AuditLogResponse.model_validate(log) for log in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )
