"""
Dashboard routes - aggregate statistics from actual dataset.
"""

import pandas as pd
from fastapi import APIRouter, HTTPException
from typing import Optional

from services.triage_engine import (
    calculate_priority, get_risk_level, get_complexity_label, get_complexity
)
from services.document_engine import get_document_status

router = APIRouter()

_df: Optional[pd.DataFrame] = None
_metrics: Optional[dict] = None
_dashboard_cache: Optional[dict] = None


def init_router(df: pd.DataFrame, metrics: dict):
    global _df, _metrics, _dashboard_cache
    _df = df
    _metrics = metrics
    _dashboard_cache = None  # invalidate cache


def _build_dashboard():
    global _dashboard_cache
    if _dashboard_cache is not None:
        return _dashboard_cache

    if _df is None:
        raise HTTPException(status_code=503, detail="Data not loaded")

    p5 = float(_df["total_claim_amount"].quantile(0.05))
    p95 = float(_df["total_claim_amount"].quantile(0.95))

    risk_counts = {"HIGH": 0, "MEDIUM": 0, "LOW": 0}
    priority_counts = {"HIGH": 0, "MEDIUM": 0, "LOW": 0}
    total_missing_evidence = 0
    total_high_priority = 0

    # Sample for dashboard performance (first 200 rows for aggregation)
    sample_df = _df.copy()

    for _, row in sample_df.iterrows():
        risk_score = float(row.get("risk_score", 50))
        rl = get_risk_level(risk_score)
        risk_counts[rl] = risk_counts.get(rl, 0) + 1

        priority_data = calculate_priority(risk_score, row, p5, p95)
        pl = priority_data["priority_level"]
        priority_counts[pl] = priority_counts.get(pl, 0) + 1
        if pl == "HIGH":
            total_high_priority += 1

        doc_status = get_document_status(
            str(row["claim_id"]),
            str(row.get("incident_type", "")),
            str(row.get("police_report_available", "?")),
            str(row.get("property_damage", "?")),
        )
        if doc_status["missing_count"] > 0:
            total_missing_evidence += 1

    total_claims = len(sample_df)
    high_risk_count = risk_counts["HIGH"]
    pending_review = total_claims - int(total_claims * 0.15)  # business estimate

    # Claim amount distribution buckets
    amounts = _df["total_claim_amount"].tolist()
    buckets = [
        {"range": "< $20K", "count": int(((_df["total_claim_amount"] < 20000).sum()))},
        {"range": "$20K–$40K", "count": int(((_df["total_claim_amount"].between(20000, 40000)).sum()))},
        {"range": "$40K–$60K", "count": int(((_df["total_claim_amount"].between(40000, 60000)).sum()))},
        {"range": "$60K–$80K", "count": int(((_df["total_claim_amount"].between(60000, 80000)).sum()))},
        {"range": "> $80K", "count": int(((_df["total_claim_amount"] > 80000).sum()))},
    ]

    # Incident type distribution
    incident_dist = (
        _df["incident_type"].value_counts()
        .rename_axis("incident_type")
        .reset_index(name="count")
        .to_dict("records")
    )

    # Fraud distribution
    fraud_dist = [
        {"label": "Fraud Reported", "count": int((_df["fraud_reported"] == "Y").sum())},
        {"label": "No Fraud", "count": int((_df["fraud_reported"] == "N").sum())},
    ]

    # Severity distribution
    severity_dist = (
        _df["incident_severity"].value_counts()
        .rename_axis("severity")
        .reset_index(name="count")
        .to_dict("records")
    )

    _dashboard_cache = {
        "total_claims": total_claims,
        "high_priority": total_high_priority,
        "high_risk": high_risk_count,
        "pending_review": pending_review,
        "missing_evidence": total_missing_evidence,
        "risk_distribution": [
            {"level": k, "count": v} for k, v in risk_counts.items()
        ],
        "priority_distribution": [
            {"level": k, "count": v} for k, v in priority_counts.items()
        ],
        "claim_amount_distribution": buckets,
        "incident_type_distribution": incident_dist,
        "fraud_distribution": fraud_dist,
        "severity_distribution": severity_dist,
        "avg_claim_amount": round(float(_df["total_claim_amount"].mean()), 2),
        "total_claim_value": round(float(_df["total_claim_amount"].sum()), 2),
        "fraud_rate_pct": round(float((_df["fraud_reported"] == "Y").mean() * 100), 1),
    }
    return _dashboard_cache


@router.get("/dashboard")
def get_dashboard():
    return _build_dashboard()


@router.get("/model/metrics")
def get_model_metrics():
    if _metrics is None:
        raise HTTPException(status_code=503, detail="Model metrics not available")
    return _metrics
