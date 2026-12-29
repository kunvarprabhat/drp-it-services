import math
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from drp.core.exceptions import ForbiddenError
from drp.modules.auth.presentation.dependencies import (
    get_current_principal,
    require_branch_access,
    require_permissions,
)
from drp.modules.employees.application.dto.employee_dto import (
    CreateEmployeeCommand,
    ListEmployeesQuery,
    TerminateEmployeeCommand,
    UpdateEmployeeCommand,
)
from drp.modules.employees.application.use_cases.employee_use_cases import (
    CreateEmployeeUseCase,
    DeactivateEmployeeUseCase,
    GetEmployeeUseCase,
    ListEmployeesUseCase,
    ReactivateEmployeeUseCase,
    TerminateEmployeeUseCase,
    UpdateEmployeeUseCase,
)
from drp.modules.employees.domain.entities.employee import Employee, EmploymentStatus
from drp.modules.employees.presentation.dependencies import (
    create_employee_uc,
    deactivate_employee_uc,
    get_employee_uc,
    get_employee_uow,
    list_employees_uc,
    reactivate_employee_uc,
    terminate_employee_uc,
    update_employee_uc,
)
from drp.modules.employees.presentation.schemas import (
    CreateEmployeeRequest,
    EmployeeResponse,
    TerminateEmployeeRequest,
    UpdateEmployeeRequest,
)
from drp.modules.organization.domain.branch_context import BranchContext
from drp.shared.database.uow import SqlAlchemyUnitOfWork, UnitOfWork
from drp.shared.pagination.pagination_schema import PaginatedResponse, PaginationParams
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse

employees_router = APIRouter(
    prefix="/employees",
    tags=["Employees"],
    dependencies=[Depends(get_current_principal)],
)


def _assert_employee_scope(
    employee: Employee, principal: AuthPrincipal, branch_ctx: BranchContext
) -> None:
    if principal.is_company_wide:
        return
    if branch_ctx.allowed_branch_ids and not branch_ctx.can_access_branch(
        employee.primary_branch_id
    ):
        raise ForbiddenError("Access to employee in this branch is not permitted.")
    if principal.department_ids:
        allowed_depts = {UUID(d) for d in principal.department_ids}
        if employee.department_id not in allowed_depts:
            raise ForbiddenError("Access to employee outside your department is not permitted.")


@employees_router.get(
    "",
    response_model=ApiResponse[PaginatedResponse[EmployeeResponse]],
    dependencies=[Depends(require_permissions("employees:read"))],
)
async def list_employees(
    pagination: PaginationParams = Depends(),
    search: str | None = Query(default=None, max_length=120),
    branch_id: UUID | None = Query(default=None),
    department_id: UUID | None = Query(default=None),
    designation_id: UUID | None = Query(default=None),
    employment_status: EmploymentStatus | None = Query(default=None),
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: ListEmployeesUseCase = Depends(list_employees_uc),
) -> ApiResponse[PaginatedResponse[EmployeeResponse]]:
    if branch_id is not None and not branch_ctx.can_access_branch(branch_id):
        raise ForbiddenError("Access to the requested branch is not permitted.")

    effective_branch_id = branch_id
    allowed_branches: set[UUID] | None = None
    if not branch_ctx.is_company_wide:
        if branch_ctx.active_branch_id is not None and effective_branch_id is None:
            effective_branch_id = branch_ctx.active_branch_id
        allowed_branches = set(branch_ctx.allowed_branch_ids) or None

    allowed_depts = (
        {UUID(d) for d in principal.department_ids}
        if (not principal.is_company_wide and principal.department_ids)
        else None
    )

    items, total = await use_case.execute(
        ListEmployeesQuery(
            offset=pagination.offset,
            limit=pagination.page_size,
            search=search,
            branch_id=effective_branch_id,
            department_id=department_id,
            designation_id=designation_id,
            employment_status=employment_status,
            allowed_branch_ids=allowed_branches,
            allowed_department_ids=allowed_depts,
        )
    )
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total else 0
    return ApiResponse(
        data=PaginatedResponse(
            items=[EmployeeResponse.model_validate(e) for e in items],
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        )
    )


