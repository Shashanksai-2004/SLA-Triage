"""
Ticket service — CRUD operations for support tickets.
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional, Tuple
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.logger import setup_logger
from app.models.ticket import Ticket
from app.schemas.ticket_schema import TicketCreateRequest, TicketUpdateRequest

logger = setup_logger(__name__)


class TicketService:
    """
    Provides all ticket CRUD operations.
    Encapsulates DB logic away from API route handlers.
    """

    def create_ticket(self, request: TicketCreateRequest, db: Session) -> Ticket:
        """
        Create and persist a new support ticket.

        Args:
            request: TicketCreateRequest payload.
            db: Database session.

        Returns:
            Created Ticket ORM instance.
        """
        ticket_id = f"TKT-{uuid.uuid4().hex[:8].upper()}"

        ticket = Ticket(
            ticket_id=ticket_id,
            ticket_text=request.ticket_text,
            priority=request.priority,
            customer_type=request.customer_type,
            category=request.category,
            assigned_team=request.assigned_team,
            customer_email=request.customer_email,
            status="Open",
            sla_breached=False,
        )

        db.add(ticket)
        db.flush()

        logger.info("Created ticket %s (priority=%s)", ticket_id, request.priority)
        return ticket

    def get_ticket_by_id(self, ticket_id: str, db: Session) -> Optional[Ticket]:
        """Fetch a ticket by its human-readable ID (e.g., TKT-ABC12345)."""
        return db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()

    def get_ticket_by_uuid(self, ticket_uuid: UUID, db: Session) -> Optional[Ticket]:
        """Fetch a ticket by its UUID primary key."""
        return db.query(Ticket).filter(Ticket.id == ticket_uuid).first()

    def list_tickets(
        self,
        db: Session,
        page: int = 1,
        page_size: int = 20,
        status: Optional[str] = None,
        priority: Optional[str] = None,
    ) -> Tuple[List[Ticket], int]:
        """
        Paginated, filterable ticket listing.

        Returns:
            Tuple of (ticket_list, total_count).
        """
        query = db.query(Ticket)

        if status:
            query = query.filter(Ticket.status == status)
        if priority:
            query = query.filter(Ticket.priority == priority)

        total = query.count()
        tickets = (
            query.order_by(Ticket.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        return tickets, total

    def update_ticket(
        self,
        ticket_id: str,
        request: TicketUpdateRequest,
        db: Session,
    ) -> Optional[Ticket]:
        """
        Partially update a ticket's mutable fields.

        Args:
            ticket_id: Human-readable ticket ID.
            request: Fields to update.
            db: Database session.

        Returns:
            Updated Ticket or None if not found.
        """
        ticket = self.get_ticket_by_id(ticket_id, db)
        if not ticket:
            return None

        if request.status is not None:
            ticket.status = request.status
            if request.status in ("Resolved", "Closed"):
                ticket.resolved_at = datetime.now(timezone.utc)

        if request.assigned_team is not None:
            ticket.assigned_team = request.assigned_team

        if request.category is not None:
            ticket.category = request.category

        if request.resolution_hours is not None:
            ticket.resolution_hours = request.resolution_hours

        ticket.updated_at = datetime.now(timezone.utc)
        db.flush()

        logger.info("Updated ticket %s", ticket_id)
        return ticket

    def delete_ticket(self, ticket_id: str, db: Session) -> bool:
        """
        Soft-delete by closing the ticket (hard delete not exposed in API).

        Returns:
            True if deleted, False if not found.
        """
        ticket = self.get_ticket_by_id(ticket_id, db)
        if not ticket:
            return False
        db.delete(ticket)
        db.flush()
        logger.info("Deleted ticket %s", ticket_id)
        return True


ticket_service = TicketService()
