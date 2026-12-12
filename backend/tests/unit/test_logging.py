from app.core.logging import _redact


def test_secret_fields_redacted():
    event = _redact(None, "info", {"event": "x", "api_key": "abc", "pin": "1234", "path": "/p"})
    assert event == {"event": "x", "api_key": "[REDACTED]", "pin": "[REDACTED]", "path": "/p"}
