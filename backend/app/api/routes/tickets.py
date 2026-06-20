"""
/tickets endpoint — create, list, retrieve, and update support tickets.
"""

import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.logger import setup_logger
from app.schemas.prediction_schema import PredictRequest
from app.schemas.ticket_schema import (
    TicketCreateRequest,
    TicketListResponse,
    TicketResponse,
    TicketUpdateRequest,
)
from app.services.prediction_service import prediction_service
from app.services.ticket_service import ticket_service

logger = setup_logger(__name__)
router = APIRouter(prefix="/tickets", tags=["Tickets"])


@router.post(
    "",
    response_model=TicketResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new support ticket with auto-predictions",
)
def create_ticket(
    payload: TicketCreateRequest,
    db: Session = Depends(get_db),
) -> TicketResponse:
    """
    Creates a ticket and automatically runs ML inference.
    The predicted category and team are stored on the ticket.
    """
    # 1. Create the ticket record
    ticket = ticket_service.create_ticket(payload, db)

    # 2. Auto-run ML prediction
    try:
        pred_request = PredictRequest(
            priority=payload.priority,
            customer_type=payload.customer_type,
            ticket_text=payload.ticket_text,
            category=payload.category,
        )
        prediction = prediction_service.predict(
            request=pred_request,
            db=db,
            ticket_db_id=ticket.id,
        )

        # Update ticket with model predictions
        ticket.category = ticket.category or prediction.predicted_category
        ticket.assigned_team = ticket.assigned_team or prediction.recommended_team
        db.flush()

        logger.info(
            "Ticket %s created with prediction (sla_prob=%.2f)",
            ticket.ticket_id,
            prediction.sla_breach_probability,
        )
    except Exception as exc:
        logger.warning("Auto-prediction failed for %s: %s", ticket.ticket_id, exc)

    return TicketResponse.model_validate(ticket)


@router.get(
    "",
    response_model=TicketListResponse,
    summary="List tickets with optional filters and pagination",
)
def list_tickets(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter by status"),
    priority: Optional[str] = Query(None, description="Filter by priority"),
    db: Session = Depends(get_db),
) -> TicketListResponse:
    """Return a paginated, filtered list of tickets."""
    tickets, total = ticket_service.list_tickets(
        db=db,
        page=page,
        page_size=page_size,
        status=status,
        priority=priority,
    )

    return TicketListResponse(
        tickets=[TicketResponse.model_validate(t) for t in tickets],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=math.ceil(total / page_size) if total else 0,
    )


@router.get(
    "/{ticket_id}",
    response_model=TicketResponse,
    summary="Get a specific ticket by ID",
)
def get_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
) -> TicketResponse:
    """Retrieve a single ticket by its human-readable ID (e.g., TKT-ABC12345)."""
    ticket = ticket_service.get_ticket_by_id(ticket_id, db)
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found.",
        )
    return TicketResponse.model_validate(ticket)


@router.patch(
    "/{ticket_id}",
    response_model=TicketResponse,
    summary="Update ticket status, category, or team",
)
def update_ticket(
    ticket_id: str,
    payload: TicketUpdateRequest,
    db: Session = Depends(get_db),
) -> TicketResponse:
    """Partially update a ticket's mutable fields."""
    ticket = ticket_service.update_ticket(ticket_id, payload, db)
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found.",
        )
    return TicketResponse.model_validate(ticket)
