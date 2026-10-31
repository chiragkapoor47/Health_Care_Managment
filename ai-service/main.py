"""
FastAPI Microservice for AI Medical Assistant & RAG Engine
Provides strictly-scoped, patient-authorized clinical explanations with guardrails.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
from rag_engine import ClinicalRAGEngine

app = FastAPI(
    title="Healthcare AI Medical Assistant Microservice",
    description="Zero-trust RAG AI assistant grounded in verified patient medical records.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_engine = ClinicalRAGEngine()

class ChatRequest(BaseModel):
    question: str = Field(..., description="The patient's health or record question")
    medicalContext: Dict[str, Any] = Field(..., description="Authorized patient clinical records")

class ChatResponse(BaseModel):
    answer: str
    sources: List[str]
    disclaimer: str
    isEmergency: bool

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-medical-assistant", "engine": rag_engine.provider}

@app.post("/api/chat", response_model=ChatResponse)
def chat_with_assistant(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    
    result = rag_engine.generate_response(req.question, req.medicalContext)
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
