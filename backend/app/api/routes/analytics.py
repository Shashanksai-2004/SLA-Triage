"""
/analytics endpoint — aggregated KPI and trend data for dashboard consumption.
"""

from typing import Any, Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session


from app.core.database import get_db
from app.core.logger import setup_logger
from app.schemas.prediction_schema import AnalyticsSummary
from app.services.analytics_service import analytics_service

logger = setup_logger(__name__)
router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get(
    "/summary",
    response_model=AnalyticsSummary,
    summary="Executive KPI summary",
)
def get_summary(db: Session = Depends(get_db)) -> AnalyticsSummary:
    """
    Return high-level KPIs:
    - Total / Open / Closed / In-Progress tickets
    - SLA breach count and rate
    - Average resolution time
    - Today's ticket count
    - High-risk ticket count
    """
    return analytics_service.get_summary(db)


@router.get(
    "/team-performance",
    response_model=List[Dict[str, Any]],
    summary="Per-team resolution and SLA metrics",
)
def get_team_performance(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """Return resolution time and SLA breach rates grouped by support team."""
    return analytics_service.get_team_performance(db)


@router.get(
    "/category-stats",
    response_model=List[Dict[str, Any]],
    summary="Per-category ticket volume and breach rates",
)
def get_category_stats(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """Return volume, average resolution, and breach rate per category."""
    return analytics_service.get_category_stats(db)


@router.get(
    "/volume-trend",
    response_model=List[Dict[str, Any]],
    summary="Daily ticket volume for the past N days",
)
def get_volume_trend(
    days: int = 30,
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    """Return daily ticket counts for trend analysis."""
    return analytics_service.get_volume_trend(db, days=days)


@router.get(
    "/priority-distribution",
    response_model=List[Dict[str, Any]],
    summary="Ticket distribution by priority",
)
def get_priority_distribution(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """Return ticket counts grouped by priority level."""
    return analytics_service.get_priority_distribution(db)


@router.get(
    "/hourly-volume",
    response_model=List[Dict[str, Any]],
    summary="Average ticket volume by hour of day",
)
def get_hourly_volume(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """Return total ticket counts per hour of day (UTC)."""
    return analytics_service.get_hourly_volume(db)
