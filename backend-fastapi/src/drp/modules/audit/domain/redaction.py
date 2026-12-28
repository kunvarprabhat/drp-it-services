from typing import Any

_SENSITIVE_KEY_TOKENS = (
    "password",
    "secret",
    "token",
    "authorization",
    "api_key",
    "apikey",
    "credential",
    "private_key",
)


def _is_sensitive_key(key: str) -> bool:
    lowered = key.lower()
    return any(tok in lowered for tok in _SENSITIVE_KEY_TOKENS)


def redact_sensitive_data(value: Any) -> Any:
    """Recursively redact sensitive keys from dictionaries and lists."""
    if isinstance(value, dict):
        return {
            str(k): "[REDACTED]" if _is_sensitive_key(str(k)) else redact_sensitive_data(v)
            for k, v in value.items()
        }
    if isinstance(value, list | tuple):
        return [redact_sensitive_data(item) for item in value]
    return value
