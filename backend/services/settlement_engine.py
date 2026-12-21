"""
Settlement support engine.
Uses comparable claims from the actual dataset to suggest a settlement range.
NOTE: The dataset has total_claim_amount but no 'approved_amount' column.
We derive a synthetic historical settlement layer using a documented rule:
  settlement_amount = total_claim_amount * settlement_ratio
  where settlement_ratio is derived from risk score, severity and incident type.

This is clearly a SYNTHETIC calculation layer, documented here.
"""

import numpy as np
import pandas as pd


def _settlement_ratio(risk_score: float, severity: str) -> float:
    """
    Business rule for settlement ratio (synthetic layer).
    Higher risk -> lower ratio (more deductions expected).
    Severity also impacts ratio.
    """
    severity_map = {
        "Total Loss": 0.90,
        "Major Damage": 0.80,
        "Minor Damage": 0.70,
        "Trivial Damage": 0.60,
    }
    base_ratio = severity_map.get(severity, 0.75)

    # Risk penalty: high risk -> lower settlement
    risk_penalty = (risk_score / 100) * 0.15
    return max(0.40, base_ratio - risk_penalty)


def get_settlement_support(
    claim_id: str,
    total_claim_amount: float,
    incident_type: str,
    incident_severity: str,
    risk_score: float,
    df: pd.DataFrame,  # full processed dataframe for comparable lookup
    n_comparables: int = 5,
) -> dict:
    """
    Find comparable historical claims and derive settlement range.
    Comparable = same incident_type, similar severity.
    """
    # Filter comparable claims (same incident type, exclude current)
    comp = df[
        (df["incident_type"] == incident_type) &
        (df["claim_id"] != claim_id)
    ].copy()

    if len(comp) < 3:
        comp = df[df["claim_id"] != claim_id].copy()

    # Calculate synthetic settlement amounts for comparables
    comp = comp.copy()
    comp["settlement_amount"] = comp.apply(
        lambda r: r["total_claim_amount"] * _settlement_ratio(
            float(r.get("risk_score", 50)),
            str(r.get("incident_severity", "Minor Damage"))
        ),
        axis=1
    )

    # Sort by claim amount similarity and take closest n_comparables
    comp["amount_diff"] = (comp["total_claim_amount"] - total_claim_amount).abs()
    comp = comp.nsmallest(n_comparables, "amount_diff")

    comparable_amounts = comp["settlement_amount"].round(0).astype(int).tolist()
    comparable_claims_info = comp[["claim_id", "total_claim_amount", "incident_severity"]].to_dict("records")

    # Current claim settlement estimate
    ratio = _settlement_ratio(risk_score, incident_severity)
    suggested = total_claim_amount * ratio

    # Range: ±10% around suggested
    range_min = suggested * 0.90
    range_max = suggested * 1.05

    # If we have comparables, refine with their distribution
    if comparable_amounts:
        comp_mean = np.mean(comparable_amounts)
        comp_std = np.std(comparable_amounts) if len(comparable_amounts) > 1 else comp_mean * 0.05
        range_min = max(range_min, comp_mean - comp_std)
        range_max = min(range_max * 1.1, comp_mean + comp_std)

    return {
        "suggested_settlement": round(float(suggested), 2),
        "range_min": round(float(range_min), 2),
        "range_max": round(float(range_max), 2),
        "settlement_ratio": round(ratio, 3),
        "comparable_claims": comparable_claims_info[:5],
        "comparable_amounts": sorted(comparable_amounts),
        "n_comparables": len(comparable_amounts),
        "disclaimer": (
            "AI-generated decision support based on comparable historical claims. "
            "Settlement amounts are derived using risk-adjusted ratios (synthetic layer). "
            "Final approval remains with the human claim handler."
        ),
        "methodology": (
            f"Settlement ratio = {round(ratio*100,1)}% of claimed amount, "
            f"adjusted for {incident_severity} severity and {round(risk_score,1)}% risk score."
        )
    }
