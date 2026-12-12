import pytest
from pydantic import ValidationError

from app.core.config import Settings

VALID = {"DATABASE_URL": "postgresql+psycopg://u@h/db", "LOG_LEVEL": "INFO",
         "CORS_ORIGINS": "http://a.test, http://b.test", "PAGE_SIZE_DEFAULT": "10", "PAGE_SIZE_MAX": "50"}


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
