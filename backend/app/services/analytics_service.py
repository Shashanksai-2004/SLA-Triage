"""
Analytics service — aggregates KPIs and trend data from the database.
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.logger import setup_logger
from app.models.ticket import Ticket
from app.schemas.prediction_schema import AnalyticsSummary

logger = setup_logger(__name__)


class AnalyticsService:
    """
    Provides business intelligence metrics and aggregate queries.
    All queries are optimized for PostgreSQL with proper indexing.
    """

    def get_summary(self, db: Session) -> AnalyticsSummary:
        """
        Compute high-level KPI summary for the executive dashboard.

        Returns:
            AnalyticsSummary with key metrics.
        """
        today_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        )

        totals = db.query(
            func.count(Ticket.id).label("total"),
            func.count(Ticket.id).filter(Ticket.status == "Open").label("open"),
            func.count(Ticket.id).filter(Ticket.status.in_(["Resolved", "Closed"])).label("closed"),
            func.count(Ticket.id).filter(Ticket.status == "In Progress").label("in_progress"),
            func.count(Ticket.id).filter(Ticket.sla_breached.is_(True)).label("breaches"),
            func.avg(Ticket.resolution_hours).label("avg_hours"),
            func.count(Ticket.id).filter(Ticket.created_at >= today_start).label("today"),
            func.count(Ticket.id).filter(
                Ticket.priority.in_(["Critical", "High"])
            ).label("high_risk"),
        ).one()

        total = totals.total or 0
        breaches = totals.breaches or 0
        breach_rate = round(breaches / total * 100, 2) if total else 0.0

        return AnalyticsSummary(
            total_tickets=total,
            open_tickets=totals.open or 0,
            closed_tickets=totals.closed or 0,
            in_progress_tickets=totals.in_progress or 0,
            sla_breaches=breaches,
            sla_breach_rate=breach_rate,
            avg_resolution_hours=round(float(totals.avg_hours), 2) if totals.avg_hours else None,
            tickets_today=totals.today or 0,
            high_risk_tickets=totals.high_risk or 0,
        )

    def get_team_performance(self, db: Session) -> List[Dict[str, Any]]:
        """
        Aggregate team-level resolution and breach statistics.

        Returns:
            List of dicts with team performance metrics.
        """
        rows = db.execute(
            text("""
                SELECT
                    assigned_team,
                    COUNT(*) AS total_tickets,
                    AVG(resolution_hours) AS avg_resolution_hours,
                    SUM(CASE WHEN sla_breached THEN 1 ELSE 0 END) AS sla_breaches,
                    ROUND(
                        100.0 * SUM(CASE WHEN sla_breached THEN 1 ELSE 0 END)
                        / NULLIF(COUNT(*), 0), 2
                    ) AS breach_rate_pct
                FROM tickets
                WHERE assigned_team IS NOT NULL
                GROUP BY assigned_team
                ORDER BY breach_rate_pct DESC
            """)
        ).fetchall()

        return [
            {
                "team": r[0],
                "total_tickets": r[1],
                "avg_resolution_hours": round(float(r[2]), 2) if r[2] else None,
                "sla_breaches": r[3],
                "breach_rate_pct": float(r[4]) if r[4] else 0.0,
            }
            for r in rows
        ]

    def get_category_stats(self, db: Session) -> List[Dict[str, Any]]:
        """
        Return per-category ticket volume, resolution time, and breach rate.
        """
        rows = db.execute(
            text("""
                SELECT
                    category,
                    COUNT(*) AS total,
                    AVG(resolution_hours) AS avg_hours,
                    ROUND(
                        100.0 * SUM(CASE WHEN sla_breached THEN 1 ELSE 0 END)
                        / NULLIF(COUNT(*), 0), 2
                    ) AS breach_pct
                FROM tickets
                WHERE category IS NOT NULL
                GROUP BY category
                ORDER BY total DESC
            """)
        ).fetchall()

        return [
            {
                "category": r[0],
                "total": r[1],
                "avg_hours": round(float(r[2]), 2) if r[2] else None,
                "breach_pct": float(r[3]) if r[3] else 0.0,
            }
            for r in rows
        ]

    def get_volume_trend(
        self, db: Session, days: int = 30
    ) -> List[Dict[str, Any]]:
        """
        Daily ticket volume for the past N days.

        Returns:
            List of {date, count} dicts ordered chronologically.
        """
        start_date = datetime.now(timezone.utc) - timedelta(days=days)

        rows = db.execute(
            text("""
                SELECT
                    DATE(created_at AT TIME ZONE 'UTC') AS day,
                    COUNT(*) AS ticket_count
                FROM tickets
                WHERE created_at >= :start_date
                GROUP BY day
                ORDER BY day ASC
            """),
            {"start_date": start_date},
        ).fetchall()

        return [{"date": str(r[0]), "count": r[1]} for r in rows]

    def get_priority_distribution(self, db: Session) -> List[Dict[str, Any]]:
        """Return ticket counts grouped by priority."""
        rows = db.execute(
            text("""
                SELECT priority, COUNT(*) AS total
                FROM tickets
                GROUP BY priority
                ORDER BY total DESC
            """)
        ).fetchall()

        return [{"priority": r[0], "count": r[1]} for r in rows]

    def get_hourly_volume(self, db: Session) -> List[Dict[str, Any]]:
        """Return average ticket volume by hour of day (UTC)."""
        rows = db.execute(
            text("""
                SELECT
                    EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC')::INT AS hour,
                    COUNT(*) AS total
                FROM tickets
                GROUP BY hour
                ORDER BY hour
            """)
        ).fetchall()

        return [{"hour": r[0], "count": r[1]} for r in rows]


analytics_service = AnalyticsService()
