"""Application settings. Every value comes from the environment; none has a default."""

from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=True)

    DATABASE_URL: str = Field(min_length=1)
    LOG_LEVEL: str = Field(pattern="^(DEBUG|INFO|WARNING|ERROR)$")
    CORS_ORIGINS: Annotated[list[str], NoDecode]
    PAGE_SIZE_DEFAULT: int = Field(gt=0)
    PAGE_SIZE_MAX: int = Field(gt=0)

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


def load_settings(env_file: str = ".env") -> Settings:
    """Build settings from env vars and the given .env file. Raises ValidationError if any key is missing."""
    return Settings(_env_file=env_file)  # type: ignore[call-arg]
