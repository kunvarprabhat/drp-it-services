from datetime import UTC, datetime

from fastapi import APIRouter

from drp.core.config import settings
from drp.modules.access_control.presentation.routes import rbac_router
from drp.modules.audit.presentation.routes import audit_router
from drp.modules.auth.presentation.routes import auth_router, users_router
from drp.modules.emails.presentation.routes import email_router
from drp.modules.employees.presentation.extended_routes import employees_extended_router
from drp.modules.employees.presentation.routes import employees_router
from drp.modules.geography.presentation.routes import geography_router
from drp.modules.organization.presentation.routes import organization_router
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

# Auth, Users & RBAC ERP endpoints
api_v1_router.include_router(auth_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(rbac_router)

# Organization ERP endpoints
api_v1_router.include_router(organization_router)

# Employee ERP endpoints
api_v1_router.include_router(employees_router)
api_v1_router.include_router(employees_extended_router)

# Audit ERP endpoints
api_v1_router.include_router(audit_router)

# Geography master endpoints (Country, State, City)
api_v1_router.include_router(geography_router)

# Dynamic Email Template & Recipient Management endpoints
api_v1_router.include_router(email_router)
