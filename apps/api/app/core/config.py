from __future__ import annotations

from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed runtime configuration for the Render FastAPI service."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = Field(default="development", alias="APP_ENV")
    database_url: str = Field(default="", alias="DATABASE_URL")
    database_rag_ro_url: str = Field(default="", alias="DATABASE_RAG_RO_URL")

    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    groq_api_key: str = Field(default="", alias="GROQ_API_KEY")

    internal_auth_secret: str = Field(default="", alias="INTERNAL_AUTH_SECRET")
    github_webhook_secret: str = Field(default="", alias="GITHUB_WEBHOOK_SECRET")
    admin_api_secret: str = Field(default="", alias="ADMIN_API_SECRET")
    rate_limit_salt: str = Field(default="dev-local-salt", alias="RATE_LIMIT_SALT")

    allowed_origins_raw: str = Field(
        default="http://localhost:3000,https://dibyansu-portfolio.vercel.app",
        alias="ALLOWED_ORIGINS",
    )
    allow_dev_unsigned: bool = Field(default=False, alias="ALLOW_DEV_UNSIGNED")

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def allowed_origins(self) -> list[str]:
        origins = [o.strip() for o in self.allowed_origins_raw.split(",") if o.strip()]
        # Never permit wildcard when credentials are allowed
        return [o for o in origins if o != "*"]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
