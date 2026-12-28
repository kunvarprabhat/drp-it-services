from collections.abc import Callable
from typing import Any, Protocol

from fastapi import BackgroundTasks


class TaskDispatcher(Protocol):
    """Abstraction for dispatching post-commit background work."""

    def dispatch(self, func: Callable[..., Any], *args: Any, **kwargs: Any) -> None: ...


class FastAPIBackgroundDispatcher:
    """FastAPI BackgroundTasks dispatcher (compatible with Vercel & Docker)."""

    def __init__(self, background_tasks: BackgroundTasks) -> None:
        self._background_tasks = background_tasks

    def dispatch(self, func: Callable[..., Any], *args: Any, **kwargs: Any) -> None:
        self._background_tasks.add_task(func, *args, **kwargs)
