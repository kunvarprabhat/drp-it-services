"""E2 API routes: masked identity, bank accounts, private documents, and history."""

from __future__ import annotations

import contextlib
from dataclasses import replace
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile, status
from pydantic import BaseModel, ConfigDict, Field

from drp.core.config import settings
from drp.core.exceptions import AppError, DomainError, ForbiddenError, NotFoundError
from drp.core.sensitive_data import (
    encrypt_sensitive_value,
    mask_aadhaar,
    mask_bank_account,
    mask_pan,
    validate_ifsc,
)
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.auth.domain.interfaces.auth_repository import AuthRepository
from drp.modules.auth.presentation.dependencies import (
    get_auth_repository,
    get_current_principal,
    require_branch_access,
    require_permissions,
)
from drp.modules.employees.application.use_cases.employee_use_cases import (
    GetEmployeeUseCase,
)
from drp.modules.employees.domain.entities.employee_extended import (
    DocumentCategory,
    EmployeeBankAccount,
    EmployeeDocument,
    EmployeeEmploymentHistory,
    EmployeeIdentity,
)
from drp.modules.employees.domain.interfaces.employee_repository import EmployeeRepository
from drp.modules.employees.infrastructure.repositories.employee_extended_repository import (
    InMemoryEmployeeExtendedRepository,
    SqlAlchemyEmployeeExtendedRepository,
)
from drp.modules.employees.presentation.dependencies import (
    get_employee_audit_service,
    get_employee_repository,
    get_employee_uc,
    get_employee_uow,
)
from drp.modules.employees.presentation.routes import _assert_employee_scope
from drp.modules.organization.domain.branch_context import BranchContext
from drp.shared.database.uow import SqlAlchemyUnitOfWork, UnitOfWork
from drp.shared.permissions.rbac import AuthPrincipal
from drp.shared.responses.api_response import ApiResponse
from drp.shared.storage.document_storage import (
    DocumentStorageBackend,
    LocalPrivateDocumentStorage,
    StorageNotConfiguredError,
    SupabasePrivateStorageBackend,
)

_in_memory_ext_repo = InMemoryEmployeeExtendedRepository()
_default_local_storage: DocumentStorageBackend = LocalPrivateDocumentStorage(
    Path("private_uploads").resolve()
)


def get_employee_ext_repo(uow: UnitOfWork = Depends(get_employee_uow)):
    if isinstance(uow, SqlAlchemyUnitOfWork):
        return SqlAlchemyEmployeeExtendedRepository(uow.session)
    if settings.is_production:
        raise AppError(
            "Database connection is not configured for production.",
            details={"code": "DATABASE_UNAVAILABLE"},
        )
    return _in_memory_ext_repo


def get_document_storage() -> DocumentStorageBackend:
    """Resolve persistent private storage in production; never fall back to local disk."""
    if settings.is_supabase_storage_configured:
        return SupabasePrivateStorageBackend(
            supabase_url=settings.supabase_url,
            service_role_key=settings.supabase_service_role_key,
            bucket=settings.supabase_storage_bucket,
        )
    if settings.is_production or settings.is_serverless:
        raise StorageNotConfiguredError(
            "Private employee document storage is not configured for production."
        )
    return _default_local_storage


# --- Schemas (masked values only — NEVER expose ciphertext) ---


class IdentityUpsertRequest(BaseModel):
    aadhaar_number: str | None = Field(default=None, max_length=20)
    pan_number: str | None = Field(default=None, max_length=16)


class IdentityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    employee_id: UUID
    aadhaar_masked: str | None
    pan_masked: str | None
    verified_at: datetime | None
    updated_at: datetime


class BankAccountCreateRequest(BaseModel):
    account_holder_name: str = Field(..., min_length=2, max_length=120)
    bank_name: str = Field(..., min_length=2, max_length=120)
    account_number: str = Field(..., min_length=6, max_length=32)
    ifsc_code: str = Field(..., min_length=11, max_length=16)
    bank_branch: str | None = Field(default=None, max_length=120)
    is_primary: bool = True


class BankAccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    employee_id: UUID
    account_holder_name: str
    bank_name: str
    account_number_masked: str
    ifsc_code: str
    bank_branch: str | None
    is_primary: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DocumentMetadataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    employee_id: UUID
    document_type: str
    original_filename: str
    mime_type: str
    size_bytes: int
    sha256_checksum: str
    is_archived: bool
    created_at: datetime
    created_by: UUID | None


class EmploymentHistoryCreateRequest(BaseModel):
    event_type: str = Field(..., min_length=2, max_length=48)
    previous_data: dict[str, Any] | None = None
    new_data: dict[str, Any] | None = None
    effective_date: date
    reason: str | None = Field(default=None, max_length=1000)


class EmploymentHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    employee_id: UUID
    event_type: str
    previous_data: dict[str, Any] | None
    new_data: dict[str, Any] | None
    effective_date: date
    reason: str | None
    changed_by: UUID | None
    created_at: datetime


employees_extended_router = APIRouter(
    prefix="/employees/{employee_id}",
    tags=["Employees Extended (E2)"],
    dependencies=[Depends(get_current_principal)],
)


# --- Identity ---


@employees_extended_router.get(
    "/identity",
    response_model=ApiResponse[IdentityResponse | None],
    dependencies=[Depends(require_permissions("employees:sensitive_read"))],
)
async def get_employee_identity(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
) -> ApiResponse[IdentityResponse | None]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    identity = await ext_repo.get_identity(employee_id)
    if identity is None:
        return ApiResponse(data=None)
    return ApiResponse(data=IdentityResponse.model_validate(identity))


@employees_extended_router.put(
    "/identity",
    response_model=ApiResponse[IdentityResponse],
    dependencies=[Depends(require_permissions("employees:sensitive_manage"))],
)
async def upsert_employee_identity(
    employee_id: UUID,
    payload: IdentityUpsertRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[IdentityResponse]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)

    aadhaar_masked = None
    aadhaar_encrypted = None
    if payload.aadhaar_number is not None:
        aadhaar_masked = mask_aadhaar(payload.aadhaar_number)
        aadhaar_encrypted = encrypt_sensitive_value(payload.aadhaar_number.strip())

    pan_masked = None
    pan_encrypted = None
    if payload.pan_number is not None:
        pan_masked = mask_pan(payload.pan_number)
        pan_encrypted = encrypt_sensitive_value(payload.pan_number.strip().upper())

    now = datetime.now(UTC)
    existing = await ext_repo.get_identity(employee_id)
    async with uow:
        saved = await ext_repo.upsert_identity(
            EmployeeIdentity(
                id=existing.id if existing else uuid4(),
                employee_id=employee_id,
                aadhaar_masked=aadhaar_masked if aadhaar_masked is not None else (
                    existing.aadhaar_masked if existing else None
                ),
                aadhaar_encrypted=aadhaar_encrypted if aadhaar_encrypted is not None else (
                    existing.aadhaar_encrypted if existing else None
                ),
                pan_masked=pan_masked if pan_masked is not None else (
                    existing.pan_masked if existing else None
                ),
                pan_encrypted=pan_encrypted if pan_encrypted is not None else (
                    existing.pan_encrypted if existing else None
                ),
                verified_at=existing.verified_at if existing else None,
                verified_by=existing.verified_by if existing else None,
                created_at=existing.created_at if existing else now,
                updated_at=now,
            )
        )
        await audit.record(
            action="employee.identity_updated",
            resource_type="employee_identity",
            resource_id=employee_id,
            branch_id=emp.primary_branch_id,
            after_data={"aadhaar_masked": saved.aadhaar_masked, "pan_masked": saved.pan_masked},
        )
        await uow.commit()
    return ApiResponse(data=IdentityResponse.model_validate(saved))


