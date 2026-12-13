"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Typed settings for SpendFlow API and MCP server."""

    app_name: str = "SpendFlow"
    environment: str = "development"
    database_url: str = f"sqlite:///{(BASE_DIR / 'data' / 'spendflow.db').as_posix()}"
    secret_key: str = os.getenv("SECRET_KEY", "spendflow-local-dev-only-change-in-production")
    access_token_expire_minutes: int = 720
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    cors_origin_regex: str = ""
    mcp_path: str = "/mcp"
    mcp_host: str = "0.0.0.0"
    mcp_port: int = 8000
    demo_password: str = "SpendFlow#Demo2026"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_database_url(self) -> str:
        """Normalize postgres:// URLs from Render/Heroku to postgresql:// for SQLAlchemy."""
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg2://", 1)
        if url.startswith("postgresql://") and "+psycopg2" not in url:
            return url.replace("postgresql://", "postgresql+psycopg2://", 1)
        return url

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [item.strip() for item in self.cors_origins.split(",") if item.strip()]
        return origins or ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
