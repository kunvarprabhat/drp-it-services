from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DBAPIError, OperationalError
from sqlalchemy.exc import TimeoutError as SATimeoutError

from drp.core.exceptions import AppError
from drp.core.logging import get_logger
from drp.shared.responses.api_response import ErrorDetail, ErrorResponse

logger = get_logger("drp.exceptions")


def _classify_db_error(exc: Exception) -> str:
    msg = str(exc).lower()
    if "echeckouttimeout" in msg or "unable to check out connection" in msg:
        return "pool_checkout_timeout"
    if "timeout" in msg or isinstance(exc, SATimeoutError):
        return "timeout"
    if "connection was closed" in msg or "connectiondoesnotexist" in msg:
        return "connection_closed"
    return "db_operational_error"


def register_exception_handlers(app: FastAPI) -> None:
    """Register centralized exception handlers on the FastAPI app."""

    @app.exception_handler(OperationalError)
    @app.exception_handler(SATimeoutError)
    @app.exception_handler(DBAPIError)
    async def handle_database_error(request: Request, exc: Exception) -> JSONResponse:
        reason = _classify_db_error(exc)
        logger.error(
            "Database unavailable: path=%s method=%s reason=%s exc_type=%s",
            request.url.path,
            request.method,
            reason,
            type(exc).__name__,
        )
        payload = ErrorResponse(
            error=ErrorDetail(
                code="DATABASE_UNAVAILABLE",
                message="Database is temporarily unavailable. Please try again shortly.",
            )
        )
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(),
        )

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        payload = ErrorResponse(
            error=ErrorDetail(
                code=exc.error_code,
                message=exc.message,
                details=exc.details or None,
            )
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {k: v for k, v in err.items() if k != "input"} for err in exc.errors()
        ]
        payload = ErrorResponse(
            error=ErrorDetail(
                code="VALIDATION_ERROR",
                message="Request validation failed.",
                details={"errors": sanitized_errors},
            )
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=payload.model_dump(),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled application error: %s", exc)
        payload = ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message="An unexpected internal error occurred.",
            )
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=payload.model_dump(),
        )
