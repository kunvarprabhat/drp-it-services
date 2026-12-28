import math
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from drp.core.config import settings
from drp.core.exceptions import ForbiddenError
from drp.modules.auth.presentation.dependencies import (
    get_current_principal,
    require_branch_access,
    require_permissions,
)
from drp.modules.organization.application.dto.organization_dto import (
    BootstrapOrganizationCommand,
    CreateBranchCommand,
    CreateDepartmentCommand,
    CreateDesignationCommand,
    UpdateBranchCommand,
    UpdateCompanyCommand,
    UpdateDepartmentCommand,
    UpdateDesignationCommand,
)
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
    DeactivateBranchUseCase,
    GetBranchUseCase,
    ListBranchesUseCase,
    ReactivateBranchUseCase,
    UpdateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
    GetCompanyUseCase,
    UpdateCompanyUseCase,
)
from drp.modules.organization.application.use_cases.department_use_cases import (
    CreateDepartmentUseCase,
    DeactivateDepartmentUseCase,
    GetDepartmentUseCase,
    ListDepartmentsUseCase,
    ReactivateDepartmentUseCase,
    UpdateDepartmentUseCase,
)
from drp.modules.organization.application.use_cases.designation_use_cases import (
    CreateDesignationUseCase,
    DeactivateDesignationUseCase,
    GetDesignationUseCase,
    ListDesignationsUseCase,
    ReactivateDesignationUseCase,
    UpdateDesignationUseCase,
)
from drp.modules.organization.domain.branch_context import BranchContext
from drp.modules.organization.presentation.dependencies import (
    bootstrap_org_uc,
    create_branch_uc,
    create_department_uc,
    create_designation_uc,
    deactivate_branch_uc,
    deactivate_department_uc,
    deactivate_designation_uc,
    get_branch_uc,
    get_company_uc,
    get_department_uc,
    get_designation_uc,
    list_branches_uc,
    list_departments_uc,
    list_designations_uc,
    reactivate_branch_uc,
    reactivate_department_uc,
    reactivate_designation_uc,
    update_branch_uc,
    update_company_uc,
    update_department_uc,
    update_designation_uc,
)
from drp.modules.organization.presentation.schemas import (
    BootstrapOrganizationRequest,
    BootstrapOrganizationResponse,
    BranchResponse,
    CompanyResponse,
    CreateBranchRequest,
    CreateDepartmentRequest,
    CreateDesignationRequest,
    DepartmentResponse,
    DesignationResponse,
    UpdateBranchRequest,
    UpdateCompanyRequest,
    UpdateDepartmentRequest,
    UpdateDesignationRequest,
)
from drp.shared.pagination.pagination_schema import PaginatedResponse, PaginationParams
from drp.shared.responses.api_response import ApiResponse

organization_router = APIRouter(
    tags=["Organization"],
    dependencies=[Depends(get_current_principal)],
)


def _assert_department_branch_scope(
    branch_id: UUID | None, branch_ctx: BranchContext, action: str
) -> None:
    if branch_ctx.is_company_wide:
        return
    if branch_id is None:
        raise ForbiddenError(
            f"Only company-wide users can {action} company-wide departments."
        )
    if not branch_ctx.can_access_branch(branch_id):
        raise ForbiddenError(f"Cannot {action} department in an unauthorized branch.")


# --- Company & Bootstrap ---