@employees_router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:create"))],
)
async def create_employee(
    payload: CreateEmployeeRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    uow: UnitOfWork = Depends(get_employee_uow),
    use_case: CreateEmployeeUseCase = Depends(create_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    if not branch_ctx.can_access_branch(payload.primary_branch_id):
        raise ForbiddenError("Cannot create employee in an unauthorized branch.")
    employee = await use_case.execute(
        CreateEmployeeCommand(
            employee_code=payload.employee_code,
            first_name=payload.first_name,
            middle_name=payload.middle_name,
            last_name=payload.last_name,
            work_email=str(payload.work_email) if payload.work_email else None,
            personal_email=str(payload.personal_email) if payload.personal_email else None,
            phone=payload.phone,
            alternate_phone=payload.alternate_phone,
            date_of_birth=payload.date_of_birth,
            gender=payload.gender,
            joining_date=payload.joining_date,
            employment_type=payload.employment_type,
            primary_branch_id=payload.primary_branch_id,
            department_id=payload.department_id,
            designation_id=payload.designation_id,
            manager_id=payload.manager_id,
            profile_photo_ref=payload.profile_photo_ref,
            address_line1=payload.address_line1,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            postal_code=payload.postal_code,
            emergency_contact_name=payload.emergency_contact_name,
            emergency_contact_phone=payload.emergency_contact_phone,
            emergency_contact_relation=payload.emergency_contact_relation,
            blood_group=payload.blood_group,
            marital_status=payload.marital_status,
            work_location=payload.work_location,
            probation_period_months=payload.probation_period_months,
            confirmation_date=payload.confirmation_date,
            current_address_line1=payload.current_address_line1,
            permanent_address_line1=payload.permanent_address_line1,
        )
    )
    if isinstance(uow, SqlAlchemyUnitOfWork):
        from drp.core.logging import get_logger
        from drp.modules.employees.application.services.onboarding_service import (
            provision_employee_onboarding,
        )

        try:
            await provision_employee_onboarding(
                uow.session,
                employee=employee,
                created_by=UUID(principal.user_id),
                send_notifications=True,
            )
            await uow.commit()
        except Exception as exc:
            get_logger("drp.employees.onboarding").warning(
                "Onboarding provisioning skipped for employee_id=%s (%s)",
                employee.id,
                type(exc).__name__,
            )
    return ApiResponse(data=EmployeeResponse.model_validate(employee))


@employees_router.get(
    "/{employee_id}",
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:read"))],
)
async def get_employee(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    use_case: GetEmployeeUseCase = Depends(get_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    employee = await use_case.execute(employee_id)
    _assert_employee_scope(employee, principal, branch_ctx)
    return ApiResponse(data=EmployeeResponse.model_validate(employee))


@employees_router.patch(
    "/{employee_id}",
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:update"))],
)
async def update_employee(
    employee_id: UUID,
    payload: UpdateEmployeeRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    use_case: UpdateEmployeeUseCase = Depends(update_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    existing = await get_uc.execute(employee_id)
    _assert_employee_scope(existing, principal, branch_ctx)
    if (
        payload.primary_branch_id is not None
        and not branch_ctx.can_access_branch(payload.primary_branch_id)
    ):
        raise ForbiddenError("Cannot move employee to an unauthorized branch.")
    employee = await use_case.execute(
        employee_id,
        UpdateEmployeeCommand(
            first_name=payload.first_name,
            middle_name=payload.middle_name,
            last_name=payload.last_name,
            work_email=str(payload.work_email) if payload.work_email else None,
            personal_email=str(payload.personal_email) if payload.personal_email else None,
            phone=payload.phone,
            alternate_phone=payload.alternate_phone,
            date_of_birth=payload.date_of_birth,
            gender=payload.gender,
            employment_type=payload.employment_type,
            primary_branch_id=payload.primary_branch_id,
            department_id=payload.department_id,
            clear_department=payload.clear_department,
            designation_id=payload.designation_id,
            clear_designation=payload.clear_designation,
            manager_id=payload.manager_id,
            clear_manager=payload.clear_manager,
            profile_photo_ref=payload.profile_photo_ref,
            address_line1=payload.address_line1,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            postal_code=payload.postal_code,
            emergency_contact_name=payload.emergency_contact_name,
            emergency_contact_phone=payload.emergency_contact_phone,
            emergency_contact_relation=payload.emergency_contact_relation,
            blood_group=payload.blood_group,
            marital_status=payload.marital_status,
            work_location=payload.work_location,
            probation_period_months=payload.probation_period_months,
            confirmation_date=payload.confirmation_date,
            current_address_line1=payload.current_address_line1,
            permanent_address_line1=payload.permanent_address_line1,
        ),
    )
    return ApiResponse(data=EmployeeResponse.model_validate(employee))


@employees_router.post(
    "/{employee_id}/deactivate",
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:manage"))],
)
async def deactivate_employee(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    use_case: DeactivateEmployeeUseCase = Depends(deactivate_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    existing = await get_uc.execute(employee_id)
    _assert_employee_scope(existing, principal, branch_ctx)
    employee = await use_case.execute(employee_id)
    return ApiResponse(data=EmployeeResponse.model_validate(employee))


@employees_router.post(
    "/{employee_id}/reactivate",
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:manage"))],
)
async def reactivate_employee(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    use_case: ReactivateEmployeeUseCase = Depends(reactivate_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    existing = await get_uc.execute(employee_id)
    _assert_employee_scope(existing, principal, branch_ctx)
    employee = await use_case.execute(employee_id)
    return ApiResponse(data=EmployeeResponse.model_validate(employee))


@employees_router.post(
    "/{employee_id}/terminate",
    response_model=ApiResponse[EmployeeResponse],
    dependencies=[Depends(require_permissions("employees:manage"))],
)
async def terminate_employee(
    employee_id: UUID,
    payload: TerminateEmployeeRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    get_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    use_case: TerminateEmployeeUseCase = Depends(terminate_employee_uc),
) -> ApiResponse[EmployeeResponse]:
    existing = await get_uc.execute(employee_id)
    _assert_employee_scope(existing, principal, branch_ctx)
    employee = await use_case.execute(
        employee_id,
        TerminateEmployeeCommand(
            termination_date=payload.termination_date,
            termination_reason=payload.termination_reason,
        ),
    )
    return ApiResponse(data=EmployeeResponse.model_validate(employee))
