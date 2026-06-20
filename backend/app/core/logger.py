"""
Structured logging module with JSON formatting.
Supports console, file, and optional database sink.
"""

import json
import logging
import sys
import traceback
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from uuid import uuid4


class JSONFormatter(logging.Formatter):
    """Custom JSON log formatter for structured logging."""

    def format(self, record: logging.LogRecord) -> str:
        log_entry: Dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }

        # Attach extra fields if present
        for key in ("request_id", "user_id", "ticket_id", "duration_ms", "endpoint"):
            if hasattr(record, key):
                log_entry[key] = getattr(record, key)

        if record.exc_info:
            log_entry["exception"] = traceback.format_exception(*record.exc_info)

        return json.dumps(log_entry)


def setup_logger(name: str, level: str = "INFO") -> logging.Logger:
    """
    Configure and return a named logger with JSON formatting.

    Args:
        name: Logger name (typically __name__).
        level: Log level string (DEBUG, INFO, WARNING, ERROR, CRITICAL).

    Returns:
        Configured Logger instance.
    """
    logger = logging.getLogger(name)

    if logger.handlers:
        # Avoid adding duplicate handlers on re-import
        return logger

    logger.setLevel(getattr(logging, level.upper(), logging.INFO))

    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(JSONFormatter())
    logger.addHandler(console_handler)

    # Prevent propagation to root logger
    logger.propagate = False

    return logger


def get_request_logger(
    request_id: Optional[str] = None,
    endpoint: Optional[str] = None,
) -> logging.LoggerAdapter:
    """
    Return a LoggerAdapter enriched with request context.

    Args:
        request_id: Unique request identifier.
        endpoint: API endpoint being called.

    Returns:
        LoggerAdapter with extra context fields.
    """
    base_logger = setup_logger("api.requests")
    extra: Dict[str, Any] = {
        "request_id": request_id or str(uuid4()),
        "endpoint": endpoint or "unknown",
    }
    return logging.LoggerAdapter(base_logger, extra)


# Module-level default logger
logger = setup_logger("smart_triage")
