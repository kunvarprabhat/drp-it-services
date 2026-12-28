from datetime import UTC, datetime

from fastapi import APIRouter

from drp.core.config import settings
from drp.modules.website.presentation.routes import public_router as website_public_router

api_v1_router = APIRouter()


@api_v1_router.get("/health", tags=["Health"])
async def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "databaseConfigured": settings.is_database_configured,
        "timestamp": datetime.now(UTC).isoformat(),
    }


# Website public endpoints
api_v1_router.include_router(website_public_router)
