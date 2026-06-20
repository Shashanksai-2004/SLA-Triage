"""
Pydantic schemas for prediction request and response payloads.
"""

from typing import Optional
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    """
    Input payload for the /predict endpoint.
    Minimum viable input: priority + customer_type + ticket_text.
    """

    priority: str = Field(
        ...,
        description="Ticket priority: Low, Medium, High, Critical",
        examples=["High"],
    )
    customer_type: str = Field(
        ...,
        description="Customer tier: Free, Standard, Premium, Enterprise",
        examples=["Enterprise"],
    )
    ticket_text: str = Field(
        ...,
        min_length=5,
        max_length=5000,
        description="Raw support ticket description.",
        examples=["Database connection timeout issue on production server"],
    )
    category: Optional[str] = Field(
        None,
        description="Optional: provide if known, else model will predict.",
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "priority": "High",
                "customer_type": "Premium",
                "ticket_text": "Database connection timeout issue on the main cluster",
            }
        }
    }


class PredictResponse(BaseModel):
    """
    ML prediction response payload.
    """

    predicted_category: str = Field(..., description="Predicted ticket category.")
    recommended_team: str = Field(..., description="Recommended support team.")
    sla_breach_probability: float = Field(
        ..., ge=0.0, le=1.0, description="Probability of SLA breach (0–1)."
    )
    predicted_resolution_hours: float = Field(
        ..., ge=0.0, description="Estimated time to resolve in hours."
    )
    risk_level: str = Field(..., description="Risk classification: Low, Medium, High, Critical.")
    model_version: str = Field(default="1.0.0", description="Model version used for prediction.")
    processing_time_ms: Optional[float] = Field(None, description="Inference latency in ms.")

    @property
    def is_high_risk(self) -> bool:
        return self.sla_breach_probability >= 0.7


class AnalyticsSummary(BaseModel):
    """High-level analytics summary returned by /analytics endpoint."""

    total_tickets: int
    open_tickets: int
    closed_tickets: int
    in_progress_tickets: int
    sla_breaches: int
    sla_breach_rate: float
    avg_resolution_hours: Optional[float]
    tickets_today: int
    high_risk_tickets: int