# --- Bank Accounts ---


@employees_extended_router.get(
    "/bank-accounts",
    response_model=ApiResponse[list[BankAccountResponse]],
    dependencies=[Depends(require_permissions("employees:sensitive_read"))],
)
async def list_employee_bank_accounts(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
) -> ApiResponse[list[BankAccountResponse]]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    accounts = await ext_repo.list_bank_accounts(employee_id)
    return ApiResponse(data=[BankAccountResponse.model_validate(a) for a in accounts])


@employees_extended_router.post(
    "/bank-accounts",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[BankAccountResponse],
    dependencies=[Depends(require_permissions("employees:sensitive_manage"))],
)
async def add_employee_bank_account(
    employee_id: UUID,
    payload: BankAccountCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[BankAccountResponse]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)

    masked = mask_bank_account(payload.account_number)
    encrypted = encrypt_sensitive_value(payload.account_number.strip())
    ifsc = validate_ifsc(payload.ifsc_code)

    now = datetime.now(UTC)
    async with uow:
        saved = await ext_repo.save_bank_account(
            EmployeeBankAccount(
                id=uuid4(),
                employee_id=employee_id,
                account_holder_name=payload.account_holder_name.strip(),
                bank_name=payload.bank_name.strip(),
                account_number_masked=masked,
                account_number_encrypted=encrypted,
                ifsc_code=ifsc,
                bank_branch=payload.bank_branch.strip() if payload.bank_branch else None,
                is_primary=payload.is_primary,
                is_active=True,
                created_at=now,
                updated_at=now,
            )
        )
        await audit.record(
            action="employee.bank_account_added",
            resource_type="employee_bank_account",
            resource_id=saved.id,
            branch_id=emp.primary_branch_id,
            after_data={
                "bank_name": saved.bank_name,
                "account_number_masked": saved.account_number_masked,
                "ifsc_code": saved.ifsc_code,
            },
        )
        await uow.commit()
    return ApiResponse(data=BankAccountResponse.model_validate(saved))


# --- Private Documents ---


@employees_extended_router.get(
    "/documents",
    response_model=ApiResponse[list[DocumentMetadataResponse]],
    dependencies=[Depends(require_permissions("employees:documents_read"))],
)
async def list_employee_documents(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
) -> ApiResponse[list[DocumentMetadataResponse]]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    docs = await ext_repo.list_documents(employee_id)
    return ApiResponse(data=[DocumentMetadataResponse.model_validate(d) for d in docs])


@employees_extended_router.post(
    "/documents",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[DocumentMetadataResponse],
    dependencies=[Depends(require_permissions("employees:documents_manage"))],
)
async def upload_employee_document(
    employee_id: UUID,
    document_type: DocumentCategory = Form(...),
    file: UploadFile = File(...),
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
    storage: DocumentStorageBackend = Depends(get_document_storage),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[DocumentMetadataResponse]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)

    content = await file.read()
    stored = await storage.save(
        employee_id=employee_id,
        filename=file.filename or "document.bin",
        mime_type=file.content_type or "application/octet-stream",
        content=content,
    )
    now = datetime.now(UTC)
    try:
        async with uow:
            saved = await ext_repo.save_document(
                EmployeeDocument(
                    id=uuid4(),
                    employee_id=employee_id,
                    document_type=document_type.value,
                    original_filename=(file.filename or "document")[:255],
                    storage_key=stored.storage_key,
                    mime_type=stored.mime_type,
                    size_bytes=stored.size_bytes,
                    sha256_checksum=stored.sha256_checksum,
                    is_archived=False,
                    created_at=now,
                    created_by=UUID(principal.user_id),
                    updated_at=now,
                )
            )
            await audit.record(
                action="employee.document_uploaded",
                resource_type="employee_document",
                resource_id=saved.id,
                branch_id=emp.primary_branch_id,
                after_data={
                    "document_type": saved.document_type,
                    "mime_type": saved.mime_type,
                    "size_bytes": saved.size_bytes,
                },
            )
            await uow.commit()
    except Exception:
        await storage.delete(stored.storage_key)
        raise

    return ApiResponse(data=DocumentMetadataResponse.model_validate(saved))


