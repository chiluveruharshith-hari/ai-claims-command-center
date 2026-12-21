"""
Risk signals engine.
Derives positive and negative risk signals from actual dataset features.
All signals are based on real column values - no fabricated data.
"""

import numpy as np
import pandas as pd


def get_risk_signals(row: pd.Series, df: pd.DataFrame) -> dict:
    """
    Generate interpretable risk signals from actual data fields.
    Returns positive signals and negative (risk) signals.
    """
    negative_signals = []
    positive_signals = []

    claim_amount = float(row.get("total_claim_amount", 0))
    p75 = df["total_claim_amount"].quantile(0.75)
    p90 = df["total_claim_amount"].quantile(0.90)
    p25 = df["total_claim_amount"].quantile(0.25)

    # Claim amount signals
    if claim_amount > p90:
        negative_signals.append(
            f"Claim amount (${claim_amount:,.0f}) is in the top 10% of all claims"
        )
    elif claim_amount > p75:
        negative_signals.append(
            f"Claim amount (${claim_amount:,.0f}) is above the 75th percentile"
        )
    elif claim_amount <= p25:
        positive_signals.append(
            f"Claim amount (${claim_amount:,.0f}) is within normal range"
        )

    # Police report signal
    police = str(row.get("police_report_available", "?"))
    if police == "NO":
        negative_signals.append("No police report available for this incident")
    elif police == "YES":
        positive_signals.append("Police report is available and on record")
    else:
        negative_signals.append("Police report availability is unknown")

    # Property damage signal
    prop_damage = str(row.get("property_damage", "?"))
    if prop_damage == "YES":
        negative_signals.append("Property damage reported — increases claim complexity")
    elif prop_damage == "NO":
        positive_signals.append("No third-party property damage reported")

    # Incident severity
    severity = str(row.get("incident_severity", "Minor Damage"))
    if severity == "Total Loss":
        negative_signals.append("Incident severity: Total Loss — highest claim risk category")
    elif severity == "Major Damage":
        negative_signals.append("Incident severity: Major Damage — significant claim risk")
    elif severity in ["Minor Damage", "Trivial Damage"]:
        positive_signals.append(f"Incident severity ({severity}) is relatively low")

    # Number of vehicles involved
    nvehicles = int(row.get("number_of_vehicles_involved", 1))
    if nvehicles >= 3:
        negative_signals.append(
            f"{nvehicles} vehicles involved — complex multi-party claim"
        )
    elif nvehicles == 1:
        positive_signals.append("Single vehicle involved — simpler claim scope")

    # Bodily injuries
    injuries = int(row.get("bodily_injuries", 0))
    if injuries >= 2:
        negative_signals.append(
            f"{injuries} bodily injuries reported — higher liability exposure"
        )
    elif injuries == 1:
        negative_signals.append("1 bodily injury reported — liability review required")
    else:
        positive_signals.append("No bodily injuries reported")

    # Witnesses
    witnesses = int(row.get("witnesses", 0))
    if witnesses >= 2:
        positive_signals.append(
            f"{witnesses} witnesses available — supports claim verification"
        )
    elif witnesses == 0:
        negative_signals.append("No witnesses available for incident verification")

    # Incident type
    incident_type = str(row.get("incident_type", ""))
    if incident_type == "Vehicle Theft":
        negative_signals.append("Vehicle theft claim — requires enhanced verification")
    elif incident_type == "Multi-vehicle Collision":
        negative_signals.append("Multi-vehicle collision — multiple party liability assessment required")

    # Auto year (vehicle age)
    auto_year = int(row.get("auto_year", 2020))
    vehicle_age = 2024 - auto_year
    if vehicle_age > 15:
        negative_signals.append(
            f"Vehicle is {vehicle_age} years old — unusual for high-value claim"
        )
    elif vehicle_age <= 5:
        positive_signals.append(
            f"Relatively new vehicle ({auto_year} model) — claim is plausible"
        )

    # Capital gains/losses (financial background)
    cap_gains = float(row.get("capital-gains", 0))
    cap_loss = float(row.get("capital-loss", 0))
    if cap_loss > 50000:
        negative_signals.append(
            "Significant financial losses in customer profile — elevated risk indicator"
        )
    elif cap_gains > 50000:
        positive_signals.append("Strong financial profile — lower incentive for fraudulent claims")

    # Months as customer
    months = int(row.get("months_as_customer", 0))
    if months < 12:
        negative_signals.append(
            f"New customer ({months} months) — limited claims history available"
        )
    elif months > 120:
        positive_signals.append(
            f"Long-term customer ({months} months) — established relationship"
        )

    return {
        "risk_signals": negative_signals,
        "positive_signals": positive_signals,
        "signal_count": len(negative_signals),
        "positive_count": len(positive_signals),
    }
