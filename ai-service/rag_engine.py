"""
Retrieval-Augmented Generation (RAG) Engine
Indexes authorized patient clinical records and synthesizes safe, evidence-grounded responses.
"""

import os
from typing import Dict, Any, List
from medical_rules import check_emergency, sanitize_response, DISCLAIMER_TEXT

class ClinicalRAGEngine:
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY") or os.getenv("GEMINI_API_KEY")
        self.provider = "remote" if self.api_key else "local_clinical"

    def retrieve_relevant_context(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Filters authorized clinical context relevant to user query."""
        q = query.lower()
        matched = {
            "prescriptions": [],
            "lab_reports": [],
            "allergies": [],
            "consultations": [],
        }

        # Check allergies
        if any(term in q for term in ["allergy", "allergies", "allergic", "reaction", "penicillin", "peanut"]):
            matched["allergies"] = context.get("allergies", [])

        # Check prescriptions / medicines
        if any(term in q for term in ["medicine", "prescription", "dose", "drug", "tablet", "take", "atorva", "augmentin"]):
            matched["prescriptions"] = context.get("activePrescriptions", [])

        # Check lab reports
        if any(term in q for term in ["lab", "test", "report", "blood", "cholesterol", "lipid", "cbc", "sugar"]):
            matched["lab_reports"] = context.get("recentLabReports", [])

        # Check consultations / symptoms
        if any(term in q for term in ["doctor", "consultation", "diagnosis", "symptom", "blood pressure", "hypertension"]):
            matched["consultations"] = context.get("recentConsultations", [])

        return matched

    def generate_response(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        # 1. Emergency safety gate
        is_emergent, advisory = check_emergency(query)
        if is_emergent:
            return {
                "answer": advisory,
                "sources": [],
                "disclaimer": DISCLAIMER_TEXT,
                "isEmergency": True,
            }

        # 2. Retrieve relevant authorized clinical records
        matched = self.retrieve_relevant_context(query, context)
        sources = []
        response_sections = []

        patient_name = context.get("patientName", "Patient")

        # Handle Prescriptions
        if matched["prescriptions"]:
            p_lines = []
            for rx in matched["prescriptions"]:
                sources.append(rx.get("code", "Prescription"))
                p_lines.append(f"• **{rx.get('code')}** (Prescribed by Dr. {rx.get('prescribedBy')}):")
                for med in rx.get("medicines", []):
                    p_lines.append(f"   - {med}")
            response_sections.append("### 📋 Active Prescriptions\n" + "\n".join(p_lines))

        # Handle Lab Reports
        if matched["lab_reports"]:
            l_lines = []
            for lab in matched["lab_reports"]:
                sources.append(lab.get("testName", "Diagnostic Report"))
                l_lines.append(f"• **{lab.get('testName')}** (Completed: {lab.get('completedAt', 'Recently')}):")
                for res in lab.get("results", []):
                    l_lines.append(f"   - {res}")
            response_sections.append("### 🧪 Laboratory Diagnostic Results\n" + "\n".join(l_lines))

        # Handle Allergies
        if matched["allergies"]:
            a_lines = [f"• {a}" for a in matched["allergies"]]
            sources.append("Allergy Registry")
            response_sections.append("### ⚠️ Recorded Allergies\n" + "\n".join(a_lines))

        # Handle Consultations
        if matched["consultations"]:
            c_lines = []
            for c in matched["consultations"]:
                sources.append("Consultation Summary")
                c_lines.append(f"• **Assessment:** {c.get('diagnosis')}\n  *Treatment Strategy:* {c.get('treatmentPlan')}")
            response_sections.append("### 🩺 Clinical Consultation Summary\n" + "\n".join(c_lines))

        # If specific sections matched, assemble response
        if response_sections:
            body = f"Hello {patient_name}, here is the information retrieved from your authorized health records:\n\n"
            body += "\n\n".join(response_sections)
            body += "\n\n**Educational Summary:** These records reflect clinical decisions made by your treating healthcare team. Always discuss any planned changes in dosage or treatment with your doctor."
        else:
            body = (
                f"Hello {patient_name},\n\nI can assist you with understanding your health records. "
                "I have verified access to your active prescriptions, pathology test reports, and documented allergies.\n\n"
                "You may ask questions like:\n"
                "• *'What is the dosage for my cholesterol medication?'*\n"
                "• *'Explain the abnormal values in my recent lipid profile test.'*\n"
                "• *'Do I have any recorded drug allergies?'*"
            )
            sources.append("Patient Health Profile")

        sanitized_body = sanitize_response(body)

        return {
            "answer": sanitized_body,
            "sources": list(set(sources)),
            "disclaimer": DISCLAIMER_TEXT,
            "isEmergency": False,
        }
