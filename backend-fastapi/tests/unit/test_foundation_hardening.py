import asyncio
from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import Request
from pydantic import ValidationError

from drp.core.config import Settings
from drp.core.exceptions import AppError, RateLimitError
from drp.modules.website.application.dto.inquiry_dto import SubmitInquiryCommand
from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.domain.entities.inquiry import ContactInquiry
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    InMemoryWebsiteRepository,
)
from drp.modules.website.infrastructure.services.resend_alert_service import (
    ResendLeadAlertService,
)
from drp.modules.website.presentation import dependencies as website_deps
from drp.shared.database import session as db_session
from drp.shared.database.uow import InMemoryUnitOfWork
from drp.shared.middleware.rate_limit import (
    InMemoryRateLimiter,
    _resolve_client_ip,
    rate_limit,
)


def test_production_config_rejects_default_or_short_jwt_secret(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(ValidationError, match="JWT_SECRET_KEY"):
        Settings(
            _env_file=None,
            environment="production",
            database_url="postgresql+asyncpg://user:pass@localhost:5432/db",
        )

    with pytest.raises(ValidationError, match="JWT_SECRET_KEY"):
        Settings(
            _env_file=None,
            environment="production",
            jwt_secret_key="too-short-secret",
            database_url="postgresql+asyncpg://user:pass@localhost:5432/db",
        )


def test_production_config_rejects_empty_database_url(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(ValidationError, match="DATABASE_URL"):
        Settings(
            _env_file=None,
            environment="production",
            jwt_secret_key="a" * 32,
            database_url="",
        )


def test_production_config_accepts_valid_settings_and_preserves_dev(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    import base64
    import os

    prod = Settings(
        _env_file=None,
        environment="production",
        jwt_secret_key="s" * 32,
        database_url="postgresql+asyncpg://user:pass@localhost:5432/db",
        field_encryption_key=base64.urlsafe_b64encode(os.urandom(32)).decode("ascii"),
        email_queue_cron_secret="c" * 32,
    )
    assert prod.is_production is True

    dev = Settings(_env_file=None, environment="development")
    assert dev.is_production is False
    assert dev.is_database_configured is False


def test_website_repository_fails_safely_without_db_in_production(monkeypatch):
    import asyncio

    async def _next_uow():
        gen = website_deps.get_website_uow()
        try:
            return await gen.__anext__()
        finally:
            await gen.aclose()

    monkeypatch.setattr(website_deps, "get_session_factory", lambda: None)
    monkeypatch.setattr(website_deps.settings, "environment", "production")
    with pytest.raises(AppError, match="Database connection is not configured"):
        asyncio.run(_next_uow())
    with pytest.raises(AppError, match="Database connection is not configured"):
        website_deps.get_website_repository(uow=InMemoryUnitOfWork())

    monkeypatch.setattr(website_deps.settings, "environment", "development")
    uow = asyncio.run(_next_uow())
    assert isinstance(uow, InMemoryUnitOfWork)
    repo = website_deps.get_website_repository(uow=uow)
    assert isinstance(repo, InMemoryWebsiteRepository)


def test_inquiry_reference_ids_are_collision_resistant():
    repo = InMemoryWebsiteRepository()
    use_case = SubmitInquiryUseCase(repository=repo, alert_service=None)
    cmd = SubmitInquiryCommand(
        name="Test User",
        email="test@example.com",
        phone=None,
        company=None,
        service="Cloud",
        budget=None,
        message="Need cloud migration support.",
    )

    ids = [asyncio.run(use_case.execute(cmd)).id for _ in range(25)]
    assert len(set(ids)) == 25
    assert all(ref.startswith("INQ-") and len(ref) <= 40 for ref in ids)


def test_email_html_body_escapes_user_input():
    inquiry = ContactInquiry(
        id="INQ-TEST123",
        name='<script>alert("xss")</script>',
        email="attacker@example.com",
        phone='"><img src=x onerror=alert(1)>',
        company="A & B <Corp>",
        service="<b>Web</b>",
        budget="<1L>",
        message="Line 1\n<script>bad()</script>",
        created_at=datetime.now(UTC),
    )

    rendered = ResendLeadAlertService.build_html_body(inquiry)
    assert "<script>" not in rendered
    assert "<img" not in rendered
    assert "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;" in rendered
    assert "A &amp; B &lt;Corp&gt;" in rendered
    assert "Line 1<br/>&lt;script&gt;bad()&lt;/script&gt;" in rendered


def test_in_memory_rate_limiter_enforces_limit_and_bounds_keys():
    limiter = InMemoryRateLimiter(max_keys=3)

    assert asyncio.run(limiter.is_allowed("k1", max_requests=2, window_seconds=60)) is True
    assert asyncio.run(limiter.is_allowed("k1", max_requests=2, window_seconds=60)) is True
    assert asyncio.run(limiter.is_allowed("k1", max_requests=2, window_seconds=60)) is False

    for idx in range(5):
        asyncio.run(limiter.is_allowed(f"extra-{idx}", max_requests=2, window_seconds=60))
    assert len(limiter._requests) <= 3


def test_rate_limit_client_ip_respects_trust_proxy_headers(monkeypatch):
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/v1/contact",
        "headers": [(b"x-forwarded-for", b"203.0.113.50, 10.0.0.1")],
        "client": ("127.0.0.1", 12345),
    }
    request = Request(scope)

    monkeypatch.setattr("drp.shared.middleware.rate_limit.settings.trust_proxy_headers", False)
    assert _resolve_client_ip(request) == "127.0.0.1"

    monkeypatch.setattr("drp.shared.middleware.rate_limit.settings.trust_proxy_headers", True)
    assert _resolve_client_ip(request) == "203.0.113.50"


def test_rate_limit_accepts_custom_backend():
    class DenyAllBackend:
        async def is_allowed(self, key: str, max_requests: int, window_seconds: int) -> bool:
            return False

    request = Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/contact",
            "headers": [],
            "client": ("127.0.0.1", 12345),
        }
    )
    limiter_dep = rate_limit(backend=DenyAllBackend())
    with pytest.raises(RateLimitError):
        asyncio.run(limiter_dep(request))


