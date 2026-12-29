"""Secure employee onboarding: pending user provisioning, setup token, and queued greetings.

SECURITY INVARIANTS:
- NEVER generates or emails plaintext passwords.
- NEVER assigns ``company_admin`` automatically.
- Stores ONLY SHA-256 token hashes in ``account_setup_tokens`` (24h expiry, single-use).
- Uses ``email_deliveries`` idempotency keys so duplicate triggers never spam recipients.
- Never blocks or crashes employee creation if email queuing fails.
"""

from __future__ import annotations

import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.core.config import settings
from drp.core.logging import get_logger
from drp.core.security import PasswordService
from drp.modules.access_control.infrastructure.models.rbac_model import (
    RoleModel,
    UserBranchAccessModel,
    UserRoleModel,
)
from drp.modules.auth.infrastructure.models.account_setup_token_model import (
    AccountSetupTokenModel,
)
from drp.modules.auth.infrastructure.models.auth_model import UserModel
from drp.modules.emails.infrastructure.models.email_model import (
    EmailDeliveryModel,
    EmailTemplateModel,
)
from drp.modules.employees.domain.entities.employee import Employee
from drp.modules.employees.infrastructure.models.employee_model import EmployeeModel

logger = get_logger("drp.employees.onboarding")

SETUP_TOKEN_TTL_HOURS = 24
DEFAULT_SITE_URL = "https://www.drpits.com"


def hash_setup_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_setup_token_pair(ttl_hours: int = SETUP_TOKEN_TTL_HOURS) -> tuple[str, str, datetime]:
    """Return ``(raw_token, sha256_token_hash, expires_at)``."""
    raw_token = secrets.token_urlsafe(32)
    expires_at = datetime.now(UTC) + timedelta(hours=ttl_hours)
    return raw_token, hash_setup_token(raw_token), expires_at


def _build_setup_url(raw_token: str) -> str:
    base = (
        "https://www.drpits.com"
        if settings.is_production
        else "http://localhost:3000"
    )
    return f"{base}/erp/setup-account?token={raw_token}"


async def _find_template_id(session: AsyncSession, slug: str) -> tuple[UUID | None, int | None]:
    result = await session.execute(
        select(EmailTemplateModel.id, EmailTemplateModel.current_version).where(
            EmailTemplateModel.slug == slug
        )
    )
    row = result.first()
    if row is None:
        return None, None
    return row[0], row[1]


async def _queue_delivery_if_absent(
    session: AsyncSession,
    *,
    idempotency_key: str,
    recipient_email: str,
    subject_snapshot: str,
    template_id: UUID | None,
    template_version_number: int | None,
    recipient_source_type: str,
    recipient_source_id: UUID | None,
) -> bool:
    existing = await session.execute(
        select(EmailDeliveryModel.id).where(EmailDeliveryModel.idempotency_key == idempotency_key)
    )
    if existing.scalar_one_or_none() is not None:
        return False
    now = datetime.now(UTC)
    session.add(
        EmailDeliveryModel(
            id=uuid4(),
            idempotency_key=idempotency_key,
            template_id=template_id,
            template_version_number=template_version_number,
            subject_snapshot=subject_snapshot[:255],
            recipient_source_type=recipient_source_type,
            recipient_source_id=recipient_source_id,
            recipient_email=recipient_email.strip().lower(),
            provider_id=None,
            provider_message_id=None,
            status="queued",
            attempt_count=0,
            error_details=None,
            created_at=now,
            updated_at=now,
        )
    )
    return True


