from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized environment-driven configuration."""

    app_name: str = "DRP IT Services API"
    app_version: str = "1.0.0"
    environment: str = "development"
    log_level: str = "INFO"

    cors_origins: str = "http://localhost:3000,https://drpits.com,https://www.drpits.com"

    # PostgreSQL async DSN (e.g. postgresql+asyncpg://user:pass@host:5432/db)
    database_url: str = ""

    # JWT & Password Security
    jwt_secret_key: str = "change-me-in-production-use-32-plus-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # External Lead Notifications
    resend_api_key: str = ""
    alert_email_to: str = "contact@drpits.com"
    alert_email_from: str = "DRP IT Services <onboarding@resend.dev>"
    lead_webhook_url: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_database_configured(self) -> bool:
        return bool(self.database_url.strip())


settings = Settings()
