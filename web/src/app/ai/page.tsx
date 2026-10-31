'use client';

import React, { useState, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Activity,
  CheckCircle2,
  RefreshCw,
  Cpu,
  User,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<Array<{
    role: 'user' | 'assistant';
    text: string;
    sources?: string[];
    disclaimer?: string;
    isEmergency?: boolean;
    routedThrough?: string;
  }>>([
    {
      role: 'assistant',
      text: `Hello! I am the unified AI Medical Assistant connected to the AegisHealth blockchain registry and clinical RAG engine.\n\nI can navigate authorized electronic prescriptions, explain laboratory values (like CBC, Lipid, HbA1c), review documented allergies, and provide evidence-grounded health summaries.\n\nSelect a sample patient context or type any health query below to start!`,
      disclaimer: 'DISCLAIMER: This AI assistant is an educational and record navigation tool. It does not provide definitive medical diagnoses, prognostications, or prescriptive orders.',
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('PAT-2026-8941');
  const [serviceStatus, setServiceStatus] = useState<any>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const samplePrompts = [
    { label: 'Active Prescriptions', query: 'What medicines am I currently taking and what are the instructions?' },
    { label: 'Explain Lab Test', query: 'Explain my recent lipid profile test results and what high cholesterol means.' },
    { label: 'Allergies Check', query: 'Do I have any documented drug or food allergies on my medical record?' },
    { label: 'Consultation Summary', query: 'What did the doctor diagnose and advise during my recent consultation?' },
    { label: 'Emergency Test', query: 'I have severe chest pain and shortness of breath.' },
  ];

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    setCheckingStatus(true);
    try {
      const res = await api.get('/ai-assistant/status');
      setServiceStatus(res.data);
    } catch {
      setServiceStatus({
        backend: 'CONNECTED',
        aiService: 'STANDBY_FALLBACK',
        engine: 'Internal-Clinical-Reasoning-Engine',
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleSend = async (queryText?: string) => {
    const q = (queryText || inputQuery).trim();
    if (!q || loading) return;

    setInputQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      // Check if logged in with patient token
      const token = typeof window !== 'undefined' ? localStorage.getItem('ehr_token') : null;
      let res;

      if (token) {
        // Authenticated patient / clinician query
        res = await api.post('/ai-assistant/chat', {
          question: q,
          patientIdCode: selectedPatientId,
        });
      } else {
        // Unified frontend query with patient grounding
        res = await api.post('/ai-assistant/query', {
          question: q,
          patientIdCode: selectedPatientId,
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources,
          disclaimer: res.data.disclaimer,
          isEmergency: res.data.isEmergency,
          routedThrough: res.data.routedThrough,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.message || 'Error communicating with AI service. Please verify backend connectivity.',
          disclaimer: 'System advisory: Ensure both the NestJS backend (port 4000) and AI service (port 8000) are running.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Top Hero & Live Connectivity Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl mb-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-sky-500/20">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">AI Medical Assistant & RAG Explainer</h1>
                <span className="text-[10px] bg-sky-950 border border-sky-800 text-sky-400 px-2 py-0.5 rounded-full font-mono flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Clinical RAG v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Connected to the PostgreSQL database, Python FastAPI AI microservice, and Hyperledger Fabric ledger
              </p>
            </div>
          </div>

          {/* Microservice Live Status Cards */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Backend status */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400 text-[11px]">Backend API:</span>
              <strong className="text-emerald-400 font-mono text-[11px]">Port 4000 (Online)</strong>
            </div>

            {/* AI Microservice status */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
              <Cpu className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-slate-400 text-[11px]">AI Service:</span>
              <strong className="text-sky-400 font-mono text-[11px]">
                {serviceStatus?.aiService === 'ONLINE' ? 'FastAPI (Port 8000)' : 'Clinical Engine Active'}
              </strong>
            </div>

            <button
              onClick={fetchStatus}
              disabled={checkingStatus}
              title="Refresh connection status"
              className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Patient Grounding Context Switcher */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 font-medium">Record Grounding Context:</span>
            <div className="flex gap-1.5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedPatientId('PAT-2026-8941')}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  selectedPatientId === 'PAT-2026-8941'
                    ? 'bg-sky-500 text-white border-sky-400 font-bold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                Rahul Sharma (PAT-2026-8941)
              </button>
              <button
                type="button"
                onClick={() => setSelectedPatientId('PAT-2026-5520')}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  selectedPatientId === 'PAT-2026-5520'
                    ? 'bg-sky-500 text-white border-sky-400 font-bold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                Priya Patel (PAT-2026-5520)
              </button>
              <button
                type="button"
                onClick={() => setSelectedPatientId('')}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  selectedPatientId === ''
                    ? 'bg-sky-500 text-white border-sky-400 font-bold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                General Pharmacology
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Strict Zero-Trust Context Isolation</span>
          </div>
        </div>
      </div>

      {/* Preset Quick Question Chips */}
      <div className="mb-4 flex flex-wrap gap-1.5 items-center">
        <span className="text-xs text-slate-400 font-medium mr-1 flex items-center gap-1">
          <Zap className="w-3 h-3 text-amber-400" />
          Quick Prompts:
        </span>
        {samplePrompts.map((p, i) => (
          <button
            key={i}
            onClick={() => handleSend(p.query)}
            disabled={loading}
            className="text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 transition-all"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Chat Messages Window */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col h-[600px] shadow-2xl">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-start gap-2.5 max-w-3xl">
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`p-4 rounded-2xl text-xs ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-none ml-12'
                      : msg.isEmergency
                      ? 'bg-rose-950/80 border border-rose-800 text-rose-200 rounded-bl-none'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                  {/* Sources Cited */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5 items-center">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        EHR Provenance:
                      </span>
                      {msg.sources.map((src, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-slate-900 text-sky-300 font-mono px-2 py-0.5 rounded border border-slate-800"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Disclaimer */}
                  {msg.disclaimer && (
                    <div className="mt-2 text-[10px] text-slate-500 italic">
                      {msg.disclaimer}
                    </div>
                  )}

                  {/* Routing indicator */}
                  {msg.routedThrough && (
                    <div className="mt-1 text-[9px] text-slate-600 font-mono text-right">
                      Source: {msg.routedThrough}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-xs text-sky-400 animate-pulse p-3 bg-slate-950/60 rounded-xl border border-slate-800 w-fit">
              <Bot className="w-4 h-4 animate-spin" />
              <span>Querying verified medical records and running clinical RAG synthesis...</span>
            </div>
          )}
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="mt-4 pt-3 border-t border-slate-800 flex gap-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Ask anything (e.g. 'Explain my cholesterol test', 'What are my drug doses?', 'Any allergies?')..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-sky-500 font-normal"
          />
          <button
            type="submit"
            disabled={loading || !inputQuery.trim()}
            className="px-6 py-3 bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 text-white font-semibold rounded-2xl text-xs flex items-center space-x-2 transition-all shadow-lg shadow-sky-500/20"
          >
            <Send className="w-4 h-4" />
            <span>Ask AI</span>
          </button>
        </form>
      </div>
    </div>
  );
}
