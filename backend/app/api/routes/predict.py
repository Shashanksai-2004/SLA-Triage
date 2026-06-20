"""
/predict endpoint — runs ML inference on a ticket description.
"""

import time
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.logger import setup_logger
from app.models.prediction import ApiLog
from app.schemas.prediction_schema import PredictRequest, PredictResponse
from app.services.prediction_service import prediction_service

logger = setup_logger(__name__)
router = APIRouter(prefix="/predict", tags=["Predictions"])


@router.post(
    "",
    response_model=PredictResponse,
    summary="Run ML inference on a support ticket",
    status_code=status.HTTP_200_OK,
)
def predict_ticket(
    payload: PredictRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> PredictResponse:
    """
    Accepts a support ticket description and returns:
    - Predicted Category
    - Recommended Support Team
    - SLA Breach Probability (0–1)
    - Predicted Resolution Time (hours)
    - Risk Level (Low/Medium/High/Critical)

    This endpoint is idempotent — it does not create a ticket record.
    Use POST /tickets to persist the ticket and link a prediction.
    """
    request_id = str(uuid4())
    start = time.monotonic()
    client_ip = request.client.host if request.client else "unknown"

    logger.info(
        "Prediction request received",
        extra={"request_id": request_id, "endpoint": "/predict"},
    )

    try:
        response = prediction_service.predict(
            request=payload,
            db=db,
            ticket_db_id=None,
        )

        processing_ms = (time.monotonic() - start) * 1000
        _log_api_call(
            db=db,
            request_id=request_id,
            endpoint="/predict",
            method="POST",
            status_code=200,
            processing_ms=processing_ms,
            client_ip=client_ip,
        )

        return response

    except Exception as exc:
        logger.error("Prediction failed: %s", exc, extra={"request_id": request_id})
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed: {str(exc)}",
        )


def _log_api_call(
    db: Session,
    request_id: str,
    endpoint: str,
    method: str,
    status_code: int,
    processing_ms: float,
    client_ip: str,
) -> None:
    """Persist an API audit log entry."""
    try:
        log = ApiLog(
            request_id=request_id,
            endpoint=endpoint,
            method=method,
            status_code=status_code,
            processing_time_ms=processing_ms,
            client_ip=client_ip,
        )
        db.add(log)
        db.flush()
    except Exception as exc:
        logger.warning("Failed to write API log: %s", exc)
