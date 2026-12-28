import inspect

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from drp.modules.audit.presentation.dependencies import get_audit_uow
from drp.modules.auth.presentation.dependencies import get_auth_uow
from drp.modules.employees.presentation.dependencies import get_employee_uow
from drp.modules.geography.presentation.dependencies import get_geography_uow
from drp.modules.organization.presentation.dependencies import get_organization_uow
from drp.modules.website.presentation.dependencies import get_website_uow
from drp.shared.database.session import _build_connect_args
from drp.shared.exceptions.exception_handlers import register_exception_handlers


@pytest.mark.parametrize(
    "dep_fn",
    [
        get_auth_uow,
        get_audit_uow,
        get_employee_uow,
        get_geography_uow,
        get_organization_uow,
        get_website_uow,
    ],
)
def test_all_uow_dependencies_are_async_generators(dep_fn) -> None:
    """Every UoW dependency must be an async generator so FastAPI always closes the session."""
    assert inspect.isasyncgenfunction(dep_fn), f"{dep_fn.__name__} must be an async generator"


def test_build_connect_args_for_supabase_transaction_pooler() -> None:
    args = _build_connect_args(
        "postgresql+asyncpg://user:pass@aws-0-eu-west-1.pooler.supabase.com:6543/postgres"
    )
    assert args["ssl"] == "require"
    assert args["statement_cache_size"] == 0
    assert args["timeout"] == 15
    assert args["command_timeout"] == 20


def test_database_checkout_timeout_returns_controlled_503_without_secrets() -> None:
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/boom")
    async def boom() -> dict:
        raise OperationalError(
            "SELECT * FROM users",
            {"password": "super-secret-value"},
            Exception(
                "(ECHECKOUTTIMEOUT) unable to check out connection from the pool "
                "after 60000ms in Transaction mode"
            ),
        )

    client = TestClient(app)
    resp = client.get("/boom")
    assert resp.status_code == 503
    body = resp.json()
    assert body["success"] is False
    assert body["error"]["code"] == "DATABASE_UNAVAILABLE"
    assert body["error"]["details"] is None
    assert "super-secret-value" not in resp.text
    assert "pool_checkout_timeout" not in resp.text
    assert "super-secret-value" not in resp.text
    assert "SELECT * FROM users" not in resp.text
