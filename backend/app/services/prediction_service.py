"""
Prediction service — orchestrates ML inference and persists results.
"""

import time
from typing import Any, Dict, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.logger import setup_logger
from app.ml.inference import inference_engine
from app.models.prediction import Prediction
from app.schemas.prediction_schema import PredictRequest, PredictResponse

logger = setup_logger(__name__)


class PredictionService:
    """
    Handles prediction request lifecycle:
    1. Call inference engine
    2. Persist result to DB
    3. Return structured response
    """

    def predict(
        self,
        request: PredictRequest,
        db: Session,
        ticket_db_id: Optional[UUID] = None,
    ) -> PredictResponse:
        """
        Run ML inference on a ticket and optionally persist the prediction.

        Args:
            request: PredictRequest payload.
            db: Active database session.
            ticket_db_id: FK to tickets table if associated.

        Returns:
            PredictResponse with all prediction fields.
        """
        start = time.monotonic()

        result: Dict[str, Any] = inference_engine.run_full_inference(
            priority=request.priority,
            customer_type=request.customer_type,
            ticket_text=request.ticket_text,
            category=request.category,
        )

        processing_ms = (time.monotonic() - start) * 1000

        # Persist prediction if a ticket ID is provided
        if ticket_db_id:
            self._save_prediction(db, ticket_db_id, result, processing_ms)

        return PredictResponse(
            predicted_category=result["predicted_category"],
            recommended_team=result["recommended_team"],
            sla_breach_probability=result["sla_breach_probability"],
            predicted_resolution_hours=result["predicted_resolution_hours"],
            risk_level=result["risk_level"],
            model_version=result["model_version"],
            processing_time_ms=round(processing_ms, 2),
        )

    @staticmethod
    def _save_prediction(
        db: Session,
        ticket_id: UUID,
        result: Dict[str, Any],
        processing_ms: float,
    ) -> None:
        """Persist a prediction record linked to a ticket."""
        try:
            pred = Prediction(
                ticket_id=ticket_id,
                predicted_category=result["predicted_category"],
                recommended_team=result["recommended_team"],
                sla_breach_probability=result["sla_breach_probability"],
                predicted_resolution_hours=result["predicted_resolution_hours"],
                model_version=result["model_version"],
                processing_time_ms=processing_ms,
            )
            db.add(pred)
            db.flush()
            logger.info("Prediction persisted for ticket %s", ticket_id)
        except Exception as exc:
            logger.error("Failed to persist prediction: %s", exc)


prediction_service = PredictionService()
