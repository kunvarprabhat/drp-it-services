import ipaddress
import time
from collections import deque
from typing import Protocol

from fastapi import Request

from drp.core.config import settings
from drp.core.exceptions import RateLimitError


class RateLimiterBackend(Protocol):
    """Backend abstraction for rate limiting (in-memory or distributed)."""

    async def is_allowed(
        self, key: str, max_requests: int, window_seconds: int
    ) -> bool: ...


class InMemoryRateLimiter:
    """Bounded sliding-window in-memory rate limiter with stale-key pruning."""

    def __init__(self, max_keys: int = 10_000) -> None:
        self._max_keys = max_keys
        self._requests: dict[str, deque[float]] = {}

    def _prune_stale(self, now: float, window_seconds: int) -> None:
        cutoff = now - window_seconds
        expired_keys = [
            key
            for key, timestamps in self._requests.items()
            if not timestamps or timestamps[-1] <= cutoff
        ]
        for key in expired_keys:
            del self._requests[key]

        while len(self._requests) >= self._max_keys:
            oldest_key = next(iter(self._requests))
            del self._requests[oldest_key]

    async def is_allowed(self, key: str, max_requests: int, window_seconds: int) -> bool:
        now = time.monotonic()
        cutoff = now - window_seconds

        timestamps = self._requests.get(key)
        if timestamps is None:
            if len(self._requests) >= self._max_keys:
                self._prune_stale(now, window_seconds)
            timestamps = deque()
            self._requests[key] = timestamps

        while timestamps and timestamps[0] <= cutoff:
            timestamps.popleft()

        if len(timestamps) >= max_requests:
            return False

        timestamps.append(now)
        return True


_default_backend: RateLimiterBackend = InMemoryRateLimiter()


def get_rate_limiter_backend() -> RateLimiterBackend:
    return _default_backend


def _resolve_client_ip(request: Request) -> str:
    """Resolve client IP safely, only trusting X-Forwarded-For when configured."""
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            candidate = forwarded.split(",")[0].strip()
            try:
                ipaddress.ip_address(candidate)
                return candidate
            except ValueError:
                pass
    return request.client.host if request.client else "unknown"


def rate_limit(
    max_requests: int = 10,
    window_seconds: int = 60,
    backend: RateLimiterBackend | None = None,
):
    """Dependency factory enforcing per-IP sliding-window rate limits."""

    async def _limiter(request: Request) -> None:
        limiter = backend or get_rate_limiter_backend()
        client_ip = _resolve_client_ip(request)
        key = f"{request.url.path}:{client_ip}"
        if not await limiter.is_allowed(key, max_requests, window_seconds):
            raise RateLimitError("Too many requests. Please try again in a minute.")

    return _limiter
