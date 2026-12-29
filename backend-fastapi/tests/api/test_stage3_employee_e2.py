"""Stage 3 (E2) Employee Management backend & security tests.

Uses in-memory repositories and a temporary private storage directory.
Never connects to production or test PostgreSQL databases.
"""

from __future__ import annotations

import asyncio
from datetime import UTC, date, datetime
from pathlib import Path
from uuid import UUID, uuid4

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from drp.core.config import settings
from drp.core.security import PasswordService
from drp.core.sensitive_data import decrypt_sensitive_value
from drp.main import app
from drp.modules.access_control.domain.entities.rbac import (
    RoleScopeType,
    UserBranchAccess,
    UserRoleAssignment,
)
from drp.modules.access_control.infrastructure.repositories.rbac_repository import (
    InMemoryAccessControlRepository,
)
from drp.modules.access_control.infrastructure.seed.rbac_seed import seed_rbac_data
from drp.modules.audit.application.services.audit_service import AuditService
from drp.modules.audit.infrastructure.repositories.audit_repository import (
    InMemoryAuditRepository,
)
from drp.modules.auth.domain.auth_user import AuthUser
from drp.modules.auth.infrastructure.repositories.auth_repository import (
    InMemoryAuthRepository,
)
from drp.modules.auth.presentation.dependencies import (
    get_auth_emp_repository,
    get_auth_org_repository,
    get_auth_rbac_repository,
    get_auth_repository,
    get_auth_uow,
)
from drp.modules.employees.domain.entities.employee import EmploymentStatus
from drp.modules.employees.infrastructure.repositories.employee_extended_repository import (
    InMemoryEmployeeExtendedRepository,
)
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.employees.presentation.dependencies import (
    get_employee_audit_service,
    get_employee_org_repository,
    get_employee_repository,
    get_employee_uow,
)
from drp.modules.employees.presentation.extended_routes import (
    get_document_storage,
    get_employee_ext_repo,
)
from drp.modules.organization.application.dto.organization_dto import (
    CreateBranchCommand,
)
from drp.modules.organization.application.use_cases.branch_use_cases import (
    CreateBranchUseCase,
)
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware.rate_limit import _default_backend
from drp.shared.storage.document_storage import LocalPrivateDocumentStorage

client = TestClient(app)