@organization_router.post(
    "/erp/bootstrap",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[BootstrapOrganizationResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def bootstrap_organization(
    payload: BootstrapOrganizationRequest | None = None,
    use_case: BootstrapOrganizationUseCase = Depends(bootstrap_org_uc),
) -> ApiResponse[BootstrapOrganizationResponse]:
    if settings.is_production:
        raise ForbiddenError(
            "HTTP bootstrap is disabled in production. Use the CLI seed script."
        )
    req = payload or BootstrapOrganizationRequest()
    company, head_office, created = await use_case.execute(
        BootstrapOrganizationCommand(
            company_code=req.company_code,
            company_name=req.company_name,
            legal_name=req.legal_name,
            email=req.email,
            phone=req.phone,
            website=req.website,
            head_office_code=req.head_office_code,
            head_office_name=req.head_office_name,
            timezone=req.timezone,
        )
    )
    return ApiResponse(
        data=BootstrapOrganizationResponse(
            company=CompanyResponse.model_validate(company),
            head_office=BranchResponse.model_validate(head_office),
            created=created,
        )
    )


@organization_router.get(
    "/erp/company",
    response_model=ApiResponse[CompanyResponse],
    dependencies=[Depends(require_permissions("company:read"))],
)
async def get_erp_company(
    use_case: GetCompanyUseCase = Depends(get_company_uc),
) -> ApiResponse[CompanyResponse]:
    company = await use_case.execute()
    return ApiResponse(data=CompanyResponse.model_validate(company))


@organization_router.patch(
    "/erp/company",
    response_model=ApiResponse[CompanyResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def update_erp_company(
    payload: UpdateCompanyRequest,
    use_case: UpdateCompanyUseCase = Depends(update_company_uc),
) -> ApiResponse[CompanyResponse]:
    company = await use_case.execute(
        UpdateCompanyCommand(
            name=payload.name,
            legal_name=payload.legal_name,
            email=payload.email,
            phone=payload.phone,
            website=payload.website,
            tax_id=payload.tax_id,
        )
    )
    return ApiResponse(data=CompanyResponse.model_validate(company))


# --- Branches ---


@organization_router.get(
    "/branches",
    response_model=ApiResponse[PaginatedResponse[BranchResponse]],
    dependencies=[Depends(require_permissions("branches:read"))],
)
async def list_branches(
    pagination: PaginationParams = Depends(),
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=120),
    is_active: bool | None = Query(default=None),
    use_case: ListBranchesUseCase = Depends(list_branches_uc),
) -> ApiResponse[PaginatedResponse[BranchResponse]]:
    items, total = await use_case.execute(
        offset=pagination.offset,
        limit=pagination.page_size,
        active_only=active_only,
        search=search,
        is_active=is_active,
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[BranchResponse.model_validate(b) for b in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )


@organization_router.post(
    "/branches",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[BranchResponse],
    dependencies=[Depends(require_permissions("branches:create"))],
)
async def create_branch(
    payload: CreateBranchRequest,
    use_case: CreateBranchUseCase = Depends(create_branch_uc),
) -> ApiResponse[BranchResponse]:
    branch = await use_case.execute(
        CreateBranchCommand(
            code=payload.code,
            name=payload.name,
            is_head_office=payload.is_head_office,
            email=payload.email,
            phone=payload.phone,
            address_line1=payload.address_line1,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            postal_code=payload.postal_code,
            timezone=payload.timezone,
        )
    )
    return ApiResponse(data=BranchResponse.model_validate(branch))


@organization_router.get(
    "/branches/{branch_id}",
    response_model=ApiResponse[BranchResponse],
    dependencies=[Depends(require_permissions("branches:read"))],
)
async def get_branch(
    branch_id: UUID,
    use_case: GetBranchUseCase = Depends(get_branch_uc),
) -> ApiResponse[BranchResponse]:
    branch = await use_case.execute(branch_id)
    return ApiResponse(data=BranchResponse.model_validate(branch))


@organization_router.patch(
    "/branches/{branch_id}",
    response_model=ApiResponse[BranchResponse],
    dependencies=[Depends(require_permissions("branches:update"))],
)
async def update_branch(
    branch_id: UUID,
    payload: UpdateBranchRequest,
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: UpdateBranchUseCase = Depends(update_branch_uc),
) -> ApiResponse[BranchResponse]:
    if not branch_ctx.can_access_branch(branch_id):
        raise ForbiddenError("Cannot update an unauthorized branch.")
    branch = await use_case.execute(
        branch_id,
        UpdateBranchCommand(
            name=payload.name,
            is_head_office=payload.is_head_office,
            email=payload.email,
            phone=payload.phone,
            address_line1=payload.address_line1,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            postal_code=payload.postal_code,
            timezone=payload.timezone,
        ),
    )
    return ApiResponse(data=BranchResponse.model_validate(branch))


@organization_router.post(
    "/branches/{branch_id}/deactivate",
    response_model=ApiResponse[BranchResponse],
    dependencies=[Depends(require_permissions("branches:update"))],
)
async def deactivate_branch(
    branch_id: UUID,
    use_case: DeactivateBranchUseCase = Depends(deactivate_branch_uc),
) -> ApiResponse[BranchResponse]:
    branch = await use_case.execute(branch_id)
    return ApiResponse(data=BranchResponse.model_validate(branch))


@organization_router.post(
    "/branches/{branch_id}/reactivate",
    response_model=ApiResponse[BranchResponse],
    dependencies=[Depends(require_permissions("branches:update"))],
)
async def reactivate_branch(
    branch_id: UUID,
    use_case: ReactivateBranchUseCase = Depends(reactivate_branch_uc),
) -> ApiResponse[BranchResponse]:
    branch = await use_case.execute(branch_id)
    return ApiResponse(data=BranchResponse.model_validate(branch))


# --- Departments ---


@organization_router.get(
    "/departments",
    response_model=ApiResponse[PaginatedResponse[DepartmentResponse]],
    dependencies=[Depends(require_permissions("departments:read"))],
)
async def list_departments(
    pagination: PaginationParams = Depends(),
    branch_id: UUID | None = Query(default=None),
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=120),
    is_active: bool | None = Query(default=None),
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: ListDepartmentsUseCase = Depends(list_departments_uc),
) -> ApiResponse[PaginatedResponse[DepartmentResponse]]:
    if branch_id is not None and not branch_ctx.can_access_branch(branch_id):
        raise ForbiddenError("Access to departments in this branch is not permitted.")
    effective_branch_id = branch_id
    if not branch_ctx.is_company_wide and effective_branch_id is None:
        effective_branch_id = branch_ctx.active_branch_id
    items, total = await use_case.execute(
        offset=pagination.offset,
        limit=pagination.page_size,
        branch_id=effective_branch_id,
        active_only=active_only,
        search=search,
        is_active=is_active,
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[DepartmentResponse.model_validate(d) for d in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )


@organization_router.post(
    "/departments",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[DepartmentResponse],
    dependencies=[Depends(require_permissions("departments:manage"))],
)
async def create_department(
    payload: CreateDepartmentRequest,
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: CreateDepartmentUseCase = Depends(create_department_uc),
) -> ApiResponse[DepartmentResponse]:
    _assert_department_branch_scope(payload.branch_id, branch_ctx, "create")
    dept = await use_case.execute(
        CreateDepartmentCommand(
            code=payload.code,
            name=payload.name,
            branch_id=payload.branch_id,
            parent_department_id=payload.parent_department_id,
        )
    )
    return ApiResponse(data=DepartmentResponse.model_validate(dept))


@organization_router.get(
    "/departments/{department_id}",
    response_model=ApiResponse[DepartmentResponse],
    dependencies=[Depends(require_permissions("departments:read"))],
)
async def get_department(
    department_id: UUID,
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: GetDepartmentUseCase = Depends(get_department_uc),
) -> ApiResponse[DepartmentResponse]:
    dept = await use_case.execute(department_id)
    if (
        not branch_ctx.is_company_wide
        and dept.branch_id is not None
        and not branch_ctx.can_access_branch(dept.branch_id)
    ):
        raise ForbiddenError("Access to department in this branch is not permitted.")
    return ApiResponse(data=DepartmentResponse.model_validate(dept))


@organization_router.patch(
    "/departments/{department_id}",
    response_model=ApiResponse[DepartmentResponse],
    dependencies=[Depends(require_permissions("departments:manage"))],
)
async def update_department(
    department_id: UUID,
    payload: UpdateDepartmentRequest,
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetDepartmentUseCase = Depends(get_department_uc),
    use_case: UpdateDepartmentUseCase = Depends(update_department_uc),
) -> ApiResponse[DepartmentResponse]:
    existing = await get_uc.execute(department_id)
    _assert_department_branch_scope(existing.branch_id, branch_ctx, "update")
    if payload.clear_branch and not branch_ctx.is_company_wide:
        raise ForbiddenError(
            "Only company-wide users can convert a department to company-wide."
        )
    if payload.branch_id is not None:
        _assert_department_branch_scope(payload.branch_id, branch_ctx, "move")
    dept = await use_case.execute(
        department_id,
        UpdateDepartmentCommand(
            name=payload.name,
            branch_id=payload.branch_id,
            clear_branch=payload.clear_branch,
            parent_department_id=payload.parent_department_id,
            clear_parent=payload.clear_parent,
        ),
    )
    return ApiResponse(data=DepartmentResponse.model_validate(dept))


@organization_router.post(
    "/departments/{department_id}/deactivate",
    response_model=ApiResponse[DepartmentResponse],
    dependencies=[Depends(require_permissions("departments:manage"))],
)
async def deactivate_department(
    department_id: UUID,
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetDepartmentUseCase = Depends(get_department_uc),
    use_case: DeactivateDepartmentUseCase = Depends(deactivate_department_uc),
) -> ApiResponse[DepartmentResponse]:
    existing = await get_uc.execute(department_id)
    _assert_department_branch_scope(existing.branch_id, branch_ctx, "deactivate")
    dept = await use_case.execute(department_id)
    return ApiResponse(data=DepartmentResponse.model_validate(dept))


@organization_router.post(
    "/departments/{department_id}/reactivate",
    response_model=ApiResponse[DepartmentResponse],
    dependencies=[Depends(require_permissions("departments:manage"))],
)
async def reactivate_department(
    department_id: UUID,
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetDepartmentUseCase = Depends(get_department_uc),
    use_case: ReactivateDepartmentUseCase = Depends(reactivate_department_uc),
) -> ApiResponse[DepartmentResponse]:
    existing = await get_uc.execute(department_id)
    _assert_department_branch_scope(existing.branch_id, branch_ctx, "reactivate")
    dept = await use_case.execute(department_id)
    return ApiResponse(data=DepartmentResponse.model_validate(dept))


# --- Designations ---


@organization_router.get(
    "/designations",
    response_model=ApiResponse[PaginatedResponse[DesignationResponse]],
    dependencies=[Depends(require_permissions("designations:read"))],
)
async def list_designations(
    pagination: PaginationParams = Depends(),
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=120),
    is_active: bool | None = Query(default=None),
    use_case: ListDesignationsUseCase = Depends(list_designations_uc),
) -> ApiResponse[PaginatedResponse[DesignationResponse]]:
    items, total = await use_case.execute(
        offset=pagination.offset,
        limit=pagination.page_size,
        active_only=active_only,
        search=search,
        is_active=is_active,
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[DesignationResponse.model_validate(d) for d in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )


@organization_router.post(
    "/designations",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[DesignationResponse],
    dependencies=[Depends(require_permissions("designations:manage"))],
)
async def create_designation(
    payload: CreateDesignationRequest,
    use_case: CreateDesignationUseCase = Depends(create_designation_uc),
) -> ApiResponse[DesignationResponse]:
    designation = await use_case.execute(
        CreateDesignationCommand(
            code=payload.code,
            title=payload.title,
            level=payload.level,
        )
    )
    return ApiResponse(data=DesignationResponse.model_validate(designation))


@organization_router.get(
    "/designations/{designation_id}",
    response_model=ApiResponse[DesignationResponse],
    dependencies=[Depends(require_permissions("designations:read"))],
)
async def get_designation(
    designation_id: UUID,
    use_case: GetDesignationUseCase = Depends(get_designation_uc),
) -> ApiResponse[DesignationResponse]:
    designation = await use_case.execute(designation_id)
    return ApiResponse(data=DesignationResponse.model_validate(designation))


@organization_router.patch(
    "/designations/{designation_id}",
    response_model=ApiResponse[DesignationResponse],
    dependencies=[Depends(require_permissions("designations:manage"))],
)
async def update_designation(
    designation_id: UUID,
    payload: UpdateDesignationRequest,
    use_case: UpdateDesignationUseCase = Depends(update_designation_uc),
) -> ApiResponse[DesignationResponse]:
    designation = await use_case.execute(
        designation_id,
        UpdateDesignationCommand(title=payload.title, level=payload.level),
    )
    return ApiResponse(data=DesignationResponse.model_validate(designation))


@organization_router.post(
    "/designations/{designation_id}/deactivate",
    response_model=ApiResponse[DesignationResponse],
    dependencies=[Depends(require_permissions("designations:manage"))],
)
async def deactivate_designation(
    designation_id: UUID,
    use_case: DeactivateDesignationUseCase = Depends(deactivate_designation_uc),
) -> ApiResponse[DesignationResponse]:
    designation = await use_case.execute(designation_id)
    return ApiResponse(data=DesignationResponse.model_validate(designation))


@organization_router.post(
    "/designations/{designation_id}/reactivate",
    response_model=ApiResponse[DesignationResponse],
    dependencies=[Depends(require_permissions("designations:manage"))],
)
async def reactivate_designation(
    designation_id: UUID,
    use_case: ReactivateDesignationUseCase = Depends(reactivate_designation_uc),
) -> ApiResponse[DesignationResponse]:
    designation = await use_case.execute(designation_id)
    return ApiResponse(data=DesignationResponse.model_validate(designation))
