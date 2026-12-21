"""
Preprocessing pipeline for the insurance_claims dataset.
Dataset: mexwell/insurance-claims on Kaggle
Columns used: all except _c39 (empty), policy_number (identifier)
Target: fraud_reported (Y/N -> 1/0)
"""

import pandas as pd
import numpy as np
import os
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix, roc_auc_score
)

DATASET_PATH = r"C:\Users\srira\.cache\kagglehub\datasets\mexwell\insurance-claims\versions\1\insurance_claims.csv"
MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "models")
PROCESSED_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "processed")

# Columns to drop (identifiers or empty)
DROP_COLS = ["_c39", "policy_number", "insured_zip", "incident_location",
             "policy_bind_date", "incident_date"]

# Categorical columns to encode
CATEGORICAL_COLS = [
    "policy_state", "policy_csl", "insured_sex", "insured_education_level",
    "insured_occupation", "insured_hobbies", "insured_relationship",
    "incident_type", "collision_type", "incident_severity",
    "authorities_contacted", "incident_state", "incident_city",
    "property_damage", "police_report_available", "auto_make", "auto_model"
]

NUMERICAL_COLS = [
    "months_as_customer", "age", "policy_deductable", "policy_annual_premium",
    "umbrella_limit", "capital-gains", "capital-loss",
    "incident_hour_of_the_day", "number_of_vehicles_involved",
    "bodily_injuries", "witnesses", "total_claim_amount",
    "injury_claim", "property_claim", "vehicle_claim", "auto_year"
]


def load_and_clean(path: str = DATASET_PATH) -> pd.DataFrame:
    df = pd.read_csv(path)

    # Drop empty/irrelevant columns
    df = df.drop(columns=[c for c in DROP_COLS if c in df.columns], errors="ignore")

    # Replace '?' with NaN
    df.replace("?", np.nan, inplace=True)

    # Fill categorical NaN with mode
    for col in CATEGORICAL_COLS:
        if col in df.columns and df[col].isnull().any():
            df[col] = df[col].fillna(df[col].mode()[0])

    # Fill numeric NaN with median
    for col in NUMERICAL_COLS:
        if col in df.columns and df[col].isnull().any():
            df[col] = df[col].fillna(df[col].median())

    # Convert target to binary
    df["fraud_label"] = (df["fraud_reported"] == "Y").astype(int)

    # Generate display claim IDs
    df["claim_id"] = ["CLM" + str(100000 + i) for i in range(len(df))]

    return df


def build_features(df: pd.DataFrame):
    """Encode categoricals and return feature matrix X and target y."""
    X = df[CATEGORICAL_COLS + NUMERICAL_COLS].copy()

    encoders = {}
    for col in CATEGORICAL_COLS:
        if col in X.columns:
            le = LabelEncoder()
            X[col] = le.fit_transform(X[col].astype(str))
            encoders[col] = le

    y = df["fraud_label"]
    return X, y, encoders


def train_model():
    """Full training pipeline. Returns model + metrics + processed df."""
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(PROCESSED_DIR, exist_ok=True)

    df = load_and_clean()
    X, y, encoders = build_features(df)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=100, max_depth=10, random_state=42, class_weight="balanced"
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    metrics = {
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "fraud_rate": round(float(y.mean()), 4),
        "class_distribution": {"non_fraud": int((y == 0).sum()), "fraud": int((y == 1).sum())},
        "feature_names": X.columns.tolist(),
    }

    # Feature importances
    importances = model.feature_importances_
    feat_imp = sorted(
        zip(X.columns.tolist(), importances.tolist()),
        key=lambda x: x[1], reverse=True
    )[:15]
    metrics["top_features"] = [{"feature": f, "importance": round(i, 4)} for f, i in feat_imp]

    # Get risk scores for all claims
    X_all, _, _ = build_features(df)
    risk_probs = model.predict_proba(X_all)[:, 1]
    df["risk_score"] = (risk_probs * 100).round(1)

    # Save
    joblib.dump(model, os.path.join(MODEL_DIR, "rf_model.pkl"))
    joblib.dump(encoders, os.path.join(MODEL_DIR, "encoders.pkl"))
    df.to_csv(os.path.join(PROCESSED_DIR, "claims_processed.csv"), index=False)

    import json
    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f)

    return model, encoders, df, metrics


def load_artifacts():
    """Load saved model + processed data. Train if not present."""
    model_path = os.path.join(MODEL_DIR, "rf_model.pkl")
    enc_path = os.path.join(MODEL_DIR, "encoders.pkl")
    data_path = os.path.join(PROCESSED_DIR, "claims_processed.csv")
    metrics_path = os.path.join(MODEL_DIR, "metrics.json")

    if all(os.path.exists(p) for p in [model_path, enc_path, data_path, metrics_path]):
        model = joblib.load(model_path)
        encoders = joblib.load(enc_path)
        df = pd.read_csv(data_path)
        import json
        with open(metrics_path) as f:
            metrics = json.load(f)
        return model, encoders, df, metrics
    else:
        return train_model()
