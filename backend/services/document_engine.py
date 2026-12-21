"""
Document engine - business-rule layer.
Since the Kaggle dataset does NOT contain document submission records,
this engine generates synthetic document status based on claim characteristics.
Clearly isolated from dataset statistics.
"""

import random
import hashlib

# Required documents by incident type (business rules)
REQUIRED_DOCUMENTS = {
    "Multi-vehicle Collision": [
        "Claim Form",
        "Policy Document",
        "Vehicle Documents",
        "FIR / Police Report",
        "Repair Estimate",
        "Survey Report",
        "Photographs of Damage",
    ],
    "Single Vehicle Collision": [
        "Claim Form",
        "Policy Document",
        "Vehicle Documents",
        "FIR / Police Report",
        "Repair Estimate",
        "Survey Report",
    ],
    "Vehicle Theft": [
        "Claim Form",
        "Policy Document",
        "Vehicle Documents",
        "FIR / Police Report",
        "Non-Traceable Certificate",
        "Keys Submission",
    ],
    "Parked Car": [
        "Claim Form",
        "Policy Document",
        "Vehicle Documents",
        "Photographs of Damage",
        "Repair Estimate",
    ],
}

DEFAULT_DOCS = [
    "Claim Form",
    "Policy Document",
    "Vehicle Documents",
    "FIR / Police Report",
    "Repair Estimate",
]


def _deterministic_probability(claim_id: str, doc: str) -> float:
    """Generate deterministic 'submitted' probability for a claim+doc pair."""
    seed = int(hashlib.md5(f"{claim_id}:{doc}".encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)
    return rng.random()


def get_document_status(claim_id: str, incident_type: str,
                        police_report_available: str,
                        property_damage: str) -> dict:
    """
    Returns document checklist for a claim.
    NOTE: This is a SYNTHETIC supplementary layer, not from the Kaggle dataset.
    
    Uses dataset fields as hints:
    - police_report_available: if YES -> FIR submitted
    - property_damage: if YES -> Survey Report / Repair Estimate more likely
    """
    required = REQUIRED_DOCUMENTS.get(incident_type, DEFAULT_DOCS)
    documents = []

    for doc in required:
        # Use real dataset hints where possible
        if "Police" in doc or "FIR" in doc:
            submitted = police_report_available == "YES"
        elif "Survey" in doc or "Repair" in doc:
            submitted = property_damage == "YES" or _deterministic_probability(claim_id, doc) > 0.45
        elif doc in ["Claim Form", "Policy Document", "Vehicle Documents"]:
            # Common docs - most likely submitted
            submitted = _deterministic_probability(claim_id, doc) > 0.15
        else:
            submitted = _deterministic_probability(claim_id, doc) > 0.4

        documents.append({"document": doc, "submitted": submitted})

    submitted_count = sum(1 for d in documents if d["submitted"])
    missing_count = len(documents) - submitted_count
    missing_docs = [d["document"] for d in documents if not d["submitted"]]

    if missing_count == 0:
        next_action = "All documents received. Proceed to settlement review."
    elif missing_count == 1:
        next_action = f"Request 1 missing document: {missing_docs[0]}"
    else:
        next_action = f"Request {missing_count} missing documents before settlement review."

    return {
        "documents": documents,
        "total_required": len(required),
        "submitted_count": submitted_count,
        "missing_count": missing_count,
        "missing_documents": missing_docs,
        "completeness_pct": round(submitted_count / len(required) * 100, 1),
        "next_action": next_action,
        "synthetic_note": (
            "Document status is derived from business rules and dataset hints "
            "(police_report_available, property_damage). Not from actual submission records."
        )
    }