@employees_extended_router.get(
    "/documents/{doc_id}/download",
    dependencies=[Depends(require_permissions("employees:documents_read"))],
)
async def download_employee_document(
    employee_id: UUID,
    doc_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
    storage: DocumentStorageBackend = Depends(get_document_storage),
) -> Response:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    doc = await ext_repo.get_document(employee_id, doc_id)
    if doc is None:
        raise NotFoundError("Document not found.")
    data = await storage.read(doc.storage_key)
    safe_name = (
        Path(doc.original_filename).name.replace('"', "").replace("\r", "").replace("\n", "")
    )
    return Response(
        content=data,
        media_type=doc.mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


# --- Append-Only Employment History ---


@employees_extended_router.get(
    "/history",
    response_model=ApiResponse[list[EmploymentHistoryResponse]],
    dependencies=[Depends(require_permissions("employees:history_read"))],
)
async def list_employee_history(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
) -> ApiResponse[list[EmploymentHistoryResponse]]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    entries = await ext_repo.list_history(employee_id)
    return ApiResponse(data=[EmploymentHistoryResponse.model_validate(e) for e in entries])


@employees_extended_router.post(
    "/history",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[EmploymentHistoryResponse],
    dependencies=[Depends(require_permissions("employees:manage"))],
)
async def append_employee_history(
    employee_id: UUID,
    payload: EmploymentHistoryCreateRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
    branch_ctx: BranchContext = Depends(require_branch_access),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    ext_repo=Depends(get_employee_ext_repo),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[EmploymentHistoryResponse]:
    emp = await emp_uc.execute(employee_id)
    _assert_employee_scope(emp, principal, branch_ctx)
    now = datetime.now(UTC)
    async with uow:
        saved = await ext_repo.append_history(
            EmployeeEmploymentHistory(
                id=uuid4(),
                employee_id=employee_id,
                event_type=payload.event_type.strip(),
                previous_data=payload.previous_data,
                new_data=payload.new_data,
                effective_date=payload.effective_date,
                reason=payload.reason.strip() if payload.reason else None,
                changed_by=UUID(principal.user_id),
                created_at=now,
            )
        )
        await audit.record(
            action="employee.history_recorded",
            resource_type="employee_employment_history",
            resource_id=saved.id,
            branch_id=emp.primary_branch_id,
            after_data={
                "event_type": saved.event_type,
                "effective_date": str(saved.effective_date),
            },
        )
        await uow.commit()
    return ApiResponse(data=EmploymentHistoryResponse.model_validate(saved))


# --- Profile Photo ---

_ALLOWED_PHOTO_MIME_TYPES = frozenset({"image/jpeg", "image/png", "image/webp"})
_PHOTO_EXT_MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


async def _is_own_employee(
    *, principal: AuthPrincipal, employee_id: UUID, auth_repo: AuthRepository
) -> bool:
    user_row = await auth_repo.get_user_by_id(UUID(principal.user_id))
    return user_row is not None and user_row.employee_id == employee_id


@employees_extended_router.post(
    "/photo",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[dict[str, str]],
)
async def upload_employee_photo(
    employee_id: UUID,
    file: UploadFile = File(...),
    principal: AuthPrincipal = Depends(get_current_principal),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    auth_repo: AuthRepository = Depends(get_auth_repository),
    storage: DocumentStorageBackend = Depends(get_document_storage),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[dict[str, str]]:
    is_self = await _is_own_employee(
        principal=principal, employee_id=employee_id, auth_repo=auth_repo
    )
    if not is_self and not (
        principal.is_company_admin or "employees:update" in principal.permissions
    ):
        raise ForbiddenError("You do not have permission to update this profile photo.")

    emp = await emp_uc.execute(employee_id)
    mime = (file.content_type or "").strip().lower()
    if mime not in _ALLOWED_PHOTO_MIME_TYPES:
        raise DomainError("Profile photo must be a JPEG, PNG, or WEBP image.")

    content = await file.read()
    stored = await storage.save(
        employee_id=employee_id,
        filename=file.filename or "photo.png",
        mime_type=mime,
        content=content,
    )
    old_key = emp.profile_photo_ref
    updated_emp = replace(
        emp,
        profile_photo_ref=stored.storage_key,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    try:
        async with uow:
            await emp_repo.update(updated_emp)
            await audit.record(
                action="employee.photo_uploaded",
                resource_type="employee",
                resource_id=emp.id,
                branch_id=emp.primary_branch_id,
                after_data={"mime_type": stored.mime_type, "size_bytes": stored.size_bytes},
            )
            await uow.commit()
    except Exception:
        await storage.delete(stored.storage_key)
        raise

    if old_key and old_key != stored.storage_key and old_key.startswith("employees/"):
        with contextlib.suppress(Exception):
            await storage.delete(old_key)

    return ApiResponse(
        message="Profile photo updated.",
        data={"profile_photo_url": f"/employees/{emp.id}/photo"},
    )


@employees_extended_router.get("/photo")
async def get_employee_photo(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    auth_repo: AuthRepository = Depends(get_auth_repository),
    storage: DocumentStorageBackend = Depends(get_document_storage),
) -> Response:
    is_self = await _is_own_employee(
        principal=principal, employee_id=employee_id, auth_repo=auth_repo
    )
    if not is_self and not (
        principal.is_company_admin or "employees:read" in principal.permissions
    ):
        raise ForbiddenError("You do not have permission to view this profile photo.")

    emp = await emp_uc.execute(employee_id)
    if not emp.profile_photo_ref:
        raise NotFoundError("Profile photo not found.")

    data = await storage.read(emp.profile_photo_ref)
    ext = Path(emp.profile_photo_ref).suffix.lower()
    media_type = _PHOTO_EXT_MIME.get(ext, "application/octet-stream")
    return Response(
        content=data,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )


@employees_extended_router.delete(
    "/photo",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
)
async def delete_employee_photo(
    employee_id: UUID,
    principal: AuthPrincipal = Depends(get_current_principal),
    emp_uc: GetEmployeeUseCase = Depends(get_employee_uc),
    emp_repo: EmployeeRepository = Depends(get_employee_repository),
    auth_repo: AuthRepository = Depends(get_auth_repository),
    storage: DocumentStorageBackend = Depends(get_document_storage),
    uow: UnitOfWork = Depends(get_employee_uow),
    audit: AuditService = Depends(get_employee_audit_service),
) -> ApiResponse[None]:
    is_self = await _is_own_employee(
        principal=principal, employee_id=employee_id, auth_repo=auth_repo
    )
    if not is_self and not (
        principal.is_company_admin or "employees:update" in principal.permissions
    ):
        raise ForbiddenError("You do not have permission to remove this profile photo.")

    emp = await emp_uc.execute(employee_id)
    old_key = emp.profile_photo_ref
    updated_emp = replace(
        emp,
        profile_photo_ref=None,
        updated_at=datetime.now(UTC),
        updated_by=UUID(principal.user_id),
    )
    async with uow:
        await emp_repo.update(updated_emp)
        await audit.record(
            action="employee.photo_deleted",
            resource_type="employee",
            resource_id=emp.id,
            branch_id=emp.primary_branch_id,
        )
        await uow.commit()

    if old_key and old_key.startswith("employees/"):
        with contextlib.suppress(Exception):
            await storage.delete(old_key)

    return ApiResponse(message="Profile photo removed.")
