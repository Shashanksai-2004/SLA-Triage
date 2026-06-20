"""
ORM model for support tickets.
Maps to the `tickets` PostgreSQL table.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Ticket(Base):
    """
    Core support ticket entity.

    Stores all incoming ticket data plus resolved metadata
    when the ticket is closed.
    """

    __tablename__ = "tickets"

    # Primary Key
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    ticket_id = Column(String(50), unique=True, nullable=False, index=True)

    # Ticket Content
    ticket_text = Column(Text, nullable=False)
    category = Column(String(100), nullable=True, index=True)
    priority = Column(
        Enum("Low", "Medium", "High", "Critical", name="priority_enum"),
        nullable=False,
        index=True,
    )

    # Customer Info
    customer_type = Column(
        Enum("Free", "Standard", "Premium", "Enterprise", name="customer_type_enum"),
        nullable=False,
    )
    customer_email = Column(String(255), nullable=True)

    # Assignment
    assigned_team = Column(String(100), nullable=True, index=True)

    # Lifecycle
    status = Column(
        Enum("Open", "In Progress", "Resolved", "Closed", name="status_enum"),
        nullable=False,
        default="Open",
        index=True,
    )
    sla_breached = Column(Boolean, nullable=False, default=False)

    # Timestamps
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=True,
        onupdate=lambda: datetime.now(timezone.utc),
    )
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Resolution Metrics
    resolution_hours = Column(Float, nullable=True)

    # Relationships
    prediction = relationship(
        "Prediction",
        back_populates="ticket",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Ticket id={self.ticket_id} priority={self.priority} status={self.status}>"

    @property
    def is_high_risk(self) -> bool:
        """Return True if ticket is Critical or High priority."""
        return self.priority in ("Critical", "High")
