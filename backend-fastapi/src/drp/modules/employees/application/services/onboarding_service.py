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
import html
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
    raw_setup_token: str | None = None
    if summary["user_created"]:
        raw_setup_token, token_hash, expires_at = generate_setup_token_pair()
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
        # Note: raw_setup_token is kept strictly in memory and NEVER persisted or logged.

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

    # (d) Send direct single-use Set Password email using the DB template (never store raw token)
    summary["setup_email_sent"] = False
    if raw_setup_token is not None and settings.is_production:
        from drp.modules.emails.application.services.queue_worker import (
            ensure_email_watermark,
            render_delivery_bodies,
        )
        from drp.modules.emails.infrastructure.repositories.email_repository import (
            SqlAlchemyEmailRepository,
        )
        from drp.modules.emails.presentation.routes import build_provider_adapter

        setup_url = _build_setup_url(raw_setup_token)
        safe_name = html.escape(full_name)
        safe_code = html.escape(str(employee.employee_code))
        safe_email = html.escape(target_email)
        tpl_ctx = {
            "company_name": "DRP IT Services",
            "recipient_name": full_name,
            "recipient_email": target_email,
            "employee_name": full_name,
            "employee_code": str(employee.employee_code),
            "reset_password_url": setup_url,
            "setup_account_url": setup_url,
            "login_url": "https://www.drpits.com/erp/login",
            "website_url": "https://www.drpits.com",
            "support_email": "contactdrpits@gmail.com",
            "support_phone": "+91 88699 25907",
            "current_date": datetime.now(UTC).strftime("%d %b %Y"),
        }
        fallback_subject = f"Activate your DRP IT Services ERP account ({employee.employee_code})"
        fallback_html = ensure_email_watermark(
            '<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#f8fafc;'
            'font-family:Arial,sans-serif;color:#1e293b;">'
            '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;'
            'border-radius:10px;padding:28px;">'
            '<h2 style="margin:0 0 12px 0;font-size:20px;color:#0f172a;">'
            f"Welcome to DRP IT Services, {safe_name}!</h2>"
            '<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;">'
            "Your ERP account has been created. Use the details below to activate your account "
            "and set your own password.</p>"
            '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;'
            'padding:14px 16px;margin:16px 0;font-size:13px;line-height:1.7;">'
            f"<div><strong>Employee Code:</strong> {safe_code}</div>"
            f"<div><strong>Login Email:</strong> {safe_email}</div>"
            "</div>"
            f'<p style="margin:24px 0;"><a href="{html.escape(setup_url, quote=True)}" '
            'style="display:inline-block;background:#2b7bba;color:#ffffff;padding:12px 24px;'
            'border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;">'
            "Set Your Password &amp; Activate Account</a></p>"
            '<p style="margin:16px 0 0 0;font-size:12px;color:#64748b;">'
            "For your security, we never send passwords by email. This single-use setup link "
            "expires in 24 hours.</p>"
            "</div></body></html>"
        )
        fallback_text = (
            f"Welcome to DRP IT Services, {full_name}!\n\n"
            f"Employee Code: {employee.employee_code}\n"
            f"Login Email: {target_email}\n\n"
            f"Set your password & activate your account (expires in 24 hours):\n{setup_url}\n\n"
            "For your security, we never send passwords by email."
        )
        try:
            tpl_res = await session.execute(
                select(EmailTemplateModel).where(
                    EmailTemplateModel.slug == "account_activation",
                    EmailTemplateModel.status != "archived",
                )
            )
            tpl = tpl_res.scalar_one_or_none()
            if tpl is None:
                tpl_res = await session.execute(
                    select(EmailTemplateModel).where(
                        EmailTemplateModel.slug == "employee_onboarding",
                        EmailTemplateModel.status != "archived",
                    )
                )
                tpl = tpl_res.scalar_one_or_none()

            if tpl is not None and (tpl.published_html or tpl.rendered_html):
                raw_subject = tpl.subject or fallback_subject
                raw_html = tpl.published_html or tpl.rendered_html
                raw_text = tpl.published_plain_text or tpl.plain_text or fallback_text
                _, subject = render_delivery_bodies("", raw_subject, tpl_ctx)
                setup_html, setup_text = render_delivery_bodies(raw_html, raw_text, tpl_ctx)
                setup_html = ensure_email_watermark(setup_html)
            else:
                subject = fallback_subject
                setup_html = fallback_html
                setup_text = fallback_text

            email_repo = SqlAlchemyEmailRepository(session)
            providers = await email_repo.list_providers()
            active = next((p for p in providers if p.is_default and p.is_active), None)
            if active is not None and active.smtp_host and active.from_email:
                sender = build_provider_adapter(active)
                res = await sender.send(
                    to_email=target_email,
                    subject=subject,
                    html_body=setup_html,
                    text_body=setup_text,
                )
                summary["setup_email_sent"] = bool(res.success)
                if not res.success:
                    logger.warning("Onboarding setup email send failed: %s", res.error)
        except Exception:
            logger.exception("Onboarding setup email dispatch error")

    summary["queued_emails"] = queued_count
    summary["recipients"] = recipient_roles
    logger.info(
        "Employee onboarding provisioned: employee_id=%s user_created=%s queued=%d setup_sent=%s",
        employee.id,
        summary["user_created"],
        queued_count,
        summary["setup_email_sent"],
    )
    return summary
