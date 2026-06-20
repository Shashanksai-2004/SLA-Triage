"""
ML Inference Engine — loads trained models from disk and runs predictions.
Implements a singleton pattern for model caching (loaded once at startup).
"""

import os
import time
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import joblib
import numpy as np

from app.core.config import settings
from app.core.logger import setup_logger

logger = setup_logger(__name__)


# ─── Category → Team Routing Map ─────────────────────────────────────────────

CATEGORY_TEAM_MAP: Dict[str, str] = {
    "Database": "Backend Team",
    "Network": "Infrastructure Team",
    "Authentication": "Security Team",
    "Billing": "Finance Team",
    "Performance": "Backend Team",
    "UI/UX": "Frontend Team",
    "API": "Backend Team",
    "Security": "Security Team",
    "Integration": "DevOps Team",
    "Data Loss": "Data Engineering Team",
    "Other": "General Support",
}

RISK_THRESHOLDS = {
    "Critical": 0.85,
    "High": 0.65,
    "Medium": 0.40,
    "Low": 0.0,
}


class ModelInferenceEngine:
    """
    Singleton inference engine that loads and caches all ML models.
    Thread-safe for concurrent FastAPI requests.
    """

    _instance: Optional["ModelInferenceEngine"] = None
    _initialized: bool = False

    def __new__(cls) -> "ModelInferenceEngine":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self) -> None:
        if self._initialized:
            return
        self._sla_model: Any = None
        self._resolution_model: Any = None
        self._category_model: Any = None
        self._tfidf: Any = None
        self._label_encoders: Dict[str, Any] = {}
        self._model_version: str = "1.0.0"
        self._load_all_models()
        ModelInferenceEngine._initialized = True

    def _load_all_models(self) -> None:
        """Load all model artifacts from the configured artifacts directory."""
        artifacts_dir = Path(settings.MODEL_PATH)

        try:
            self._sla_model = self._safe_load(artifacts_dir / settings.SLA_MODEL_FILE)
            self._resolution_model = self._safe_load(artifacts_dir / settings.RESOLUTION_MODEL_FILE)
            self._category_model = self._safe_load(artifacts_dir / settings.CATEGORY_MODEL_FILE)
            self._tfidf = self._safe_load(artifacts_dir / settings.TFIDF_VECTORIZER_FILE)
            self._label_encoders = self._safe_load(artifacts_dir / settings.LABEL_ENCODER_FILE) or {}
            logger.info("All ML models loaded successfully from %s", artifacts_dir)
        except Exception as exc:
            logger.error("Failed to load ML models: %s", exc)
            logger.warning("Inference engine running in FALLBACK mode.")

    @staticmethod
    def _safe_load(path: Path) -> Optional[Any]:
        """Load a joblib artifact, returning None if file missing."""
        if path.exists():
            artifact = joblib.load(path)
            logger.info("Loaded artifact: %s", path.name)
            return artifact
        logger.warning("Artifact not found: %s", path)
        return None

    def _encode_features(
        self,
        priority: str,
        customer_type: str,
        ticket_text: str,
        category: Optional[str] = None,
    ) -> np.ndarray:
        """
        Build the feature vector for SLA / resolution models.

        Feature order must match training pipeline:
        [priority_encoded, customer_type_encoded, text_tfidf_features...]
        """
        priority_enc = self._label_encoders.get("priority", {}).get(priority, 0)
        customer_enc = self._label_encoders.get("customer_type", {}).get(customer_type, 0)

        base_features = np.array([[priority_enc, customer_enc]])

        if self._tfidf is not None:
            text_features = self._tfidf.transform([ticket_text])
            import scipy.sparse as sp
            feature_vector = sp.hstack([sp.csr_matrix(base_features), text_features])
        else:
            feature_vector = base_features

        return feature_vector

    def predict_category(self, ticket_text: str) -> str:
        """
        Predict the ticket category from its text.

        Args:
            ticket_text: Raw support ticket description.

        Returns:
            Predicted category string.
        """
        if self._category_model is None or self._tfidf is None:
            return self._fallback_category(ticket_text)

        try:
            text_vec = self._tfidf.transform([ticket_text])
            prediction = self._category_model.predict(text_vec)[0]
            return str(prediction)
        except Exception as exc:
            logger.error("Category prediction failed: %s", exc)
            return self._fallback_category(ticket_text)

    def predict_sla_breach(self, features: Any) -> float:
        """
        Predict the SLA breach probability.

        Args:
            features: Encoded feature matrix.

        Returns:
            Probability float between 0 and 1.
        """
        if self._sla_model is None:
            return self._fallback_sla_probability(features)

        try:
            proba = self._sla_model.predict_proba(features)[0][1]
            return float(np.clip(proba, 0.0, 1.0))
        except Exception as exc:
            logger.error("SLA breach prediction failed: %s", exc)
            return 0.5

    def predict_resolution_time(self, features: Any) -> float:
        """
        Predict expected resolution time in hours.

        Args:
            features: Encoded feature matrix.

        Returns:
            Estimated resolution hours (float).
        """
        if self._resolution_model is None:
            return self._fallback_resolution_hours(features)

        try:
            hours = self._resolution_model.predict(features)[0]
            return float(max(0.5, hours))
        except Exception as exc:
            logger.error("Resolution time prediction failed: %s", exc)
            return 24.0

    def run_full_inference(
        self,
        priority: str,
        customer_type: str,
        ticket_text: str,
        category: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Execute the complete inference pipeline for a ticket.

        Args:
            priority: Ticket priority level.
            customer_type: Customer subscription tier.
            ticket_text: Raw ticket description.
            category: Optional override category.

        Returns:
            Dictionary with all predictions and metadata.
        """
        start_time = time.monotonic()

        # Step 1: Predict category
        predicted_category = category if category else self.predict_category(ticket_text)

        # Step 2: Build feature vector
        features = self._encode_features(priority, customer_type, ticket_text, predicted_category)

        # Step 3: SLA breach probability
        sla_probability = self.predict_sla_breach(features)

        # Step 4: Resolution time
        resolution_hours = self.predict_resolution_time(features)

        # Step 5: Recommended team
        recommended_team = CATEGORY_TEAM_MAP.get(predicted_category, "General Support")

        # Step 6: Risk level
        risk_level = self._classify_risk(sla_probability)

        processing_ms = (time.monotonic() - start_time) * 1000

        result = {
            "predicted_category": predicted_category,
            "recommended_team": recommended_team,
            "sla_breach_probability": round(sla_probability, 4),
            "predicted_resolution_hours": round(resolution_hours, 2),
            "risk_level": risk_level,
            "model_version": self._model_version,
            "processing_time_ms": round(processing_ms, 2),
        }

        logger.info(
            "Inference complete",
            extra={
                "priority": priority,
                "customer_type": customer_type,
                "predicted_category": predicted_category,
                "sla_probability": sla_probability,
                "duration_ms": processing_ms,
            },
        )

        return result

    @staticmethod
    def _classify_risk(probability: float) -> str:
        """Classify risk level from SLA breach probability."""
        if probability >= RISK_THRESHOLDS["Critical"]:
            return "Critical"
        elif probability >= RISK_THRESHOLDS["High"]:
            return "High"
        elif probability >= RISK_THRESHOLDS["Medium"]:
            return "Medium"
        return "Low"

    @staticmethod
    def _fallback_category(text: str) -> str:
        """Rule-based category fallback when model is unavailable."""
        text_lower = text.lower()
        if any(w in text_lower for w in ["database", "db", "sql", "query", "connection"]):
            return "Database"
        if any(w in text_lower for w in ["login", "auth", "password", "token"]):
            return "Authentication"
        if any(w in text_lower for w in ["slow", "performance", "timeout", "latency"]):
            return "Performance"
        if any(w in text_lower for w in ["payment", "billing", "invoice", "charge"]):
            return "Billing"
        if any(w in text_lower for w in ["network", "vpn", "firewall", "dns"]):
            return "Network"
        if any(w in text_lower for w in ["api", "endpoint", "request", "response"]):
            return "API"
        return "Other"

    @staticmethod
    def _fallback_sla_probability(features: Any) -> float:
        """Heuristic SLA probability when model is unavailable."""
        return 0.5

    @staticmethod
    def _fallback_resolution_hours(features: Any) -> float:
        """Heuristic resolution hours when model is unavailable."""
        return 12.0


# Module-level singleton instance
inference_engine = ModelInferenceEngine()
