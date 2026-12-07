import secrets
from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "CampusGrid API"
    # Default production so /docs stays closed unless operators opt into development.
    environment: str = "production"
    # Off by default so a shipped API cannot mint demo desks without explicit opt-in.
    demo_mode: bool = False
    # No fixed signing key in source. Prefer SECRET_KEY from the environment;
    # otherwise an ephemeral per-process key is generated (tokens reset on restart).
    secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(48))
    access_token_expire_minutes: int = 60 * 12
    database_url: str = "sqlite:///./campusgrid.db"
    cors_origins: str = "http://127.0.0.1:4317,http://localhost:4317,http://127.0.0.1:8088,http://localhost:8088"
    network_provider: str = "mock"  # mock | live
    institution_name: str = "CampusGrid University"
    uplink_mbps: float = 1000
    # First-boot operator account. Required when the database has no users yet.
    admin_email: str = "admin@campusgrid.local"
    admin_password: str = "ChangeMeNow!123"
    admin_name: str = "CampusGrid Admin"
    lab_incharge_email: str = "lab@campusgrid.local"
    lab_incharge_password: str = "ChangeMeNow!123"
    lab_incharge_name: str = "Lab Incharge"

    @field_validator("secret_key", mode="before")
    @classmethod
    def reject_empty_or_placeholder(cls, value: object) -> object:
        if value is None:
            return secrets.token_urlsafe(48)
        if isinstance(value, str) and (not value.strip() or "change-me" in value.lower()):
            return secrets.token_urlsafe(48)
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
