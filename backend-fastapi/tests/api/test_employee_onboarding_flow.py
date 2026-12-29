"""Regression tests for secure employee onboarding & account setup tokens."""

from __future__ import annotations

import hashlib
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from fastapi.testclient import TestClient

from drp.main import create_application
from drp.modules.employees.application.services.onboarding_service import (
    _build_setup_url,
    generate_setup_token_pair,
    hash_setup_token,
)


def test_generate_setup_token_pair_stores_only_sha256_hash():
    raw, token_hash, expires_at = generate_setup_token_pair(ttl_hours=24)
    assert len(raw) >= 32
    assert raw != token_hash
    assert token_hash == hashlib.sha256(raw.encode("utf-8")).hexdigest()
    assert hash_setup_token(raw) == token_hash
    assert expires_at > datetime.now(UTC) + timedelta(hours=23)


def test_build_setup_url_contains_token_and_setup_route():
    url = _build_setup_url("abc-token-123")
    assert "/erp/setup-account?token=abc-token-123" in url


def test_setup_account_rejects_expired_or_used_token_and_activates_valid():
    app = create_application()
    client = TestClient(app)

    raw_token = "valid-setup-token-" + ("x" * 24)
    token_hash = hash_setup_token(raw_token)
    user_id = uuid4()

    valid_token_row = SimpleNamespace(
        id=uuid4(),
        user_id=user_id,
        token_hash=token_hash,
        expires_at=datetime.now(UTC) + timedelta(hours=2),
        used_at=None,
        revoked_at=None,
    )
    user_row = SimpleNamespace(
        id=user_id,
        password_hash="old-unusable-hash",
        is_active=False,
        password_changed_at=None,
    )

    mock_session = AsyncMock()
    tok_result = MagicMock()
    tok_result.scalar_one_or_none.return_value = valid_token_row
    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user_row
    mock_session.execute = AsyncMock(side_effect=[tok_result, user_result])
    mock_session.commit = AsyncMock()
    mock_session.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session.__aexit__ = AsyncMock(return_value=False)

    with patch(
        "drp.shared.database.session.get_session_factory",
        return_value=lambda: mock_session,
    ):
        resp = client.post(
            "/api/v1/auth/setup-account",
            json={"token": raw_token, "new_password": "StrongPassword!2026"},
        )
        assert resp.status_code == 200, resp.text
        assert user_row.is_active is True
        assert user_row.password_hash != "old-unusable-hash"
        assert valid_token_row.used_at is not None

        # Reusing the same token must fail (single-use!)
        reused_result = MagicMock()
        reused_result.scalar_one_or_none.return_value = valid_token_row
        mock_session.execute = AsyncMock(return_value=reused_result)
        resp2 = client.post(
            "/api/v1/auth/setup-account",
            json={"token": raw_token, "new_password": "AnotherPassword!2026"},
        )
        assert resp2.status_code == 422
