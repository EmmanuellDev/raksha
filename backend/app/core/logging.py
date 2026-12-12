"""Structured JSON logging with secret redaction."""
import logging
import sys

import structlog

_SECRET_MARKERS = ("key", "secret", "token", "password", "pin", "authorization")


def _redact(_logger: object, _method: str, event: dict) -> dict:
    for name in list(event):
        if any(marker in name.lower() for marker in _SECRET_MARKERS):
            event[name] = "[REDACTED]"
    return event


def configure_logging(level: str) -> None:
    logging.basicConfig(format="%(message)s", stream=sys.stdout, level=level)
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            _redact,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(logging.getLevelName(level)),
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=False,
    )


def get_logger(name: str) -> structlog.stdlib.BoundLogger:
    return structlog.get_logger(name)
