import os
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET_KEY = "change-me-in-production-use-32-plus-chars"
MIN_PRODUCTION_JWT_SECRET_LENGTH = 32


class Settings(BaseSettings):
    """Centralized environment-driven configuration."""

    app_name: str = "DRP IT Services API"
    app_version: str = "1.0.0"
    environment: str = "development"
    log_level: str = "INFO"

    cors_origins: str = "http://localhost:3000,https://drpits.com,https://www.drpits.com"
    trust_proxy_headers: bool = False

    # PostgreSQL async DSN (e.g. postgresql+asyncpg://user:pass@host:5432/db)
    database_url: str = ""
    db_pool_mode: Literal["auto", "null", "queue"] = "auto"
    db_pool_size: int = 5
    db_max_overflow: int = 10
    db_pool_recycle: int = 1800

    # JWT & Password Security
    jwt_secret_key: str = DEFAULT_JWT_SECRET_KEY
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "drp-erp-api"
    jwt_audience: str = "drp-erp-clients"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # Field-level encryption (Fernet 32-byte urlsafe base64 key; never hardcode)
    field_encryption_key: str = ""

    # External Lead Notifications
    resend_api_key: str = ""
    alert_email_to: str = "contactdrpits@gmail.com"
    alert_email_from: str = "DRP IT Services <onboarding@resend.dev>"
    lead_webhook_url: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() in {"prod", "production"}

    @property
    def is_serverless(self) -> bool:
        return bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV"))

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_database_configured(self) -> bool:
        return bool(self.database_url.strip())

    def validate_production_readiness(self) -> None:
        """Reject insecure or incomplete settings when running in production."""
        if not self.is_production:
            return

        secret = self.jwt_secret_key.strip()
        if secret == DEFAULT_JWT_SECRET_KEY or len(secret) < MIN_PRODUCTION_JWT_SECRET_LENGTH:
            raise ValueError(
                "JWT_SECRET_KEY must be overridden with a strong secret "
                f"of at least {MIN_PRODUCTION_JWT_SECRET_LENGTH} characters in production."
            )

        if not self.is_database_configured:
            raise ValueError("DATABASE_URL must be configured in production.")

    @model_validator(mode="after")
    def _validate_settings(self) -> "Settings":
        self.validate_production_readiness()
        return self


settings = Settings()
