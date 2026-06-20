"""
Core configuration management using Pydantic BaseSettings.
All settings are loaded from environment variables or .env file.
"""

from functools import lru_cache
from typing import List, Optional

from pydantic import model_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Application
    APP_NAME: str = "Smart SLA & Ticket Triage System"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    DEBUG: bool = False
    SECRET_KEY: str = "change-this-in-production"

    # API
    API_V1_PREFIX: str = "/api/v1"
    ALLOWED_ORIGINS: List[str] = ["*"]

    # Database
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/ticket_triage"
    NEON_DATABASE_URL: Optional[str] = None
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30

    # ML Models
    MODEL_PATH: str = "app/ml/artifacts"
    SLA_MODEL_FILE: str = "sla_breach_model.joblib"
    RESOLUTION_MODEL_FILE: str = "resolution_time_model.joblib"
    CATEGORY_MODEL_FILE: str = "category_model.joblib"
    TFIDF_VECTORIZER_FILE: str = "tfidf_vectorizer.joblib"
    LABEL_ENCODER_FILE: str = "label_encoders.joblib"

    # External Services (Optional)
    OPENAI_API_KEY: Optional[str] = None
    HUGGINGFACE_API_KEY: Optional[str] = None
    RENDER_BACKEND_URL: Optional[str] = None
    STREAMLIT_APP_URL: Optional[str] = None

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_TO_DB: bool = True

    # SLA Thresholds (hours)
    SLA_CRITICAL_HOURS: int = 2
    SLA_HIGH_HOURS: int = 8
    SLA_MEDIUM_HOURS: int = 24
    SLA_LOW_HOURS: int = 72

    @model_validator(mode="after")
    def resolve_database_url(self) -> "Settings":
        """
        If NEON_DATABASE_URL is set, override DATABASE_URL with it.
        Uses model_validator(after) so both fields are already populated.
        The old field_validator(before) was silently broken — sibling fields
        are not yet available in 'before' mode.
        """
        if self.NEON_DATABASE_URL:
            self.DATABASE_URL = self.NEON_DATABASE_URL
        return self

    @property
    def effective_database_url(self) -> str:
        """Return the active database URL (Neon takes priority)."""
        return self.DATABASE_URL

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "case_sensitive": True}


@lru_cache()
def get_settings() -> Settings:
    """Cached settings factory — instantiated once per process."""
    return Settings()


settings = get_settings()
