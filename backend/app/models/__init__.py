"""
Models package — import all ORM models here so SQLAlchemy metadata
and Alembic can discover them without explicit imports at the call site.
"""

from app.models.ticket import Ticket  # noqa: F401
from app.models.prediction import Prediction, ApiLog  # noqa: F401
