"""
Claims routes for FastAPI.
"""

import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from services.triage_engine import (
    calculate_priority, get_risk_level, get_complexity_label,
    get_complexity, get_urgency
)
from services.document_engine import get_document_status
from services.settlement_engine import get_settlement_support
from services.risk_engine import get_risk_signals
from services.explanation_service import generate_explanation

router = APIRouter()

# These will be injected from main.py
_df: Optional[pd.DataFrame] = None
_claim_status_overrides: dict = {}


def init_router(df: pd.DataFrame):
    global _df
    _df = df


def _get_claim_row(claim_id: str) -> pd.Series:
    if _df is None:
        raise HTTPException(status_code=503, detail="Data not loaded")
    row = _df[_df["claim_id"] == claim_id]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Claim {claim_id} not found")
    return row.iloc[0]


def _build_full_analysis(row: pd.Series) -> dict:
    """Build complete claim analysis."""
    claim_id = str(row["claim_id"])
    risk_score = float(row.get("risk_score", 50))
    risk_level = get_risk_level(risk_score)
    total_claim = float(row.get("total_claim_amount", 0))
    incident_type = str(row.get("incident_type", "Single Vehicle Collision"))
    severity = str(row.get("incident_severity", "Minor Damage"))

    # Priority
    p5 = float(_df["total_claim_amount"].quantile(0.05))
    p95 = float(_df["total_claim_amount"].quantile(0.95))
    priority_data = calculate_priority(risk_score, row, p5, p95)

    # Complexity
    complexity_int = get_complexity(row)
    complexity_label = get_complexity_label(complexity_int)

    # Documents
    police = str(row.get("police_report_available", "?"))
    prop_damage = str(row.get("property_damage", "?"))
    doc_status = get_document_status(claim_id, incident_type, police, prop_damage)

    # Settlement
    settlement = get_settlement_support(
        claim_id, total_claim, incident_type, severity, risk_score, _df
    )

    # Risk signals
    signals = get_risk_signals(row, _df)

    # Recommended action
    missing_count = doc_status["missing_count"]
    if risk_level == "HIGH":
        if missing_count > 0:
            action = "Investigate & Request Documents"
        else:
            action = "Manual Investigation"
    elif risk_level == "MEDIUM":
        if missing_count > 0:
            action = "Request Missing Documents"
        else:
            action = "Proceed to Review"
    else:
        if missing_count > 0:
            action = "Request Missing Documents"
        else:
            action = "Proceed to Settlement"

    # Current status
    current_status = _claim_status_overrides.get(claim_id, "Pending Review")

    analysis = {
        "claim_id": claim_id,
        "risk_score": round(risk_score, 1),
        "risk_level": risk_level,
        "priority_score": priority_data["priority_score"],
        "priority_level": priority_data["priority_level"],
        "priority_components": priority_data["components"],
        "priority_formula": priority_data["formula"],
        "complexity": complexity_label,
        "complexity_score": complexity_int,
        "recommended_action": action,
        "missing_documents": doc_status["missing_documents"],
        "n_comparables": settlement["n_comparables"],
        "settlement_range": {
            "min": settlement["range_min"],
            "max": settlement["range_max"],
            "suggested": settlement["suggested_settlement"],
        },
        "risk_signals": signals["risk_signals"],
        "positive_signals": signals["positive_signals"],
        "total_claim_amount": total_claim,
        "incident_type": incident_type,
        "incident_severity": severity,
        "status": current_status,
    }
    return analysis


@router.get("/claims")
def list_claims(
    page: int = 1,
    page_size: int = 50,
    risk_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
):
    if _df is None:
        raise HTTPException(status_code=503, detail="Data not loaded")

    df = _df.copy()
    p5 = float(df["total_claim_amount"].quantile(0.05))
    p95 = float(df["total_claim_amount"].quantile(0.95))

    claims = []
    for _, row in df.iterrows():
        risk_score = float(row.get("risk_score", 50))
        risk_level = get_risk_level(risk_score)
        priority_data = calculate_priority(risk_score, row, p5, p95)
        complexity_int = get_complexity(row)
        complexity_label = get_complexity_label(complexity_int)

        cid = str(row["claim_id"])
        current_status = _claim_status_overrides.get(cid, "Pending Review")

        # Quick document check
        police = str(row.get("police_report_available", "?"))
        prop = str(row.get("property_damage", "?"))
        doc_status = get_document_status(cid, str(row.get("incident_type", "")), police, prop)

        # Recommended action (quick version)
        missing_count = doc_status["missing_count"]
        if risk_level == "HIGH":
            action = "Investigate" if missing_count == 0 else "Investigate & Request Docs"
        elif risk_level == "MEDIUM":
            action = "Proceed to Review" if missing_count == 0 else "Request Documents"
        else:
            action = "Proceed to Settlement" if missing_count == 0 else "Request Documents"

        claims.append({
            "claim_id": cid,
            "incident_type": str(row.get("incident_type", "")),
            "total_claim_amount": float(row.get("total_claim_amount", 0)),
            "risk_score": round(risk_score, 1),
            "risk_level": risk_level,
            "priority_score": priority_data["priority_score"],
            "priority_level": priority_data["priority_level"],
            "complexity": complexity_label,
            "status": current_status,
            "recommended_action": action,
            "missing_docs_count": missing_count,
            "auto_make": str(row.get("auto_make", "")),
            "incident_severity": str(row.get("incident_severity", "")),
        })

    # Filter
    if risk_filter and risk_filter.upper() != "ALL":
        claims = [c for c in claims if c["risk_level"] == risk_filter.upper()]
    if priority_filter and priority_filter.upper() != "ALL":
        claims = [c for c in claims if c["priority_level"] == priority_filter.upper()]

    # Sort by priority score descending
    claims.sort(key=lambda x: x["priority_score"], reverse=True)

    total = len(claims)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = claims[start:end]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "claims": paginated
    }


