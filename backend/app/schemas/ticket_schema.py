"""
Pydantic schemas for ticket request/response validation.
Separate schemas for create, update, and response payloads.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


# ─── Enums as Literals ──────────────────────────────────────────────────────

PRIORITY_VALUES = ("Low", "Medium", "High", "Critical")
CUSTOMER_TYPE_VALUES = ("Free", "Standard", "Premium", "Enterprise")
STATUS_VALUES = ("Open", "In Progress", "Resolved", "Closed")


# ─── Request Schemas ─────────────────────────────────────────────────────────


class TicketCreateRequest(BaseModel):
    """Payload for creating a new support ticket."""

    ticket_text: str = Field(
        ...,
        min_length=10,
        max_length=5000,
        description="Description of the support issue.",
        examples=["Database connection timeout on production cluster"],
    )
    priority: str = Field(..., description="Ticket priority level.")
    customer_type: str = Field(..., description="Customer subscription tier.")
    category: Optional[str] = Field(None, description="Ticket category (auto-predicted if omitted).")
    assigned_team: Optional[str] = Field(None, description="Target support team.")
    customer_email: Optional[str] = Field(None, description="Customer contact email.")

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        if v not in PRIORITY_VALUES:
            raise ValueError(f"priority must be one of {PRIORITY_VALUES}")
        return v

    @field_validator("customer_type")
    @classmethod
    def validate_customer_type(cls, v: str) -> str:
        if v not in CUSTOMER_TYPE_VALUES:
            raise ValueError(f"customer_type must be one of {CUSTOMER_TYPE_VALUES}")
        return v

    model_config = {"json_schema_extra": {
        "example": {
            "ticket_text": "Cannot connect to the database. Connection timeout after 30s.",
            "priority": "High",
            "customer_type": "Enterprise",
            "category": None,
        }
    }}


class TicketUpdateRequest(BaseModel):
    """Payload for updating an existing ticket."""

    status: Optional[str] = None
    assigned_team: Optional[str] = None
    category: Optional[str] = None
    resolution_hours: Optional[float] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in STATUS_VALUES:
            raise ValueError(f"status must be one of {STATUS_VALUES}")
        return v


# ─── Response Schemas ─────────────────────────────────────────────────────────


class TicketResponse(BaseModel):
    """Full ticket response including prediction data."""

    id: UUID
    ticket_id: str
    ticket_text: str
    priority: str
    customer_type: str
    category: Optional[str]
    assigned_team: Optional[str]
    status: str
    sla_breached: bool
    created_at: datetime
    updated_at: Optional[datetime]
    resolved_at: Optional[datetime]
    resolution_hours: Optional[float]

    model_config = {"from_attributes": True}


class TicketListResponse(BaseModel):
    """Paginated list of tickets."""

    tickets: list[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
