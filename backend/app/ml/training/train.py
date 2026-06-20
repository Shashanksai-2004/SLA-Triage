"""
Model training pipeline for all three ML models:
  1. SLA Breach Prediction (XGBoost Classifier)
  2. Resolution Time Prediction (XGBoost Regressor)
  3. Ticket Categorization (TF-IDF + Logistic Regression)

Run this script to train and save all models to the artifacts directory.
"""

import os
import sys
import warnings
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import scipy.sparse as sp
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier, XGBRegressor

warnings.filterwarnings("ignore")

# Ensure project root is on the path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))

ARTIFACTS_DIR = Path(__file__).parent.parent / "artifacts"
# training/train.py → ml → app → backend → smart-ticket-triage → data/processed
PROJECT_ROOT = Path(__file__).resolve().parents[4]
DATA_DIR = PROJECT_ROOT / "data" / "processed"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)


def load_dataset(filepath: Path) -> pd.DataFrame:
    """Load and validate the processed dataset."""
    print(f"Loading dataset from: {filepath}")
    df = pd.read_csv(filepath, parse_dates=["created_at", "resolved_at"])
    print(f"  Rows: {len(df):,} | Columns: {list(df.columns)}")
    return df


def preprocess_features(df: pd.DataFrame) -> tuple:
    """
    Encode categorical features and build label encoders.

    Returns:
        Tuple of (encoded_df, label_encoders_dict)
    """
    encoders: dict = {}
    df = df.copy()

    for col in ("priority", "customer_type", "assigned_team", "category"):
        le = LabelEncoder()
        df[f"{col}_enc"] = le.fit_transform(df[col].fillna("Unknown"))
        encoders[col] = {label: idx for idx, label in enumerate(le.classes_)}

    return df, encoders


def build_tfidf_matrix(texts: pd.Series, max_features: int = 5000) -> tuple:
    """
    Fit a TF-IDF vectorizer on ticket text.

    Returns:
        (vectorizer, tfidf_matrix)
    """
    vectorizer = TfidfVectorizer(
        max_features=max_features,
        ngram_range=(1, 2),
        stop_words="english",
        min_df=2,
        sublinear_tf=True,
    )
    matrix = vectorizer.fit_transform(texts.fillna(""))
    return vectorizer, matrix


def train_sla_model(X_train, y_train, X_test, y_test) -> XGBClassifier:
    """Train XGBoost classifier for SLA breach prediction."""
    print("\n[Model 1] Training SLA Breach Classifier (XGBoost)...")

    model = XGBClassifier(
        n_estimators=300,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        eval_metric="logloss",
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    preds = model.predict(X_test)
    proba = model.predict_proba(X_test)[:, 1]

    print(f"  Accuracy  : {accuracy_score(y_test, preds):.4f}")
    print(f"  Precision : {precision_score(y_test, preds, zero_division=0):.4f}")
    print(f"  Recall    : {recall_score(y_test, preds, zero_division=0):.4f}")
    print(f"  F1 Score  : {f1_score(y_test, preds, zero_division=0):.4f}")
    print(f"  ROC AUC   : {roc_auc_score(y_test, proba):.4f}")

    return model


def train_resolution_model(X_train, y_train, X_test, y_test) -> XGBRegressor:
    """Train XGBoost regressor for resolution time prediction."""
    print("\n[Model 2] Training Resolution Time Regressor (XGBoost)...")

    model = XGBRegressor(
        n_estimators=300,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    r2 = r2_score(y_test, preds)

    print(f"  MAE  : {mae:.4f} hours")
    print(f"  RMSE : {rmse:.4f} hours")
    print(f"  R²   : {r2:.4f}")

    return model


def train_category_model(X_train_text, y_train, X_test_text, y_test) -> LogisticRegression:
    """Train TF-IDF + Logistic Regression for ticket categorization."""
    print("\n[Model 3] Training Category Classifier (TF-IDF + LogReg)...")

    model = LogisticRegression(
        C=5.0,
        max_iter=1000,
        solver="lbfgs",
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train_text, y_train)

    preds = model.predict(X_test_text)
    print(classification_report(y_test, preds, zero_division=0))

    return model


def run_training_pipeline(data_path: Path) -> None:
    """
    Execute the full ML training pipeline and save all artifacts.

    Args:
        data_path: Path to the processed CSV dataset.
    """
    df = load_dataset(data_path)
    df, label_encoders = preprocess_features(df)

    # Build TF-IDF on full corpus before splitting
    tfidf_vectorizer, tfidf_matrix = build_tfidf_matrix(df["ticket_text"])

    # ── Feature Engineering ───────────────────────────────────────────────
    df["resolution_hours"] = (
        (pd.to_datetime(df["resolved_at"]) - pd.to_datetime(df["created_at"]))
        .dt.total_seconds()
        / 3600
    ).clip(lower=0.1)

    base_features = sp.csr_matrix(
        df[["priority_enc", "customer_type_enc"]].values
    )
    X_combined = sp.hstack([base_features, tfidf_matrix])
    y_sla = df["sla_breached"].astype(int).values
    y_hours = df["resolution_hours"].values
    y_category = df["category"].fillna("Other").values

    # ── Train/Test Split ──────────────────────────────────────────────────
    idx_train, idx_test = train_test_split(
        np.arange(len(df)), test_size=0.2, random_state=42, stratify=y_sla
    )

    X_train = X_combined[idx_train]
    X_test = X_combined[idx_test]

    X_text_train = tfidf_matrix[idx_train]
    X_text_test = tfidf_matrix[idx_test]

    # ── Train Models ──────────────────────────────────────────────────────
    sla_model = train_sla_model(X_train, y_sla[idx_train], X_test, y_sla[idx_test])
    resolution_model = train_resolution_model(
        X_train, y_hours[idx_train], X_test, y_hours[idx_test]
    )
    category_model = train_category_model(
        X_text_train, y_category[idx_train], X_text_test, y_category[idx_test]
    )

    # ── Save Artifacts ────────────────────────────────────────────────────
    print("\n[Saving] Writing model artifacts...")
    joblib.dump(sla_model, ARTIFACTS_DIR / "sla_breach_model.joblib")
    joblib.dump(resolution_model, ARTIFACTS_DIR / "resolution_time_model.joblib")
    joblib.dump(category_model, ARTIFACTS_DIR / "category_model.joblib")
    joblib.dump(tfidf_vectorizer, ARTIFACTS_DIR / "tfidf_vectorizer.joblib")
    joblib.dump(label_encoders, ARTIFACTS_DIR / "label_encoders.joblib")

    print(f"\n[OK] All artifacts saved to: {ARTIFACTS_DIR}")


if __name__ == "__main__":
    processed_csv = DATA_DIR / "processed_tickets.csv"
    if not processed_csv.exists():
        # Fallback: try raw sample
        processed_csv = DATA_DIR.parent / "raw" / "sample_dataset.csv"

    if not processed_csv.exists():
        print(f"ERROR: Dataset not found at {processed_csv}")
        print("Run: python data/generate_dataset.py first.")
        sys.exit(1)

    run_training_pipeline(processed_csv)