@router.get("/claims/{claim_id}")
def get_claim(claim_id: str):
    row = _get_claim_row(claim_id)

    # Build claim detail
    claim_detail = {
        "claim_id": claim_id,
        "policy_number": int(row.get("policy_number", 0)),
        "policy_state": str(row.get("policy_state", "")),
        "policy_csl": str(row.get("policy_csl", "")),
        "policy_deductable": int(row.get("policy_deductable", 0)),
        "policy_annual_premium": float(row.get("policy_annual_premium", 0)),
        "insured_sex": str(row.get("insured_sex", "")),
        "insured_education_level": str(row.get("insured_education_level", "")),
        "insured_occupation": str(row.get("insured_occupation", "")),
        "insured_relationship": str(row.get("insured_relationship", "")),
        "months_as_customer": int(row.get("months_as_customer", 0)),
        "age": int(row.get("age", 0)),
        "incident_type": str(row.get("incident_type", "")),
        "collision_type": str(row.get("collision_type", "")),
        "incident_severity": str(row.get("incident_severity", "")),
        "authorities_contacted": str(row.get("authorities_contacted", "")),
        "incident_state": str(row.get("incident_state", "")),
        "incident_city": str(row.get("incident_city", "")),
        "incident_hour_of_the_day": int(row.get("incident_hour_of_the_day", 0)),
        "number_of_vehicles_involved": int(row.get("number_of_vehicles_involved", 0)),
        "property_damage": str(row.get("property_damage", "")),
        "bodily_injuries": int(row.get("bodily_injuries", 0)),
        "witnesses": int(row.get("witnesses", 0)),
        "police_report_available": str(row.get("police_report_available", "")),
        "total_claim_amount": float(row.get("total_claim_amount", 0)),
        "injury_claim": float(row.get("injury_claim", 0)),
        "property_claim": float(row.get("property_claim", 0)),
        "vehicle_claim": float(row.get("vehicle_claim", 0)),
        "auto_make": str(row.get("auto_make", "")),
        "auto_model": str(row.get("auto_model", "")),
        "auto_year": int(row.get("auto_year", 0)),
        "umbrella_limit": int(row.get("umbrella_limit", 0)),
    }
    return claim_detail


@router.post("/claims/{claim_id}/analyze")
def analyze_claim(claim_id: str):
    """Full AI analysis for a claim."""
    row = _get_claim_row(claim_id)
    analysis = _build_full_analysis(row)

    # Generate explanation
    explanation_data = generate_explanation(analysis)
    analysis["explanation"] = explanation_data["explanation"]
    analysis["explanation_source"] = explanation_data["source"]

    return analysis


@router.get("/claims/{claim_id}/risk")
def get_risk(claim_id: str):
    row = _get_claim_row(claim_id)
    risk_score = float(row.get("risk_score", 50))
    signals = get_risk_signals(row, _df)
    return {
        "claim_id": claim_id,
        "risk_score": round(risk_score, 1),
        "risk_level": get_risk_level(risk_score),
        **signals
    }


@router.get("/claims/{claim_id}/triage")
def get_triage(claim_id: str):
    row = _get_claim_row(claim_id)
    risk_score = float(row.get("risk_score", 50))
    p5 = float(_df["total_claim_amount"].quantile(0.05))
    p95 = float(_df["total_claim_amount"].quantile(0.95))
    priority_data = calculate_priority(risk_score, row, p5, p95)
    complexity_int = get_complexity(row)
    return {
        "claim_id": claim_id,
        "risk_score": round(risk_score, 1),
        "risk_level": get_risk_level(risk_score),
        **priority_data,
        "complexity_score": complexity_int,
        "complexity": get_complexity_label(complexity_int),
        "urgency": get_urgency(row),
    }


@router.get("/claims/{claim_id}/missing-documents")
def get_missing_documents(claim_id: str):
    row = _get_claim_row(claim_id)
    return get_document_status(
        claim_id,
        str(row.get("incident_type", "")),
        str(row.get("police_report_available", "?")),
        str(row.get("property_damage", "?")),
    )


@router.get("/claims/{claim_id}/settlement")
def get_settlement(claim_id: str):
    row = _get_claim_row(claim_id)
    risk_score = float(row.get("risk_score", 50))
    return get_settlement_support(
        claim_id,
        float(row.get("total_claim_amount", 0)),
        str(row.get("incident_type", "")),
        str(row.get("incident_severity", "")),
        risk_score,
        _df,
    )


class ActionRequest(BaseModel):
    action: str
    notes: Optional[str] = ""


@router.post("/claims/{claim_id}/action")
def take_action(claim_id: str, body: ActionRequest):
    _get_claim_row(claim_id)  # validate exists
    status_map = {
        "request_documents": "Documents Requested",
        "send_to_investigation": "Under Investigation",
        "proceed_to_review": "Under Review",
        "mark_low_risk": "Low Risk - Cleared",
        "approve": "Approved",
        "reject": "Rejected",
    }
    new_status = status_map.get(body.action, "Status Updated")
    _claim_status_overrides[claim_id] = new_status
    return {
        "claim_id": claim_id,
        "action": body.action,
        "new_status": new_status,
        "notes": body.notes,
        "message": f"Claim {claim_id} status updated to '{new_status}' by human claim handler."
    }
