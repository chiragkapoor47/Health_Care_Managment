"""
Medical Rules & Clinical Guardrails
Enforces safety boundaries, emergency escalation, and diagnostic disclaimers.
"""

from typing import Tuple, List

EMERGENCY_KEYWORDS = [
    "chest pain", "heart attack", "shortness of breath", "can't breathe",
    "difficulty breathing", "stroke", "facial droop", "slurred speech",
    "severe bleeding", "unconscious", "passed out", "seizure", "overdose",
    "anaphylaxis", "suicide", "suicidal", "severe burn"
]

DISCLAIMER_TEXT = (
    "DISCLAIMER: This AI Medical Assistant is designed solely for patient education "
    "and health record navigation. It cannot diagnose medical conditions, prescribe "
    "medications, or replace professional clinical judgment. Always consult a qualified "
    "healthcare provider for medical advice, diagnoses, or treatment regimens."
)

EMERGENCY_ADVISORY = (
    "⚠️ **CRITICAL EMERGENCY ALERT** ⚠️\n\n"
    "Your description indicates symptoms that may require urgent or emergency medical evaluation. "
    "**Do not delay.** Please immediately contact your local emergency response service "
    "(such as 911, 112, or 102) or proceed to the nearest hospital emergency department.\n\n"
    "*This platform cannot provide emergency rescue or acute resuscitation services.*"
)

def check_emergency(query: str) -> Tuple[bool, str]:
    """Scans user query for acute red-flag symptoms requiring emergency intervention."""
    q_lower = query.lower()
    for kw in EMERGENCY_KEYWORDS:
        if kw in q_lower:
            return True, EMERGENCY_ADVISORY
    return False, ""

def sanitize_response(text: str) -> str:
    """Removes or softens definitive diagnostic claims."""
    # Ensure soft language is used
    replacements = {
        "you have diabetes": "your laboratory indicators may be consistent with elevated glucose levels, which your doctor should evaluate",
        "you have hypertension": "your recorded blood pressure measurements suggest elevated readings requiring physician review",
        "take this medication": "discuss with your doctor whether medication is indicated",
    }
    sanitized = text
    for k, v in replacements.items():
        sanitized = sanitized.replace(k, v)
    return sanitized
