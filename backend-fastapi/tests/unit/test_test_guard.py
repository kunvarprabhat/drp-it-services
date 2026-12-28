from datetime import UTC, datetime
from uuid import uuid4

import pytest

from drp.shared.database.test_guard import assert_safe_test_database_url


def test_guard_rejects_empty_url():
    with pytest.raises(RuntimeError, match="TEST_DATABASE_URL is required"):
        assert_safe_test_database_url("")


def test_guard_rejects_matching_production_url():
    url = "postgresql+asyncpg://user:pass@localhost:5432/drp_prod"
    with pytest.raises(RuntimeError, match="matches DATABASE_URL"):
        assert_safe_test_database_url(url, production_url=url)


@pytest.mark.parametrize(
    "forbidden_url",
    [
        "postgresql+asyncpg://postgres:pass@db.example.supabase.co:5432/postgres",
        "postgresql+asyncpg://postgres.ref:pass@aws-0-eu-west-1.pooler.supabase.com:6543/postgres",
        "postgresql+asyncpg://user:pass@prod.drpits.com:5432/drp_erp",
    ],
)
def test_guard_rejects_production_hosts(forbidden_url: str):
    with pytest.raises(RuntimeError, match="Refusing to run tests"):
        assert_safe_test_database_url(forbidden_url)


@pytest.mark.parametrize(
    "safe_url",
    [
        "postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/drp_test",
        "postgresql+asyncpg://postgres:postgres@localhost:5432/drp_e2e_test",
        "postgresql+asyncpg://postgres:postgres@postgres:5432/drp_test",
        f"postgresql+asyncpg://ci:ci@ci-host.internal:5432/drp_{uuid4().hex[:4]}_test",
    ],
)
def test_guard_allows_isolated_test_databases(safe_url: str):
    assert assert_safe_test_database_url(safe_url) == safe_url
    assert datetime.now(UTC) is not None