async def provision_employee_onboarding(
    session: AsyncSession,
    *,
    employee: Employee,
    created_by: UUID | None,
    send_notifications: bool = True,
) -> dict[str, object]:
    """Create pending ERP user + single-use setup token + queued onboarding emails.

    Returns a non-secret summary dict (NEVER returns plaintext passwords or tokens).
    """
    summary: dict[str, object] = {
        "user_created": False,
        "setup_token_created": False,
        "queued_emails": 0,
        "recipients": [],
    }
    target_email = (employee.work_email or employee.personal_email or "").strip().lower()
    if not target_email:
        return summary

    # 1. Provision pending ERP user account (never company_admin) if email not yet taken
    user_res = await session.execute(select(UserModel).where(UserModel.email == target_email))
    user = user_res.scalar_one_or_none()
    if user is None:
        unusable_secret = secrets.token_urlsafe(48)
        user = UserModel(
            id=uuid4(),
            employee_id=employee.id,
            email=target_email,
            password_hash=PasswordService.hash_password(unusable_secret),
            is_active=False,  # Pending activation until employee sets own password
            is_company_admin=False,
            created_by=created_by,
            updated_by=created_by,
        )
        session.add(user)
        await session.flush()
        summary["user_created"] = True

        # Assign standard 'employee' role if present (never company_admin)
        role_res = await session.execute(
            select(RoleModel).where(RoleModel.code == "employee", RoleModel.is_active.is_(True))
        )
        employee_role = role_res.scalar_one_or_none()
        if employee_role is not None:
            session.add(
                UserRoleModel(
                    id=uuid4(),
                    user_id=user.id,
                    role_id=employee_role.id,
                    scope_type="branch",
                    scope_id=employee.primary_branch_id,
                    created_by=created_by,
                    updated_by=created_by,
                )
            )

        # Grant primary branch access
        session.add(
            UserBranchAccessModel(
                id=uuid4(),
                user_id=user.id,
                branch_id=employee.primary_branch_id,
                is_default=True,
                can_manage=False,
                created_by=created_by,
                updated_by=created_by,
            )
        )

    # 2. Issue single-use hashed account setup token (only for newly created pending user)
    if summary["user_created"]:
        _raw_token, token_hash, expires_at = generate_setup_token_pair()
        session.add(
            AccountSetupTokenModel(
                id=uuid4(),
                user_id=user.id,
                token_hash=token_hash,
                expires_at=expires_at,
                used_at=None,
                revoked_at=None,
                created_by=created_by,
                created_at=datetime.now(UTC),
            )
        )
        summary["setup_token_created"] = True
        # Note: raw_token is intentionally NOT persisted or logged.

    if not send_notifications:
        return summary

    # 3. Queue idempotent greeting & role-specific notification emails
    queued_count = 0
    recipient_roles: list[str] = []
    full_name = f"{employee.first_name} {employee.last_name}".strip()
    emp_tpl_id, emp_tpl_ver = await _find_template_id(session, "employee_onboarding")
    mgr_tpl_id, mgr_tpl_ver = await _find_template_id(session, "employee_onboarding_manager")
    if mgr_tpl_id is None:
        mgr_tpl_id, mgr_tpl_ver = emp_tpl_id, emp_tpl_ver
    adm_tpl_id, adm_tpl_ver = await _find_template_id(session, "employee_onboarding_admin")
    if adm_tpl_id is None:
        adm_tpl_id, adm_tpl_ver = emp_tpl_id, emp_tpl_ver

    # (a) New employee welcome + setup notification
    if await _queue_delivery_if_absent(
        session,
        idempotency_key=f"employee-onboard:{employee.id}:employee:{target_email}",
        recipient_email=target_email,
        subject_snapshot=f"Welcome to DRP IT Services, {full_name} ({employee.employee_code})",
        template_id=emp_tpl_id,
        template_version_number=emp_tpl_ver,
        recipient_source_type="employee",
        recipient_source_id=employee.id,
    ):
        queued_count += 1
        recipient_roles.append("employee")

    # (b) Reporting manager notification (if assigned and has email)
    if employee.manager_id is not None:
        mgr_res = await session.execute(
            select(EmployeeModel).where(EmployeeModel.id == employee.manager_id)
        )
        manager = mgr_res.scalar_one_or_none()
        if manager is not None:
            mgr_email = (manager.work_email or manager.personal_email or "").strip().lower()
            if (
                mgr_email
                and mgr_email != target_email
                and await _queue_delivery_if_absent(
                    session,
                    idempotency_key=f"employee-onboard:{employee.id}:manager:{mgr_email}",
                    recipient_email=mgr_email,
                    subject_snapshot=(
                        f"New Team Member Joined: {full_name} ({employee.employee_code})"
                    ),
                    template_id=mgr_tpl_id,
                    template_version_number=mgr_tpl_ver,
                    recipient_source_type="manager",
                    recipient_source_id=manager.id,
                )
            ):
                queued_count += 1
                recipient_roles.append("manager")

    # (c) Active Company Admin / CEO notification
    admins_res = await session.execute(
        select(UserModel.id, UserModel.email).where(
            UserModel.is_company_admin.is_(True),
            UserModel.is_active.is_(True),
        )
    )
    seen_emails = {target_email}
    for admin_id, admin_email in admins_res.all():
        clean_admin = (admin_email or "").strip().lower()
        if not clean_admin or clean_admin in seen_emails:
            continue
        seen_emails.add(clean_admin)
        if await _queue_delivery_if_absent(
            session,
            idempotency_key=f"employee-onboard:{employee.id}:ceo:{clean_admin}",
            recipient_email=clean_admin,
            subject_snapshot=f"New Employee Onboarded: {full_name} ({employee.employee_code})",
            template_id=adm_tpl_id,
            template_version_number=adm_tpl_ver,
            recipient_source_type="company_admin",
            recipient_source_id=admin_id,
        ):
            queued_count += 1
            recipient_roles.append("company_admin")

    summary["queued_emails"] = queued_count
    summary["recipients"] = recipient_roles
    logger.info(
        "Employee onboarding provisioned: employee_id=%s user_created=%s queued=%d",
        employee.id,
        summary["user_created"],
        queued_count,
    )
    return summary
