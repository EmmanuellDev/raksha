import pytest
from pydantic import ValidationError

from app.core.config import Settings

VALID = {"DATABASE_URL": "postgresql+psycopg://u@h/db", "LOG_LEVEL": "INFO",
         "CORS_ORIGINS": "http://a.test, http://b.test", "PAGE_SIZE_DEFAULT": "10", "PAGE_SIZE_MAX": "50",
         "JWT_SECRET": "x" * 40, "JWT_ALGORITHM": "HS256", "JWT_ACCESS_TTL_MINUTES": "15",
         "JWT_REFRESH_TTL_DAYS": "30", "PIN_MIN_LENGTH": "4", "PIN_MAX_LENGTH": "6", "PIN_MAX_ATTEMPTS": "5",
         "PIN_LOCK_MINUTES": "15", "BCRYPT_ROUNDS": "4", "REFRESH_COOKIE_NAME": "rf",
         "REFRESH_COOKIE_SECURE": "false", "REFRESH_COOKIE_SAMESITE": "lax",
         "FIREBASE_PROJECT_ID": "proj", "FIREBASE_SERVICE_ACCOUNT_PATH": "sa.json",
         "RISK_MODEL_BASE_URL": "http://localhost:8020", "PROVIDER_TIMEOUT_SECONDS": "20"}


def _build(monkeypatch, values: dict) -> Settings:
    for key in VALID:
        monkeypatch.delenv(key, raising=False)
    for key, value in values.items():
        monkeypatch.setenv(key, value)
    return Settings(_env_file=None)  # type: ignore[call-arg]


def test_valid_settings_parse_origins(monkeypatch):
    settings = _build(monkeypatch, VALID)
    assert settings.CORS_ORIGINS == ["http://a.test", "http://b.test"]


@pytest.mark.parametrize("missing", list(VALID))
def test_every_key_is_required(monkeypatch, missing):
    with pytest.raises(ValidationError):
        _build(monkeypatch, {k: v for k, v in VALID.items() if k != missing})


def test_max_page_size_below_default_rejected(monkeypatch):
    with pytest.raises(ValidationError):
        _build(monkeypatch, {**VALID, "PAGE_SIZE_MAX": "5"})


def test_bad_log_level_rejected(monkeypatch):
    with pytest.raises(ValidationError):
        _build(monkeypatch, {**VALID, "LOG_LEVEL": "LOUD"})


@pytest.mark.parametrize("override", [
    {"JWT_SECRET": "too-short"},
    {"JWT_ALGORITHM": "none"},
    {"PIN_MIN_LENGTH": "6", "PIN_MAX_LENGTH": "4"},
    {"REFRESH_COOKIE_SAMESITE": "none", "REFRESH_COOKIE_SECURE": "false"},
])
def test_auth_settings_rejected(monkeypatch, override):
    with pytest.raises(ValidationError):
        _build(monkeypatch, {**VALID, **override})


def test_samesite_none_allowed_with_secure(monkeypatch):
    settings = _build(monkeypatch, {**VALID, "REFRESH_COOKIE_SAMESITE": "none", "REFRESH_COOKIE_SECURE": "true"})
    assert settings.REFRESH_COOKIE_SECURE is True
