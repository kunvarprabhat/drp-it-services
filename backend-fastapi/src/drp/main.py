from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from drp.api.v1.router import api_v1_router
from drp.core.config import settings
from drp.core.constants import API_V1_PREFIX
from drp.core.logging import configure_logging
from drp.shared.exceptions.exception_handlers import register_exception_handlers
from drp.shared.middleware.request_context import RequestAuditMiddleware
from drp.shared.middleware.security_headers import SecurityHeadersMiddleware


def create_application() -> FastAPI:
    """Create and configure the DRP IT Services FastAPI application."""
    settings.validate_production_readiness()
    configure_logging()

    expose_docs = not settings.is_production
    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url=f"{API_V1_PREFIX}/docs" if expose_docs else None,
        redoc_url=f"{API_V1_PREFIX}/redoc" if expose_docs else None,
        openapi_url=f"{API_V1_PREFIX}/openapi.json" if expose_docs else None,
    )

    application.add_middleware(SecurityHeadersMiddleware)
    application.add_middleware(RequestAuditMiddleware)
    # Keep CORSMiddleware outermost so error responses also carry CORS headers.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)
    application.include_router(api_v1_router, prefix=API_V1_PREFIX)

    @application.get("/", tags=["Root"])
    async def root() -> dict:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "docs": f"{API_V1_PREFIX}/docs",
            "health": f"{API_V1_PREFIX}/health",
        }

    return application


app = create_application()
