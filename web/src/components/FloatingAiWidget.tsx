'use client';

import React, { useState } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Maximize2,
  Minimize2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { api } from '../lib/api';

export default function FloatingAiWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{
    role: 'user' | 'assistant';
    text: string;
    sources?: string[];
    isEmergency?: boolean;
  }>>([
    {
      role: 'assistant',
      text: 'Hi! I am your AI Medical Assistant. Ask me anything about medications, test parameters, or clinical records.',
    },
  ]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;

    setQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await api.post('/ai-assistant/query', {
        question: q,
        patientIdCode: 'PAT-2026-8941',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources,
          isEmergency: res.data.isEmergency,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Unable to connect to the AI assistant right now. Please check backend connectivity.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2.5 px-4 py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-full shadow-2xl shadow-sky-500/30 transition-all hover:scale-105 group border border-sky-400/30"
        >
          <div className="relative">
            <Bot className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-900" />
          </div>
          <span className="text-xs font-bold tracking-tight">AI Medical Assistant</span>
        </button>
      )}

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div className="w-[360px] sm:w-[420px] h-[520px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center text-white">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  AI Medical Assistant
                  <span className="text-[9px] bg-sky-950 text-sky-400 border border-sky-800 px-1.5 py-0.2 rounded font-mono">
                    RAG
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">Grounded in verified EHR records</div>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <Link
                href="/ai"
                onClick={() => setIsOpen(false)}
                title="Expand to Fullscreen AI Console"
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-none'
                      : msg.isEmergency
                      ? 'bg-rose-950 border border-rose-800 text-rose-200 rounded-bl-none'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed text-[11px]">{msg.text}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-1 border-t border-slate-800 flex flex-wrap gap-1">
                      {msg.sources.map((s, idx) => (
                        <span key={idx} className="text-[9px] bg-slate-900 text-sky-400 px-1.5 py-0.5 rounded font-mono">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-[10px] text-sky-400 animate-pulse flex items-center space-x-1.5">
                <Bot className="w-3.5 h-3.5 animate-spin" />
                <span>Consulting clinical records...</span>
              </div>
            )}
          </div>

          {/* Quick prompt buttons */}
          <div className="px-3 py-1.5 bg-slate-950/80 border-t border-slate-800/80 flex gap-1 overflow-x-auto text-[10px]">
            <button
              onClick={() => {
                setQuery('What medicines am I currently taking?');
              }}
              className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded whitespace-nowrap"
            >
              💊 My Medicines
            </button>
            <button
              onClick={() => {
                setQuery('Explain my recent cholesterol lab test.');
              }}
              className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded whitespace-nowrap"
            >
              🧪 Lab Results
            </button>
            <button
              onClick={() => {
                setQuery('What allergies do I have?');
              }}
              className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded whitespace-nowrap"
            >
              ⚠️ Allergies
            </button>
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask medical question..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 font-normal"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="p-2.5 bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 text-white rounded-xl transition-all"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