def _login(email: str, password: str) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def e2_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    fernet_key = Fernet.generate_key().decode("ascii")
    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", fernet_key)

    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    ext_repo = InMemoryEmployeeExtendedRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    audit_repo = InMemoryAuditRepository()
    storage = LocalPrivateDocumentStorage(tmp_path / "private_uploads")

    company, ho_branch, _created = asyncio.run(
        BootstrapOrganizationUseCase(repository=org_repo).execute()
    )
    other_branch = asyncio.run(
        CreateBranchUseCase(repository=org_repo).execute(
            CreateBranchCommand(
                name="Noida Branch",
                code="NOIDA",
                city="Noida",
                state="Uttar Pradesh",
                country="India",
            )
        )
    )
    asyncio.run(
        seed_rbac_data(
            rbac_repo,
            auth_repo,
            InMemoryUnitOfWork(),
            admin_email="admin@drpits.com",
            admin_password="AdminStrong#2026",
            org_repo=org_repo,
        )
    )

    # Create a branch-scoped HR manager restricted to HO branch only
    hr_role = asyncio.run(rbac_repo.get_role_by_code("hr_manager"))
    assert hr_role is not None
    hr_user = AuthUser.create(
        email="hr.ho@drpits.com",
        password_hash=PasswordService.hash_password("HrStrong#2026"),
        is_company_admin=False,
    )
    asyncio.run(auth_repo.save_user(hr_user))
    asyncio.run(
        rbac_repo.replace_user_roles(
            hr_user.id,
            [
                UserRoleAssignment(
                    id=uuid4(),
                    user_id=hr_user.id,
                    role_id=hr_role.id,
                    scope_type=RoleScopeType.BRANCH,
                    scope_id=ho_branch.id,
                    created_at=datetime.now(UTC),
                )
            ],
        )
    )
    asyncio.run(
        rbac_repo.replace_user_branch_access(
            hr_user.id,
            [
                UserBranchAccess(
                    id=uuid4(),
                    user_id=hr_user.id,
                    branch_id=ho_branch.id,
                    is_default=True,
                    can_manage=True,
                    created_at=datetime.now(UTC),
                )
            ],
        )
    )

    # Create a restricted staff user (employee role) on HO branch
    staff_role = asyncio.run(rbac_repo.get_role_by_code("employee"))
    assert staff_role is not None
    staff_user = AuthUser.create(
        email="staff.ho@drpits.com",
        password_hash=PasswordService.hash_password("StaffStrong#2026"),
        is_company_admin=False,
    )
    asyncio.run(auth_repo.save_user(staff_user))
    asyncio.run(
        rbac_repo.replace_user_roles(
            staff_user.id,
            [
                UserRoleAssignment(
                    id=uuid4(),
                    user_id=staff_user.id,
                    role_id=staff_role.id,
                    scope_type=RoleScopeType.BRANCH,
                    scope_id=ho_branch.id,
                    created_at=datetime.now(UTC),
                )
            ],
        )
    )
    asyncio.run(
        rbac_repo.replace_user_branch_access(
            staff_user.id,
            [
                UserBranchAccess(
                    id=uuid4(),
                    user_id=staff_user.id,
                    branch_id=ho_branch.id,
                    is_default=True,
                    can_manage=False,
                    created_at=datetime.now(UTC),
                )
            ],
        )
    )

    prev = app.dependency_overrides.copy()
    app.dependency_overrides[get_auth_org_repository] = lambda: org_repo
    app.dependency_overrides[get_auth_emp_repository] = lambda: emp_repo
    app.dependency_overrides[get_auth_repository] = lambda: auth_repo
    app.dependency_overrides[get_auth_rbac_repository] = lambda: rbac_repo
    app.dependency_overrides[get_auth_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_employee_repository] = lambda: emp_repo
    app.dependency_overrides[get_employee_org_repository] = lambda: org_repo
    app.dependency_overrides[get_employee_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_employee_audit_service] = lambda: AuditService(audit_repo)
    app.dependency_overrides[get_employee_ext_repo] = lambda: ext_repo
    app.dependency_overrides[get_document_storage] = lambda: storage

    try:
        yield {
            "ho_branch_id": str(ho_branch.id),
            "other_branch_id": str(other_branch.id),
            "ext_repo": ext_repo,
            "rbac_repo": rbac_repo,
            "storage": storage,
            "storage_root": tmp_path / "private_uploads",
        }
    finally:
        app.dependency_overrides = prev


