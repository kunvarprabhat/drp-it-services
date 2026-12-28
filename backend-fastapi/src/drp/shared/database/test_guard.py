"""Safety guards preventing automated tests and seeds from touching production DBs."""

from __future__ import annotations

from urllib.parse import urlparse

_FORBIDDEN_HOST_SUBSTRINGS = (
    "supabase.co",
    "supabase.com",
    "pooler.supabase.com",
)

_ALLOWED_LOCAL_HOSTS = frozenset({"127.0.0.1", "localhost", "postgres", "db"})


def assert_safe_test_database_url(
    test_url: str,
    *,
    production_url: str = "",
) -> str:
    """Validate that test_url points strictly to an isolated non-production database.

    Raises RuntimeError if the URL is empty, matches production_url, targets a
    Supabase production host, or is neither a local/CI host nor a '*_test' database.
    """
    cleaned = test_url.strip()
    if not cleaned:
        raise RuntimeError(
            "TEST_DATABASE_URL is required for isolated testing and must not fall back "
            "to production DATABASE_URL."
        )

    if production_url and cleaned == production_url.strip():
        raise RuntimeError(
            "TEST_DATABASE_URL matches DATABASE_URL. Refusing to run tests against "
            "the configured primary/production database."
        )

    parsed = urlparse(cleaned)
    hostname = (parsed.hostname or "").lower()
    db_name = (parsed.path or "").lstrip("/").lower()

    if any(forbidden in hostname for forbidden in _FORBIDDEN_HOST_SUBSTRINGS):
        raise RuntimeError(
            f"Refusing to run tests against forbidden production host '{hostname}'."
        )

    is_local_host = hostname in _ALLOWED_LOCAL_HOSTS
    is_test_db_name = db_name.endswith("_test") or db_name == "test"

    if not (is_local_host or is_test_db_name):
        raise RuntimeError(
            f"Refusing to run tests against non-isolated host '{hostname}' "
            f"and database '{db_name}'. Use a local/CI host or a '*_test' database."
        )

    return cleaned
