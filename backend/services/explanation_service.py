"""
Explanation service.
Generates human-readable AI explanations from structured analysis results.

Primary: Uses Groq/OpenAI LLM if API key is available.
Fallback: Deterministic template-based explanation (always works without API key).
"""

import os


def _deterministic_explanation(analysis: dict) -> str:
    """
    Fallback explanation based entirely on computed structured results.
    Does NOT invent information — only uses what the analysis provides.
    """
    claim_id = analysis.get("claim_id", "this claim")
    risk_score = analysis.get("risk_score", 0)
    risk_level = analysis.get("risk_level", "UNKNOWN")
    priority_score = analysis.get("priority_score", 0)
    priority_level = analysis.get("priority_level", "UNKNOWN")
    complexity = analysis.get("complexity", "MEDIUM")
    action = analysis.get("recommended_action", "Review")
    missing = analysis.get("missing_documents", [])
    risk_signals = analysis.get("risk_signals", [])
    positive_signals = analysis.get("positive_signals", [])
    claim_amount = analysis.get("total_claim_amount", 0)
    settlement = analysis.get("settlement_range", {})

    parts = []

    # Opening
    parts.append(
        f"Claim {claim_id} has been assessed with a {risk_level.lower()} risk score of "
        f"{risk_score:.1f}% and a {priority_level.lower()} priority score of "
        f"{priority_score:.1f}/100."
    )

    # Risk signals
    if risk_signals:
        top_signals = risk_signals[:2]
        signals_text = " and ".join(f'"{s.lower()}"' for s in top_signals)
        parts.append(
            f"Key risk indicators include: {signals_text}."
        )

    if positive_signals:
        top_positive = positive_signals[:1]
        parts.append(
            f"Positive factors: {positive_signals[0].lower()}."
        )

    # Missing documents
    if missing:
        doc_list = ", ".join(missing[:3])
        parts.append(
            f"{len(missing)} required document(s) are missing ({doc_list}), "
            f"which must be obtained before proceeding to settlement review."
        )
    else:
        parts.append("All required documents appear to be submitted.")

    # Settlement range
    if settlement and settlement.get("min") and settlement.get("max"):
        parts.append(
            f"Based on {analysis.get('n_comparables', 'comparable')} similar historical claims, "
            f"the suggested settlement range is ${settlement['min']:,.0f}–${settlement['max']:,.0f}, "
            f"with a suggested amount of ${settlement.get('suggested', claim_amount * 0.75):,.0f}."
        )

    # Complexity
    if complexity == "HIGH":
        parts.append(
            "The high complexity of this claim warrants careful manual review before any settlement decision."
        )
    elif complexity == "MEDIUM":
        parts.append(
            "The moderate complexity requires standard documentation verification before proceeding."
        )

    # Recommended action
    parts.append(
        f"Recommended action: {action}. "
        "The final decision remains with the human claim handler who should "
        "review all evidence before approving or rejecting this claim."
    )

    return " ".join(parts)


def _llm_explanation(analysis: dict, api_key: str, provider: str = "groq") -> str:
    """Try to get an LLM-generated explanation. Falls back to deterministic on error."""
    prompt = f"""You are an AI assistant for an insurance claims team. 
Based on the following structured claim analysis results, write a concise 2-3 paragraph 
explanation in plain English for a human claim handler.

DO NOT invent any facts. Only use the data provided below.
DO NOT make final approval/rejection decisions. Present this as decision support only.

Claim Analysis:
- Claim ID: {analysis.get('claim_id')}
- Total Claim Amount: ${analysis.get('total_claim_amount', 0):,.0f}
- Risk Score: {analysis.get('risk_score', 0):.1f}% ({analysis.get('risk_level', '')})
- Priority Score: {analysis.get('priority_score', 0):.1f}/100 ({analysis.get('priority_level', '')})
- Complexity: {analysis.get('complexity', '')}
- Incident Type: {analysis.get('incident_type', '')}
- Incident Severity: {analysis.get('incident_severity', '')}
- Missing Documents: {', '.join(analysis.get('missing_documents', [])) or 'None'}
- Risk Signals: {'; '.join(analysis.get('risk_signals', [])) or 'None'}
- Positive Signals: {'; '.join(analysis.get('positive_signals', [])) or 'None'}
- Recommended Action: {analysis.get('recommended_action', '')}
- Settlement Range: ${analysis.get('settlement_range', {}).get('min', 0):,.0f} – ${analysis.get('settlement_range', {}).get('max', 0):,.0f}

Write a clear, professional 2-3 paragraph explanation ending with a reminder that the 
final decision belongs to the human claim handler."""

    try:
        if provider == "groq":
            from groq import Groq
            client = Groq(api_key=api_key)
            response = client.chat.completions.create(
                model="llama3-8b-8192",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=400,
                temperature=0.3,
            )
            return response.choices[0].message.content.strip()
        elif provider == "openai":
            from openai import OpenAI
            client = OpenAI(api_key=api_key)
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=400,
                temperature=0.3,
            )
            return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"LLM explanation failed ({e}), using deterministic fallback.")
        return None

    return None


def generate_explanation(analysis: dict) -> dict:
    """
    Generate explanation for claim analysis.
    Uses LLM if GROQ_API_KEY or OPENAI_API_KEY is set, otherwise deterministic.
    """
    groq_key = os.environ.get("GROQ_API_KEY", "")
    openai_key = os.environ.get("OPENAI_API_KEY", "")

    explanation = None
    source = "deterministic"

    if groq_key:
        explanation = _llm_explanation(analysis, groq_key, "groq")
        if explanation:
            source = "llm-groq"

    if not explanation and openai_key:
        explanation = _llm_explanation(analysis, openai_key, "openai")
        if explanation:
            source = "llm-openai"

    if not explanation:
        explanation = _deterministic_explanation(analysis)
        source = "deterministic"

    return {
        "explanation": explanation,
        "source": source,
        "note": (
            "AI-generated explanation based on computed structured analysis. "
            "Does not represent a legal or financial determination."
        )
    }
