from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./roboforge.db"
    jwt_secret: str = "change_me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7
    razorpay_key_id: str = "rzp_test_xxxxx"
    razorpay_key_secret: str = "xxxxx"
    razorpay_webhook_secret: str = "xxxxx"
    frontend_url: str = "http://localhost:3000"
    backend_cors_origins: list[str] = ["http://localhost:3000"]
    storage_backend: str = "local"
    local_storage_root: str = "storage"
    local_storage_path: str = "storage"
    email_mode: str = "log"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("backend_cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
