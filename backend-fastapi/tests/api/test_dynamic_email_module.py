"""Backend tests for Dynamic Email Template & Recipient Management."""

from __future__ import annotations

import asyncio
from datetime import UTC, date, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from drp.core.security import PasswordService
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
from drp.modules.emails.application.services.email_sender import MockEmailSender
from drp.modules.emails.infrastructure.repositories.email_repository import (
    InMemoryEmailRepository,
)
from drp.modules.emails.presentation.routes import (
    get_email_audit,
    get_email_repo,
    get_email_sender,
    get_email_uow,
    issue_unsubscribe_token,
)
from drp.modules.employees.domain.entities.employee import Employee
from drp.modules.employees.infrastructure.repositories.employee_repository import (
    InMemoryEmployeeRepository,
)
from drp.modules.employees.presentation.dependencies import get_employee_repository
from drp.modules.organization.application.use_cases.company_use_cases import (
    BootstrapOrganizationUseCase,
)
from drp.modules.organization.infrastructure.repositories.organization_repository import (
    InMemoryOrganizationRepository,
)
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware.rate_limit import _default_backend

client = TestClient(app)


def _login(email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['data']['access_token']}"}


@pytest.fixture
def email_env():
    _default_backend._requests.clear()  # type: ignore[attr-defined]
    org_repo = InMemoryOrganizationRepository()
    emp_repo = InMemoryEmployeeRepository()
    auth_repo = InMemoryAuthRepository()
    rbac_repo = InMemoryAccessControlRepository()
    audit_repo = InMemoryAuditRepository()
    email_repo = InMemoryEmailRepository()
    sender = MockEmailSender()

    company, ho_branch, _ = asyncio.run(
        BootstrapOrganizationUseCase(repository=org_repo).execute()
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
    emp = Employee.create(
        company_id=company.id,
        employee_code="DRP-EMP-0001",
        first_name="Priya",
        last_name="Verma",
        work_email="priya@drpits.com",
        phone="9876543210",
        joining_date=date(2026, 1, 10),
        primary_branch_id=ho_branch.id,
    )
    asyncio.run(emp_repo.save(emp))

    staff_role = asyncio.run(rbac_repo.get_role_by_code("employee"))
    assert staff_role is not None
    staff_user = AuthUser.create(
        email="staff@drpits.com",
        password_hash=PasswordService.hash_password("StaffStrong#2026"),
        is_company_admin=False,
    )
    asyncio.run(auth_repo.save_user(staff_user))
    from uuid import uuid4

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
    app.dependency_overrides[get_email_repo] = lambda: email_repo
    app.dependency_overrides[get_email_uow] = lambda: InMemoryUnitOfWork()
    app.dependency_overrides[get_email_audit] = lambda: AuditService(audit_repo)
    app.dependency_overrides[get_email_sender] = lambda: sender
    try:
        yield {"email_repo": email_repo, "sender": sender}
    finally:
        app.dependency_overrides = prev


def test_template_lifecycle_versioning_sanitization_and_test_send(email_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    staff = _login("staff@drpits.com", "StaffStrong#2026")

    # Staff denied
    assert client.get("/api/v1/email/templates", headers=staff).status_code == 403

    # Update brand settings
    brand = client.put(
        "/api/v1/email/brand-settings",
        json={
            "company_name": "DRP IT Services",
            "primary_color": "#e8533d",
            "secondary_color": "#263238",
            "background_color": "#f4f5f7",
            "default_font": "Arial, sans-serif",
            "support_email": "contactdrpits@gmail.com",
        },
        headers=admin,
    )
    assert brand.status_code == 200

    # Unknown variable rejected
    bad_var = client.post(
        "/api/v1/email/templates",
        json={
            "name": "Bad Var",
            "category": "general",
            "subject": "Hi {{secret_password_hash}}",
            "builder_content_json": [],
        },
        headers=admin,
    )
    assert bad_var.status_code == 422

    # Unsafe javascript: URL rejected
    bad_url = client.post(
        "/api/v1/email/templates",
        json={
            "name": "Bad URL",
            "category": "general",
            "subject": "Click",
            "builder_content_json": [
                {"type": "button", "label": "Go", "url": "javascript:alert(1)"}
            ],
        },
        headers=admin,
    )
    assert bad_url.status_code == 422

    # Create valid template with custom HTML containing script tag (must be stripped)
    created = client.post(
        "/api/v1/email/templates",
        json={
            "name": "Welcome Mail",
            "category": "welcome",
            "subject": "Welcome {{recipient_name}}",
            "builder_content_json": [
                {"type": "header", "content": "{{company_name}}"},
                {"type": "heading", "content": "Hello {{recipient_name}}"},
                {"type": "custom_html", "content": "<b>Safe</b><script>alert(1)</script>"},
                {"type": "button", "label": "Login", "url": "{{login_url}}"},
            ],
        },
        headers=admin,
    )
    assert created.status_code == 201, created.text
    tpl = created.json()["data"]
    assert "<script>" not in tpl["rendered_html"]

    # Publish v1
    pub1 = client.post(f"/api/v1/email/templates/{tpl['id']}/publish", headers=admin)
    assert pub1.status_code == 200
    assert pub1.json()["data"]["current_version"] == 1
    v1_subject = pub1.json()["data"]["published_subject"]

    # Edit draft subject — published_subject must remain unchanged
    edited = client.patch(
        f"/api/v1/email/templates/{tpl['id']}",
        json={"subject": "Updated Draft {{recipient_name}}"},
        headers=admin,
    )
    assert edited.status_code == 200
    assert edited.json()["data"]["published_subject"] == v1_subject

    # Preview escapes HTML in dynamic context
    prev = client.post(
        f"/api/v1/email/templates/{tpl['id']}/preview",
        json={"context": {"recipient_name": "<img src=x onerror=alert(1)>"}},
        headers=admin,
    )
    assert prev.status_code == 200
    assert "<img src=x" not in prev.json()["data"]["html"]
    assert "&lt;img src=x" in prev.json()["data"]["html"]

    # Publish v2 & restore v1 (creates v3)
    pub2 = client.post(f"/api/v1/email/templates/{tpl['id']}/publish", headers=admin)
    assert pub2.json()["data"]["current_version"] == 2
    versions = client.get(
        f"/api/v1/email/templates/{tpl['id']}/versions", headers=admin
    ).json()["data"]
    v1_id = next(v["id"] for v in versions if v["version_number"] == 1)
    restored = client.post(
        f"/api/v1/email/templates/{tpl['id']}/versions/{v1_id}/restore", headers=admin
    )
    assert restored.status_code == 200
    assert restored.json()["data"]["current_version"] == 3
    assert restored.json()["data"]["published_subject"] == v1_subject

    # Mocked test send
    ts = client.post(
        f"/api/v1/email/templates/{tpl['id']}/test-send",
        json={"recipient_email": "qa@example.com"},
        headers=admin,
    )
    assert ts.status_code == 200
    assert len(email_env["sender"].sent) == 1
    assert email_env["sender"].sent[0]["to_email"] == "qa@example.com"


def test_recipients_internal_csv_groups_segments_consent_and_unsubscribe(email_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    staff = _login("staff@drpits.com", "StaffStrong#2026")
    assert client.get("/api/v1/email/recipients", headers=staff).status_code == 403

    # Internal ERP recipients reuse EmployeeRepository without duplicating
    internal = client.get("/api/v1/email/recipients/internal", headers=admin)
    assert internal.status_code == 200
    assert internal.json()["data"]["items"][0]["email"] == "priya@drpits.com"

    # CSV import with valid, duplicate, invalid & formula-injection cell
    csv_bytes = (
        b"first_name,last_name,email,company_name\n"
        b"Alice,Smith,alice@example.com,=SUM(1+1)\n"
        b"AliceDup,Smith,ALICE@example.com,Acme\n"
        b"Bad,Email,not-an-email,Acme\n"
    )
    imp = client.post(
        "/api/v1/email/recipients/import",
        files={"file": ("contacts.csv", csv_bytes, "text/csv")},
        headers=admin,
    )
    assert imp.status_code == 200, imp.text
    summary = imp.json()["data"]
    assert summary["imported_rows"] == 1
    assert summary["duplicate_rows"] == 1
    assert summary["failed_rows"] == 1

    # Export neutralizes formula injection
    exp = client.get("/api/v1/email/recipients/export", headers=admin)
    assert exp.status_code == 200
    assert "'=SUM(1+1)" in exp.text

    contacts = client.get("/api/v1/email/recipients", headers=admin).json()["data"]["items"]
    cid = contacts[0]["id"]

    # Group + tag + segment estimate
    grp = client.post("/api/v1/email/groups", json={"name": "VIP Clients"}, headers=admin)
    assert grp.status_code == 201
    gid = grp.json()["data"]["id"]
    client.post(
        f"/api/v1/email/groups/{gid}/members", json={"contact_ids": [cid]}, headers=admin
    )

    est = client.post(
        "/api/v1/email/segments/estimate", json={"filters": {"group_id": gid}}, headers=admin
    )
    assert est.status_code == 200
    assert est.json()["data"]["estimated_count"] == 1

    # Unknown segment filter rejected
    bad_seg = client.post(
        "/api/v1/email/segments/estimate",
        json={"filters": {"raw_sql": "DROP TABLE users"}},
        headers=admin,
    )
    assert bad_seg.status_code == 422

    # Imported contact has NO marketing consent -> excluded from marketing preview
    prev = client.post(
        "/api/v1/email/compose/preview-recipients",
        json={"contact_ids": [cid], "is_marketing": True},
        headers=admin,
    )
    assert prev.json()["data"]["excluded_consent"] == 1
    assert prev.json()["data"]["eligible"] == 0

    # Grant consent -> eligible
    client.put(
        f"/api/v1/email/recipients/{cid}/consent",
        json={"marketing_consent_status": "subscribed"},
        headers=admin,
    )
    prev2 = client.post(
        "/api/v1/email/compose/preview-recipients",
        json={"contact_ids": [cid], "is_marketing": True},
        headers=admin,
    )
    assert prev2.json()["data"]["eligible"] == 1

    # Public unsubscribe via unpredictable hashed token (no auth required)
    raw_tok, tok_entity = issue_unsubscribe_token(UUID(cid))
    asyncio.run(email_env["email_repo"].save_unsubscribe_token(tok_entity))
    unsub = client.post("/api/v1/email/public/unsubscribe", json={"token": raw_tok})
    assert unsub.status_code == 200
    assert unsub.json()["data"]["unsubscribed"] is True

    # Suppressed after unsubscribe
    prev3 = client.post(
        "/api/v1/email/compose/preview-recipients",
        json={"contact_ids": [cid], "is_marketing": True},
        headers=admin,
    )
    assert prev3.json()["data"]["suppressed"] == 1
    assert prev3.json()["data"]["eligible"] == 0


def test_providers_encryption_idempotent_delivery_and_dashboard(
    email_env, monkeypatch: pytest.MonkeyPatch
):
    from cryptography.fernet import Fernet

    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", Fernet.generate_key().decode("ascii"))
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    staff = _login("staff@drpits.com", "StaffStrong#2026")
    assert client.get("/api/v1/email/providers", headers=staff).status_code == 403

    raw_secret = "abcd-efgh-ijkl-mnop"
    prov = client.post(
        "/api/v1/email/providers",
        json={
            "name": "Gmail Primary",
            "provider_type": "gmail_smtp",
            "smtp_host": "smtp.gmail.com",
            "smtp_port": 587,
            "encryption_mode": "STARTTLS",
            "username": "contactdrp@gmail.com",
            "password": raw_secret,
            "from_email": "contactdrp@gmail.com",
            "from_name": "DRP IT Services",
            "is_default": True,
        },
        headers=admin,
    )
    assert prov.status_code == 201, prov.text
    assert raw_secret not in prov.text
    assert prov.json()["data"]["has_credentials"] is True
    pid = prov.json()["data"]["id"]

    # Cannot delete or deactivate active default provider
    assert client.delete(f"/api/v1/email/providers/{pid}", headers=admin).status_code == 422
    assert (
        client.post(f"/api/v1/email/providers/{pid}/deactivate", headers=admin).status_code == 422
    )

    # PATCH preserves existing encrypted credentials
    patched = client.patch(
        f"/api/v1/email/providers/{pid}",
        json={"from_name": "DRP IT Services HQ"},
        headers=admin,
    )
    assert patched.status_code == 200
    assert patched.json()["data"]["has_credentials"] is True
    assert patched.json()["data"]["from_name"] == "DRP IT Services HQ"

    # Mocked SMTP connection test (no real network/email)
    from drp.modules.emails.application.services import smtp_adapter as smtp_mod

    class _FakeSock:
        def makefile(self, *_a, **_kw):
            return self

        def close(self):
            pass

    class _FakeSmtp:
        def __init__(self, *_a, **_kw):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_a):
            return False

        def getreply(self):
            return (220, b"ok")

        def ehlo(self):
            pass

        def starttls(self, **_kw):
            pass

        def login(self, _u, _p):
            pass

        def noop(self):
            pass

    monkeypatch.setattr(smtp_mod.smtplib, "SMTP", _FakeSmtp)
    monkeypatch.setattr(smtp_mod, "_connect_pinned_socket", lambda *_a, **_kw: _FakeSock())
    monkeypatch.setattr(
        smtp_mod.socket,
        "getaddrinfo",
        lambda *_a, **_kw: [
            (smtp_mod.socket.AF_INET, smtp_mod.socket.SOCK_STREAM, 6, "", ("142.250.10.108", 587))
        ],
    )
    tc = client.post(f"/api/v1/email/providers/{pid}/test-connection", headers=admin)
    assert tc.status_code == 200
    assert tc.json()["data"]["ok"] is True

    # Create & publish template
    tpl = client.post(
        "/api/v1/email/templates",
        json={
            "name": "Notice",
            "category": "general",
            "subject": "Hello {{recipient_name}}",
            "builder_content_json": [{"type": "paragraph", "content": "Hi {{recipient_name}}"}],
        },
        headers=admin,
    ).json()["data"]
    client.post(f"/api/v1/email/templates/{tpl['id']}/publish", headers=admin)

    # Idempotent queue send (second call with same key must NOT send twice)
    payload = {
        "template_id": tpl["id"],
        "recipient_email": "ops@example.com",
        "idempotency_key": "idem-fixed-001",
    }
    d1 = client.post("/api/v1/email/compose/queue", json=payload, headers=admin)
    d2 = client.post("/api/v1/email/compose/queue", json=payload, headers=admin)
    assert d1.status_code == 201 and d2.status_code == 201
    assert d1.json()["data"]["id"] == d2.json()["data"]["id"]
    assert d1.json()["data"]["template_version_number"] == 1
    assert len(email_env["sender"].sent) == 1

    # Dashboard metrics reflect real state
    dash = client.get("/api/v1/email/dashboard", headers=admin)
    assert dash.status_code == 200
    data = dash.json()["data"]
    assert data["total_providers"] == 1
    assert data["active_provider"] == "Gmail Primary"
    assert data["published_templates"] == 1
    assert data["sent_emails"] == 1


def test_event_mapping_persistence_validation_reset_and_rbac(email_env):
    admin = _login("admin@drpits.com", "AdminStrong#2026")
    staff = _login("staff@drpits.com", "StaffStrong#2026")

    # Seed defaults via API (idempotent)
    seeded = client.post("/api/v1/email/seed-defaults", headers=admin)
    assert seeded.status_code == 200
    assert seeded.json()["data"]["templates_created"] == 32

    # Staff cannot modify event mappings
    draft_tpl = client.post(
        "/api/v1/email/templates",
        json={
            "name": "Custom Welcome Draft",
            "category": "welcome",
            "subject": "Hi {{recipient_name}}",
            "builder_content_json": [{"type": "paragraph", "content": "Hello"}],
        },
        headers=admin,
    ).json()["data"]
    assert (
        client.put(
            "/api/v1/email/event-mappings/auth.user_registered",
            json={"template_id": draft_tpl["id"], "is_enabled": True},
            headers=staff,
        ).status_code
        == 403
    )

    # Cannot enable mapping with unpublished draft template
    assert (
        client.put(
            "/api/v1/email/event-mappings/auth.user_registered",
            json={"template_id": draft_tpl["id"], "is_enabled": True},
            headers=admin,
        ).status_code
        == 422
    )

    # Publish template -> mapping override succeeds
    client.post(f"/api/v1/email/templates/{draft_tpl['id']}/publish", headers=admin)
    put = client.put(
        "/api/v1/email/event-mappings/auth.user_registered",
        json={"template_id": draft_tpl["id"], "is_enabled": False},
        headers=admin,
    )
    assert put.status_code == 200, put.text
    assert put.json()["data"]["is_overridden"] is True
    assert put.json()["data"]["is_enabled"] is False

    # Reset restores default mapping
    reset = client.delete(
        "/api/v1/email/event-mappings/auth.user_registered", headers=admin
    )
    assert reset.status_code == 200
    assert reset.json()["data"]["is_overridden"] is False
    assert reset.json()["data"]["template_slug"] == "welcome"
