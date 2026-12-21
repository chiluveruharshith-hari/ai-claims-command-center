"""
Triage engine: calculates priority score using transparent formula.
Priority = 0.40*risk + 0.25*financial_impact + 0.20*urgency + 0.15*complexity
All components normalized to 0-100.
"""

import numpy as np
import pandas as pd


CLAIM_AMOUNT_MIN = 100
CLAIM_AMOUNT_MAX = 114920

# Severity -> complexity mapping (business rule, auto insurance domain)
SEVERITY_COMPLEXITY = {
    "Minor Damage": 25,
    "Trivial Damage": 15,
    "Major Damage": 70,
    "Total Loss": 90,
}

# Incident type base urgency
INCIDENT_URGENCY = {
    "Multi-vehicle Collision": 80,
    "Single Vehicle Collision": 60,
    "Vehicle Theft": 70,
    "Parked Car": 40,
}


def normalize_claim_amount(amount: float, p5: float = 5000, p95: float = 100000) -> float:
    """Map claim amount to 0-100 financial impact score."""
    score = (amount - p5) / (p95 - p5) * 100
    return float(np.clip(score, 0, 100))


def get_complexity(row: pd.Series) -> int:
    """Derive complexity from incident severity + other fields (business rule)."""
    severity = row.get("incident_severity", "Minor Damage")
    base = SEVERITY_COMPLEXITY.get(severity, 50)

    # Add complexity if multiple vehicles involved
    nvehicles = row.get("number_of_vehicles_involved", 1)
    if nvehicles >= 3:
        base = min(100, base + 15)
    elif nvehicles == 2:
        base = min(100, base + 8)

    # Add complexity for bodily injuries
    injuries = row.get("bodily_injuries", 0)
    if injuries >= 2:
        base = min(100, base + 10)

    return int(base)


def get_urgency(row: pd.Series) -> int:
    """Derive urgency from incident type + severity (business rule)."""
    incident_type = row.get("incident_type", "Single Vehicle Collision")
    base = INCIDENT_URGENCY.get(incident_type, 55)

    # Boost urgency if bodily injuries present
    if row.get("bodily_injuries", 0) > 0:
        base = min(100, base + 15)

    # Boost if total loss
    if row.get("incident_severity", "") == "Total Loss":
        base = min(100, base + 10)

    return int(base)


def calculate_priority(risk_score: float, row: pd.Series,
                       p5: float = 5000, p95: float = 100000) -> dict:
    """
    Priority formula (transparent):
      Priority = 0.40*risk + 0.25*financial_impact + 0.20*urgency + 0.15*complexity
    All inputs normalized 0-100.
    """
    financial_impact = normalize_claim_amount(
        row.get("total_claim_amount", 50000), p5, p95
    )
    urgency = get_urgency(row)
    complexity = get_complexity(row)

    priority_score = (
        0.40 * risk_score +
        0.25 * financial_impact +
        0.20 * urgency +
        0.15 * complexity
    )
    priority_score = float(np.clip(priority_score, 0, 100))

    if priority_score >= 70:
        priority_level = "HIGH"
    elif priority_score >= 40:
        priority_level = "MEDIUM"
    else:
        priority_level = "LOW"

    return {
        "priority_score": round(priority_score, 1),
        "priority_level": priority_level,
        "components": {
            "risk": round(risk_score, 1),
            "financial_impact": round(financial_impact, 1),
            "urgency": float(urgency),
            "complexity": float(complexity),
        },
        "formula": (
            f"0.40×{round(risk_score,1)} + 0.25×{round(financial_impact,1)} + "
            f"0.20×{float(urgency)} + 0.15×{float(complexity)} = {round(priority_score,1)}"
        )
    }


def get_risk_level(risk_score: float) -> str:
    if risk_score >= 65:
        return "HIGH"
    elif risk_score >= 40:
        return "MEDIUM"
    return "LOW"


def get_complexity_label(complexity: int) -> str:
    if complexity >= 70:
        return "HIGH"
    elif complexity >= 40:
        return "MEDIUM"
    return "LOW"
