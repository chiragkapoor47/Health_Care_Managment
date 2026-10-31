"""
Unit test for AI Medical Assistant RAG Engine & Clinical Guardrails
"""

from rag_engine import ClinicalRAGEngine
from medical_rules import check_emergency

def test_emergency_detection():
    is_emergent, advisory = check_emergency("Doctor I have severe chest pain and cannot breathe")
    assert is_emergent is True
    assert "CRITICAL EMERGENCY ALERT" in advisory

def test_rag_prescription_retrieval():
    engine = ClinicalRAGEngine()
    mock_context = {
        "patientName": "Rahul Sharma",
        "activePrescriptions": [
            {
                "code": "RX-2026-904128",
                "prescribedBy": "Dr. Ananya Sharma",
                "medicines": ["Atorva 20mg Tablet - 0-0-1 (Night) for 30 days"]
            }
        ],
        "recentLabReports": [],
        "allergies": ["Penicillin"],
        "recentConsultations": []
    }
    res = engine.generate_response("What is the dose for my cholesterol medicine?", mock_context)
    assert res["isEmergency"] is False
    assert "Atorva" in res["answer"]
    assert "RX-2026-904128" in res["sources"]
    assert "DISCLAIMER" in res["disclaimer"]

def test_allergy_retrieval():
    engine = ClinicalRAGEngine()
    mock_context = {
        "patientName": "Rahul Sharma",
        "activePrescriptions": [],
        "recentLabReports": [],
        "allergies": ["Penicillin & Beta-Lactam Antibiotics"],
        "recentConsultations": []
    }
    res = engine.generate_response("Do I have any drug allergies?", mock_context)
    assert "Penicillin" in res["answer"]
    assert "Allergy Registry" in res["sources"]

if __name__ == "__main__":
    print("Testing Emergency Detection...")
    test_emergency_detection()
    print("[OK] Emergency detection passed.")

    print("Testing Prescription Retrieval & Safety...")
    test_rag_prescription_retrieval()
    print("[OK] Prescription retrieval passed.")

    print("Testing Allergy Retrieval...")
    test_allergy_retrieval()
    print("[OK] Allergy retrieval passed.")

    print("\nAll AI Medical Assistant tests passed successfully!")
