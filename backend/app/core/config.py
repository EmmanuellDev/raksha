"""Application settings. Every value comes from the environment; none has a default."""

from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=True)

    DATABASE_URL: str = Field(min_length=1)
    LOG_LEVEL: str = Field(pattern="^(DEBUG|INFO|WARNING|ERROR)$")
    CORS_ORIGINS: Annotated[list[str], NoDecode]
    PAGE_SIZE_DEFAULT: int = Field(gt=0)
    PAGE_SIZE_MAX: int = Field(gt=0)

    JWT_SECRET: str = Field(min_length=32)
    JWT_ALGORITHM: Literal["HS256"]
    JWT_ACCESS_TTL_MINUTES: int = Field(gt=0)
    JWT_REFRESH_TTL_DAYS: int = Field(gt=0)
    PIN_MIN_LENGTH: int = Field(ge=4)
    PIN_MAX_LENGTH: int = Field(ge=4)
    PIN_MAX_ATTEMPTS: int = Field(gt=0)
    PIN_LOCK_MINUTES: int = Field(gt=0)
    BCRYPT_ROUNDS: int = Field(ge=4, le=16)
    REFRESH_COOKIE_NAME: str = Field(min_length=1)
    REFRESH_COOKIE_SECURE: bool
    REFRESH_COOKIE_SAMESITE: Literal["lax", "strict", "none"]

    RISK_MODEL_BASE_URL: str = Field(pattern=r"^https?://")
    PROVIDER_TIMEOUT_SECONDS: float = Field(gt=0)

    FIREBASE_PROJECT_ID: str = Field(min_length=1)
    FIREBASE_SERVICE_ACCOUNT_PATH: str = Field(min_length=1)

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [o.strip() for o in value.split(",") if o.strip()]
        return value

    @field_validator("PAGE_SIZE_MAX")
    @classmethod
    def _max_not_below_default(cls, value: int, info) -> int:
        default = info.data.get("PAGE_SIZE_DEFAULT")
        if default is not None and value < default:
            raise ValueError("PAGE_SIZE_MAX must be >= PAGE_SIZE_DEFAULT")
        return value

    @field_validator("PIN_MAX_LENGTH")
    @classmethod
    def _pin_max_not_below_min(cls, value: int, info) -> int:
        minimum = info.data.get("PIN_MIN_LENGTH")
        if minimum is not None and value < minimum:
            raise ValueError("PIN_MAX_LENGTH must be >= PIN_MIN_LENGTH")
        return value

    @model_validator(mode="after")
    def _samesite_none_needs_secure(self) -> "Settings":
        if self.REFRESH_COOKIE_SAMESITE == "none" and not self.REFRESH_COOKIE_SECURE:
            raise ValueError("REFRESH_COOKIE_SAMESITE=none requires REFRESH_COOKIE_SECURE=true")
        return self


def load_settings(env_file: str = ".env") -> Settings:
    """Build settings from env vars and the given .env file. Raises ValidationError if any key is missing."""
    return Settings(_env_file=env_file)  # type: ignore[call-arg]
