"""
ML model unit tests — validates inference engine behavior.
"""

import sys, os
import numpy as np
import pytest
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend')))


# ─── Inference Engine Tests ───────────────────────────────────────────────────

class TestFallbackInference:
    """Test fallback behavior when models are not loaded."""

    def setup_method(self):
        # Reset singleton for each test
        from app.ml.inference import ModelInferenceEngine
        ModelInferenceEngine._initialized = False
        ModelInferenceEngine._instance = None

    def test_fallback_category_database(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine._fallback_category("database connection timeout")
        assert result == "Database"

    def test_fallback_category_auth(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine._fallback_category("cannot login with password")
        assert result == "Authentication"

    def test_fallback_category_billing(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine._fallback_category("duplicate charge on invoice")
        assert result == "Billing"

    def test_fallback_category_other(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine._fallback_category("random unrecognized issue")
        assert result == "Other"

    def test_classify_risk_critical(self):
        from app.ml.inference import ModelInferenceEngine
        assert ModelInferenceEngine._classify_risk(0.9) == "Critical"

    def test_classify_risk_high(self):
        from app.ml.inference import ModelInferenceEngine
        assert ModelInferenceEngine._classify_risk(0.7) == "High"

    def test_classify_risk_medium(self):
        from app.ml.inference import ModelInferenceEngine
        assert ModelInferenceEngine._classify_risk(0.5) == "Medium"

    def test_classify_risk_low(self):
        from app.ml.inference import ModelInferenceEngine
        assert ModelInferenceEngine._classify_risk(0.2) == "Low"

    def test_full_inference_returns_required_keys(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine.run_full_inference(
            priority="High",
            customer_type="Enterprise",
            ticket_text="Database connection timeout on production",
        )
        required_keys = [
            "predicted_category", "recommended_team",
            "sla_breach_probability", "predicted_resolution_hours",
            "risk_level", "model_version", "processing_time_ms",
        ]
        for key in required_keys:
            assert key in result, f"Missing key: {key}"

    def test_sla_probability_bounds(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine.run_full_inference(
            priority="Critical",
            customer_type="Free",
            ticket_text="Production is completely down",
        )
        prob = result["sla_breach_probability"]
        assert 0.0 <= prob <= 1.0, f"Probability out of bounds: {prob}"

    def test_resolution_hours_positive(self):
        from app.ml.inference import ModelInferenceEngine
        engine = ModelInferenceEngine()
        result = engine.run_full_inference(
            priority="Low",
            customer_type="Standard",
            ticket_text="Minor UI bug in settings page",
        )
        assert result["predicted_resolution_hours"] > 0


# ─── Dataset Tests ────────────────────────────────────────────────────────────

class TestDataGeneration:
    """Validate that dataset generator produces correct structure."""

    def test_generate_small_dataset(self):
        sys.path.insert(0, os.path.abspath(
            os.path.join(os.path.dirname(__file__), '..', 'data')
        ))
        from generate_dataset import generate_dataset
        df = generate_dataset(100)

        required_cols = [
            "ticket_id", "created_at", "priority", "customer_type",
            "ticket_text", "assigned_team", "category", "status", "sla_breached",
        ]
        for col in required_cols:
            assert col in df.columns, f"Missing column: {col}"

        assert len(df) == 100
        assert df["priority"].isin(["Low","Medium","High","Critical"]).all()
        assert df["customer_type"].isin(["Free","Standard","Premium","Enterprise"]).all()
        assert df["sla_breached"].dtype == bool

    def test_sla_breach_logic(self):
        from generate_dataset import compute_sla_breached
        assert compute_sla_breached(3.0, "Critical") is True   # > 2h threshold
        assert compute_sla_breached(1.0, "Critical") is False  # < 2h threshold
        assert compute_sla_breached(100.0, "Low") is False     # < 72h threshold
        assert compute_sla_breached(80.0, "Low") is True       # > 72h threshold