def test_get_submit_inquiry_use_case_uses_injected_alert_service():
    repo = InMemoryWebsiteRepository()
    mock_alert = MagicMock()
    use_case = website_deps.get_submit_inquiry_use_case(
        repository=repo,
        alert_service=mock_alert,
    )
    assert use_case._alert_service is mock_alert


def test_get_db_session_commits_only_when_writes_occurred(monkeypatch):
    async def _run() -> None:
        mock_session = AsyncMock()
        mock_session.info = {}
        mock_session.new = set()
        mock_session.dirty = set()
        mock_session.deleted = set()
        mock_session.in_transaction = MagicMock(return_value=True)
        mock_session.sync_session = MagicMock()

        class _Ctx:
            async def __aenter__(self):
                return mock_session

            async def __aexit__(self, *_args):
                return False

        monkeypatch.setattr(db_session, "get_engine", lambda: MagicMock())
        monkeypatch.setattr(db_session, "_session_factory", lambda: _Ctx())
        monkeypatch.setattr(
            db_session,
            "_mark_session_writes",
            lambda s: s.info.update({"_has_writes": False}),
        )

        # Read-only path: should rollback, not commit
        gen = db_session.get_db_session()
        await anext(gen)
        with pytest.raises(StopAsyncIteration):
            await anext(gen)
        mock_session.commit.assert_not_awaited()
        mock_session.rollback.assert_awaited_once()

        # Write path: should commit
        mock_session.reset_mock()
        gen_write = db_session.get_db_session()
        sess = await anext(gen_write)
        sess.info["_has_writes"] = True
        with pytest.raises(StopAsyncIteration):
            await anext(gen_write)
        mock_session.commit.assert_awaited_once()
        mock_session.rollback.assert_not_awaited()

    asyncio.run(_run())