def _create_employee(headers: dict[str, str], branch_id: str, **extra) -> dict:
    payload = {
        "first_name": "Aarav",
        "last_name": "Sharma",
        "phone": "9876543210",
        "joining_date": "2026-01-15",
        "primary_branch_id": branch_id,
        **extra,
    }
    resp = client.post("/api/v1/employees", json=payload, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


def test_extended_employment_status_values():
    expected = {"probation", "confirmed", "notice_period", "resigned"}
    actual = {s.value for s in EmploymentStatus}
    assert expected.issubset(actual)


def test_rbac_seed_includes_e2_permissions(e2_env):
    rbac_repo = e2_env["rbac_repo"]
    expected_new = {
        "employees:sensitive_read",
        "employees:sensitive_manage",
        "employees:documents_read",
        "employees:documents_manage",
        "employees:history_read",
        "employees:export",
        "employees:login_manage",
    }
    all_perms = asyncio.run(rbac_repo.list_permissions())
    assert expected_new.issubset({p.code for p in all_perms})

    hr_role = asyncio.run(rbac_repo.get_role_by_code("hr_manager"))
    bm_role = asyncio.run(rbac_repo.get_role_by_code("branch_manager"))
    assert hr_role is not None and bm_role is not None
    hr_perms = {p.code for p in asyncio.run(rbac_repo.get_role_permissions(hr_role.id))}
    bm_perms = {p.code for p in asyncio.run(rbac_repo.get_role_permissions(bm_role.id))}
    assert expected_new.issubset(hr_perms)
    assert {"employees:documents_read", "employees:history_read"}.issubset(bm_perms)


def test_employee_extended_master_fields_and_backward_compat(e2_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    # Backward-compatible create without E2 fields
    basic = _create_employee(admin, e2_env["ho_branch_id"])
    assert basic["blood_group"] is None
    assert basic["probation_period_months"] is None

    # Create with all 7 E2 extended fields
    extended = _create_employee(
        admin,
        e2_env["ho_branch_id"],
        blood_group="O+",
        marital_status="Single",
        work_location="Lucknow HQ",
        probation_period_months=6,
        confirmation_date="2026-07-15",
        current_address_line1="123 Gomti Nagar",
        permanent_address_line1="45 Hazratganj",
    )
    assert extended["blood_group"] == "O+"
    assert extended["marital_status"] == "Single"
    assert extended["work_location"] == "Lucknow HQ"
    assert extended["probation_period_months"] == 6
    assert extended["confirmation_date"] == "2026-07-15"
    assert extended["current_address_line1"] == "123 Gomti Nagar"
    assert extended["permanent_address_line1"] == "45 Hazratganj"

    # PATCH extended fields
    patched = client.patch(
        f"/api/v1/employees/{extended['id']}",
        json={"work_location": "Remote", "probation_period_months": 3},
        headers=admin,
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["data"]["work_location"] == "Remote"
    assert patched.json()["data"]["probation_period_months"] == 3

    # Confirmation date before joining date rejected
    bad = client.post(
        "/api/v1/employees",
        json={
            "first_name": "Bad",
            "last_name": "Date",
            "phone": "9876543211",
            "joining_date": "2026-06-01",
            "confirmation_date": "2026-05-01",
            "primary_branch_id": e2_env["ho_branch_id"],
        },
        headers=admin,
    )
    assert bad.status_code in (400, 422)


def test_identity_encryption_masking_rbac_and_fail_closed(
    e2_env, monkeypatch: pytest.MonkeyPatch
):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    hr_ho = _login("hr.ho@drpits.com", "HrStrong#2026")
    staff = _login("staff.ho@drpits.com", "StaffStrong#2026")

    ho_emp = _create_employee(admin, e2_env["ho_branch_id"])
    noida_emp = _create_employee(admin, e2_env["other_branch_id"])

    aadhaar_raw = "123456789012"
    pan_raw = "ABCDE1234F"

    put = client.put(
        f"/api/v1/employees/{ho_emp['id']}/identity",
        json={"aadhaar_number": aadhaar_raw, "pan_number": pan_raw},
        headers=hr_ho,
    )
    assert put.status_code == 200, put.text
    data = put.json()["data"]
    assert data["aadhaar_masked"] == "XXXX-XXXX-9012"
    assert data["pan_masked"] == "XXXXX1234F"
    assert aadhaar_raw not in put.text
    assert pan_raw not in put.text
    assert "encrypted" not in put.text.lower()

    # Verify stored ciphertext decrypts correctly and is not plaintext
    stored = asyncio.run(e2_env["ext_repo"].get_identity(UUID(ho_emp["id"])))
    assert stored is not None
    assert stored.aadhaar_encrypted and stored.aadhaar_encrypted != aadhaar_raw
    assert decrypt_sensitive_value(stored.aadhaar_encrypted) == aadhaar_raw
    assert stored.pan_encrypted and stored.pan_encrypted != pan_raw
    assert decrypt_sensitive_value(stored.pan_encrypted) == pan_raw

    # GET returns masked only
    got = client.get(f"/api/v1/employees/{ho_emp['id']}/identity", headers=admin)
    assert got.status_code == 200
    assert got.json()["data"]["aadhaar_masked"] == "XXXX-XXXX-9012"
    assert aadhaar_raw not in got.text

    # Staff cannot read or manage sensitive identity
    assert (
        client.get(f"/api/v1/employees/{ho_emp['id']}/identity", headers=staff).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/v1/employees/{ho_emp['id']}/identity",
            json={"pan_number": pan_raw},
            headers=staff,
        ).status_code
        == 403
    )

    # Branch-scoped HR manager cannot access Noida employee identity
    assert (
        client.get(
            f"/api/v1/employees/{noida_emp['id']}/identity", headers=hr_ho
        ).status_code
        == 403
    )

    # Fail closed (503) when FIELD_ENCRYPTION_KEY is missing
    monkeypatch.delenv("FIELD_ENCRYPTION_KEY", raising=False)
    monkeypatch.setattr(settings, "field_encryption_key", "")
    fail = client.put(
        f"/api/v1/employees/{ho_emp['id']}/identity",
        json={"aadhaar_number": "999988887777"},
        headers=admin,
    )
    assert fail.status_code == 503


def test_bank_accounts_encryption_ifsc_and_primary_switching(e2_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    staff = _login("staff.ho@drpits.com", "StaffStrong#2026")
    emp = _create_employee(admin, e2_env["ho_branch_id"])

    # Invalid IFSC rejected
    bad_ifsc = client.post(
        f"/api/v1/employees/{emp['id']}/bank-accounts",
        json={
            "account_holder_name": "Aarav Sharma",
            "bank_name": "HDFC Bank",
            "account_number": "12345678901234",
            "ifsc_code": "INVALID1234",
            "is_primary": True,
        },
        headers=admin,
    )
    assert bad_ifsc.status_code in (400, 422)

    acc1 = client.post(
        f"/api/v1/employees/{emp['id']}/bank-accounts",
        json={
            "account_holder_name": "Aarav Sharma",
            "bank_name": "HDFC Bank",
            "account_number": "12345678901234",
            "ifsc_code": "HDFC0001234",
            "is_primary": True,
        },
        headers=admin,
    )
    assert acc1.status_code == 201, acc1.text
    assert "12345678901234" not in acc1.text
    assert acc1.json()["data"]["account_number_masked"].endswith("1234")
    assert acc1.json()["data"]["is_primary"] is True

    acc2 = client.post(
        f"/api/v1/employees/{emp['id']}/bank-accounts",
        json={
            "account_holder_name": "Aarav Sharma",
            "bank_name": "ICICI Bank",
            "account_number": "98765432109876",
            "ifsc_code": "ICIC0005678",
            "is_primary": True,
        },
        headers=admin,
    )
    assert acc2.status_code == 201, acc2.text

    listed = client.get(f"/api/v1/employees/{emp['id']}/bank-accounts", headers=admin)
    assert listed.status_code == 200
    rows = listed.json()["data"]
    assert len(rows) == 2
    primaries = [r for r in rows if r["is_primary"]]
    assert len(primaries) == 1
    assert primaries[0]["bank_name"] == "ICICI Bank"

    # Encrypted at rest
    stored_list = asyncio.run(e2_env["ext_repo"].list_bank_accounts(UUID(emp["id"])))
    assert all(
        decrypt_sensitive_value(a.account_number_encrypted)
        in {"12345678901234", "98765432109876"}
        for a in stored_list
    )

    assert (
        client.get(
            f"/api/v1/employees/{emp['id']}/bank-accounts", headers=staff
        ).status_code
        == 403
    )


def test_private_documents_upload_download_validation_and_cleanup(e2_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    hr_ho = _login("hr.ho@drpits.com", "HrStrong#2026")
    staff = _login("staff.ho@drpits.com", "StaffStrong#2026")

    ho_emp = _create_employee(admin, e2_env["ho_branch_id"])
    noida_emp = _create_employee(admin, e2_env["other_branch_id"])

    pdf_bytes = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
    upload = client.post(
        f"/api/v1/employees/{ho_emp['id']}/documents",
        data={"document_type": "identity"},
        files={"file": ("id_card.pdf", pdf_bytes, "application/pdf")},
        headers=hr_ho,
    )
    assert upload.status_code == 201, upload.text
    doc = upload.json()["data"]
    assert doc["mime_type"] == "application/pdf"
    assert doc["size_bytes"] == len(pdf_bytes)
    assert "storage_key" not in doc

    listed = client.get(f"/api/v1/employees/{ho_emp['id']}/documents", headers=admin)
    assert listed.status_code == 200
    assert len(listed.json()["data"]) == 1

    dl = client.get(
        f"/api/v1/employees/{ho_emp['id']}/documents/{doc['id']}/download",
        headers=hr_ho,
    )
    assert dl.status_code == 200
    assert dl.content == pdf_bytes
    assert "attachment" in dl.headers.get("content-disposition", "")
    assert dl.headers.get("x-content-type-options") == "nosniff"

    # Spoofed MIME / invalid magic bytes rejected
    spoof = client.post(
        f"/api/v1/employees/{ho_emp['id']}/documents",
        data={"document_type": "identity"},
        files={"file": ("evil.pdf", b"not actually a pdf!", "application/pdf")},
        headers=admin,
    )
    assert spoof.status_code in (400, 422)

    # Oversized (>5 MB) rejected
    big = client.post(
        f"/api/v1/employees/{ho_emp['id']}/documents",
        data={"document_type": "identity"},
        files={"file": ("big.pdf", b"%PDF-" + b"0" * (5 * 1024 * 1024 + 10), "application/pdf")},
        headers=admin,
    )
    assert big.status_code in (400, 413, 422)

    # RBAC & branch isolation
    assert (
        client.get(f"/api/v1/employees/{ho_emp['id']}/documents", headers=staff).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/employees/{noida_emp['id']}/documents", headers=hr_ho
        ).status_code
        == 403
    )

    # Cleanup on simulated DB failure
    before_files = list(e2_env["storage_root"].rglob("*"))

    async def _boom(_doc):
        raise RuntimeError("simulated DB failure")

    ext_repo = e2_env["ext_repo"]
    orig_save = ext_repo.save_document
    ext_repo.save_document = _boom
    try:
        with pytest.raises(RuntimeError, match="simulated DB failure"):
            client.post(
                f"/api/v1/employees/{ho_emp['id']}/documents",
                data={"document_type": "identity"},
                files={"file": ("cleanup.pdf", pdf_bytes, "application/pdf")},
                headers=admin,
            )
    finally:
        ext_repo.save_document = orig_save

    after_files = list(e2_env["storage_root"].rglob("*"))
    assert len([p for p in after_files if p.is_file()]) == len(
        [p for p in before_files if p.is_file()]
    )


def test_employment_history_append_only_and_rbac(e2_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    hr_ho = _login("hr.ho@drpits.com", "HrStrong#2026")
    staff = _login("staff.ho@drpits.com", "StaffStrong#2026")

    ho_emp = _create_employee(admin, e2_env["ho_branch_id"])
    noida_emp = _create_employee(admin, e2_env["other_branch_id"])

    create = client.post(
        f"/api/v1/employees/{ho_emp['id']}/history",
        json={
            "event_type": "probation_confirmed",
            "previous_data": {"employment_status": "probation"},
            "new_data": {"employment_status": "confirmed"},
            "effective_date": date(2026, 7, 15).isoformat(),
            "reason": "Completed 6-month probation satisfactorily",
        },
        headers=hr_ho,
    )
    assert create.status_code == 201, create.text
    assert create.json()["data"]["event_type"] == "probation_confirmed"

    listed = client.get(f"/api/v1/employees/{ho_emp['id']}/history", headers=admin)
    assert listed.status_code == 200
    assert len(listed.json()["data"]) == 1

    # Staff & cross-branch denied
    assert (
        client.get(f"/api/v1/employees/{ho_emp['id']}/history", headers=staff).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/employees/{noida_emp['id']}/history", headers=hr_ho
        ).status_code
        == 403
    )
