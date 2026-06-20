"""
ORM models for ML predictions and API audit logs.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Prediction(Base):
    """
    Stores ML model predictions associated with a ticket.
    One-to-one relationship with Ticket.
    """

    __tablename__ = "predictions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ticket_id = Column(
        UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    # Model outputs
    predicted_category = Column(String(100), nullable=True)
    recommended_team = Column(String(100), nullable=True)
    sla_breach_probability = Column(Float, nullable=False)
    predicted_resolution_hours = Column(Float, nullable=False)

    # Model metadata
    model_version = Column(String(50), nullable=True, default="1.0.0")
    confidence_score = Column(Float, nullable=True)

    # Timestamps
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
    processing_time_ms = Column(Float, nullable=True)

    # Relationship
    ticket = relationship("Ticket", back_populates="prediction")

    def __repr__(self) -> str:
        return (
            f"<Prediction ticket_id={self.ticket_id} "
            f"sla_prob={self.sla_breach_probability:.2f}>"
        )


class ApiLog(Base):
    """
    Audit log for all API requests.
    Enables monitoring, debugging, and usage analytics.
    """

    __tablename__ = "api_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    request_id = Column(String(64), nullable=False, index=True)
    endpoint = Column(String(255), nullable=False, index=True)
    method = Column(String(10), nullable=False)
    status_code = Column(Integer, nullable=True)
    request_body = Column(Text, nullable=True)
    response_body = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    processing_time_ms = Column(Float, nullable=True)
    client_ip = Column(String(50), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )

    def __repr__(self) -> str:
        return (
            f"<ApiLog endpoint={self.endpoint} "
            f"status={self.status_code} id={self.request_id}>"
        )
