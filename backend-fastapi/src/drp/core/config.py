import base64
import os
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET_KEY = "change-me-in-production-use-32-plus-chars"
MIN_PRODUCTION_JWT_SECRET_LENGTH = 32
MIN_SCHEDULER_SECRET_LENGTH = 24


def validate_fernet_key_format(raw_key: str) -> None:
    """Validate that a Fernet key is valid 32-byte urlsafe base64 without exposing it."""
    key = raw_key.strip()
    if not key:
        raise ValueError("FIELD_ENCRYPTION_KEY must not be empty.")
    try:
        decoded = base64.urlsafe_b64decode(key.encode("ascii"))
    except Exception as exc:
        raise ValueError("FIELD_ENCRYPTION_KEY must be valid urlsafe base64.") from exc
    if len(decoded) != 32:
        raise ValueError("FIELD_ENCRYPTION_KEY must decode to exactly 32 bytes.")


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

    # Email queue scheduler authentication secret (never hardcode)
    email_queue_cron_secret: str = ""

    # Strict startup enforcement for feature-specific secrets (FIELD_ENCRYPTION_KEY,
    # EMAIL_QUEUE_CRON_SECRET). Core secrets (JWT_SECRET_KEY, DATABASE_URL) are ALWAYS
    # enforced at startup in production. Feature endpoints ALWAYS fail closed (HTTP 503)
    # when their secret is missing — setting this True also blocks app startup.
    require_strict_prod_secrets: bool = False

    # Private Supabase Storage for Employee Documents (never use public buckets)
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "employee-documents-private"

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

    @property
    def is_supabase_storage_configured(self) -> bool:
        return bool(
            self.supabase_url.strip()
            and self.supabase_service_role_key.strip()
            and self.supabase_storage_bucket.strip()
        )

    def validate_production_readiness(self) -> None:
        """Reject insecure or incomplete core settings when running in production.

        - Core secrets (JWT_SECRET_KEY, DATABASE_URL) are ALWAYS required at startup.
        - Feature secrets (FIELD_ENCRYPTION_KEY, EMAIL_QUEUE_CRON_SECRET) are ALWAYS
          format-validated if provided (catching typos immediately).
        - If a feature secret is absent, its endpoints fail closed (HTTP 503) without
          crashing unrelated APIs (/auth/login, /company, public website).
        - Set REQUIRE_STRICT_PROD_SECRETS=true to also fail startup when absent.
        """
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

        enc_key = self.field_encryption_key.strip()
        if enc_key:
            validate_fernet_key_format(enc_key)
        elif self.require_strict_prod_secrets:
            raise ValueError("FIELD_ENCRYPTION_KEY must be configured in production.")

        cron_secret = self.email_queue_cron_secret.strip()
        if cron_secret:
            if len(cron_secret) < MIN_SCHEDULER_SECRET_LENGTH:
                raise ValueError(
                    "EMAIL_QUEUE_CRON_SECRET must be at least "
                    f"{MIN_SCHEDULER_SECRET_LENGTH} characters in production."
                )
        elif self.require_strict_prod_secrets:
            raise ValueError("EMAIL_QUEUE_CRON_SECRET must be configured in production.")

    @model_validator(mode="after")
    def _validate_settings(self) -> "Settings":
        self.validate_production_readiness()
        return self


settings = Settings()
