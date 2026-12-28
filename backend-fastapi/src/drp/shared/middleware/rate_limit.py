import time
from collections import defaultdict

from fastapi import Request

from drp.core.exceptions import RateLimitError

_REQUEST_LOG: dict[str, list[float]] = defaultdict(list)


def rate_limit(max_requests: int = 10, window_seconds: int = 60):
    """Dependency factory enforcing per-IP sliding-window rate limits."""

    async def _limiter(request: Request) -> None:
        forwarded = request.headers.get("x-forwarded-for")
        client_ip = (
            forwarded.split(",")[0].strip()
            if forwarded
            else (request.client.host if request.client else "unknown")
        )
        key = f"{request.url.path}:{client_ip}"
        now = time.monotonic()
        cutoff = now - window_seconds

        recent = [ts for ts in _REQUEST_LOG[key] if ts > cutoff]
        if len(recent) >= max_requests:
            raise RateLimitError("Too many requests. Please try again in a minute.")
        recent.append(now)
        _REQUEST_LOG[key] = recent

    return _limiter
