'use client';

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  FileText,
  ShieldCheck,
  Bot,
  Calendar,
  AlertCircle,
  Clock,
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  QrCode,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function PatientDashboard() {
  const [activeTab, setActiveTab] = useState<'records' | 'consent' | 'aiAssistant' | 'appointments'>('records');
  const [dashboard, setDashboard] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);

  // Consent Grant State
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [consentScope, setConsentScope] = useState('ALL');
  const [consentDays, setConsentDays] = useState(30);
  const [grantingConsent, setGrantingConsent] = useState(false);

  // AI Chat State
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; sources?: string[]; disclaimer?: string; isEmergency?: boolean }>>([
    {
      role: 'assistant',
      text: 'Hello Rahul! I am your AI Medical Assistant grounded in your verified health records. You can ask me to explain your recent lipid test, check your active medications, or review your documented allergies.',
      disclaimer: 'DISCLAIMER: This assistant is for educational and record navigation purposes only. It does not provide diagnoses or prescribe medications.',
    },
  ]);
  const [userInput, setUserInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchDashboard();
    fetchDoctors();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/patients/dashboard');
      setDashboard(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/patients/doctors');
      setDoctors(res.data);
      if (res.data.length > 0) setSelectedDoctorId(res.data[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleGrantConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId) return alert('Please select a doctor');
    setGrantingConsent(true);
    try {
      await api.post('/consent/grant', {
        doctorId: selectedDoctorId,
        scope: consentScope,
        durationDays: consentDays,
      });
      alert('Consent granted and anchored on Hyperledger Fabric!');
      fetchDashboard();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to grant consent');
    } finally {
      setGrantingConsent(false);
    }
  };

  const handleRevokeConsent = async (consentId: string) => {
    if (!confirm('Are you sure you want to revoke this consent immediately? The doctor will lose all access.')) return;
    try {
      await api.put(`/consent/revoke/${consentId}`);
      alert('Consent revoked and updated on blockchain ledger!');
      fetchDashboard();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to revoke consent');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || aiLoading) return;

    const q = userInput;
    setUserInput('');
    setChatMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAiLoading(true);

    try {
      const res = await api.post('/ai-assistant/chat', { question: q });
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources,
          disclaimer: res.data.disclaimer,
          isEmergency: res.data.isEmergency,
        },
      ]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Unable to connect to the medical assistant service at the moment.',
          disclaimer: 'Please consult your doctor directly.',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Profile Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-xl">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-sky-500/20">
            {dashboard?.user?.fullName?.charAt(0) || 'R'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white">{dashboard?.user?.fullName || 'Rahul Sharma'}</h1>
              <span className="text-xs bg-sky-950 border border-sky-800 text-sky-400 px-2.5 py-0.5 rounded-full font-mono">
                {dashboard?.patientIdCode || 'PAT-2026-8941'}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              ABHA ID: <strong className="text-slate-200 font-mono">{dashboard?.abhaId || '91-4402-9812-7721'}</strong> • Blood Group: <strong className="text-slate-200">B+</strong>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Emergency Contact: {dashboard?.emergencyContact || '+91-9811002233'}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div className="text-xs">
            <div className="font-bold text-emerald-400">Zero-Trust Protected</div>
            <div className="text-[10px] text-slate-400">Patient-Sovereign Access</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-8">
        {[
          { key: 'records', label: 'My Health Records', icon: FileText },
          { key: 'consent', label: 'Consent Management', icon: ShieldCheck, count: dashboard?.consents?.filter((c: any) => c.status === 'ACTIVE').length },
          { key: 'aiAssistant', label: 'AI Health Assistant', icon: Bot },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
                isActive
                  ? 'border-sky-400 text-sky-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="px-1.5 py-0.2 bg-sky-500 text-white rounded-full text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Records Tab */}
      {activeTab === 'records' && (
        <div className="mt-6 space-y-6">
          {/* Active Prescriptions */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-sky-400" />
              <span>Verifiable Electronic Prescriptions</span>
            </h2>

            {dashboard?.prescriptions?.map((rx: any) => (
              <div key={rx.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <span className="font-mono font-bold text-sky-400 text-sm">{rx.prescriptionCode}</span>
                    <span className="ml-2 text-slate-400">Prescribed by Dr. {rx.doctor?.user?.fullName}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                      {rx.status}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(rx.prescriptionDate).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div className="sm:col-span-2 space-y-2">
                    <div className="font-semibold text-slate-300">Diagnosis: {rx.diagnosis}</div>
                    <div className="space-y-1">
                      {rx.items?.map((item: any) => (
                        <div key={item.id} className="p-2 bg-slate-900 rounded-lg text-slate-200">
                          <strong>{item.medicineName}</strong> {item.dosage} — {item.frequency} ({item.durationDays} days)
                          <div className="text-[10px] text-slate-400">Notes: {item.specialNotes || 'Take as instructed'}</div>
                        </div>
                      ))}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 break-all">Doc Hash: {rx.documentHash}</div>
                  </div>

                  {rx.qrCodeUrl && (
                    <div className="flex flex-col items-center">
                      <img src={rx.qrCodeUrl} alt="Prescription QR" className="w-28 h-28 bg-white p-1.5 rounded-xl" />
                      <span className="text-[9px] text-slate-400 mt-1 font-mono">Pharmacist Verification QR</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Finalized Lab Reports */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Finalized Diagnostic Pathology Reports</span>
            </h2>

            {dashboard?.labOrders?.filter((lo: any) => lo.report).map((lo: any) => (
              <div key={lo.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <div>
                    <span className="font-bold text-white">{lo.test?.testName}</span>
                    <span className="ml-2 font-mono text-indigo-400">({lo.report?.reportCode})</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Completed: {new Date(lo.completedAt).toLocaleDateString()}</span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="font-semibold text-slate-300">Measured Biomarkers:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lo.report?.results?.map((res: any) => (
                      <div key={res.id} className="p-2 bg-slate-900 rounded-lg flex justify-between items-center">
                        <div>
                          <div className="text-white font-medium">{res.parameterName}</div>
                          <div className="text-[10px] text-slate-400">Ref: {res.referenceRange}</div>
                        </div>
                        <div className="text-right">
                          <span className={`font-bold ${res.isAbnormal ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {res.measuredValue} {res.unit}
                          </span>
                          {res.isAbnormal && (
                            <span className="ml-1 text-[9px] bg-rose-950 text-rose-400 px-1 py-0.2 rounded border border-rose-800">
                              {res.flag}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 bg-slate-900/60 rounded-lg text-slate-400 mt-2 text-[11px]">
                    <strong>Pathologist Remark:</strong> {lo.report?.overallRemark}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 break-all">Doc Hash: {lo.report?.documentHash}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Consent Management Tab */}
      {activeTab === 'consent' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Grant New Consent */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-2">Grant Clinical Consent</h2>
            <p className="text-xs text-slate-400 mb-4">
              Authorize a registered doctor to access your medical records with granular scopes and time-bounded validity.
            </p>

            <form onSubmit={handleGrantConsent} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Select Doctor</label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-sky-500"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.user?.fullName} ({d.specialization})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Access Scope</label>
                <select
                  value={consentScope}
                  onChange={(e) => setConsentScope(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="ALL">ALL (Prescriptions, Labs, Consultations)</option>
                  <option value="PRESCRIPTIONS_ONLY">Prescriptions Only</option>
                  <option value="LABS_ONLY">Diagnostic Lab Reports Only</option>
                  <option value="CONSULTATIONS_ONLY">Consultations Only</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={consentDays}
                  onChange={(e) => setConsentDays(parseInt(e.target.value) || 30)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={grantingConsent}
                className="w-full py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-sky-500/20"
              >
                {grantingConsent ? 'Recording on Ledger...' : 'Grant Consent & Anchor on Chain'}
              </button>
            </form>
          </div>

          {/* Active & Historical Permissions */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Active & Historical Permissions</h2>

            <div className="space-y-3">
              {dashboard?.consents?.map((c: any) => (
                <div key={c.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <div className="font-bold text-white text-sm">{c.doctor?.user?.fullName}</div>
                    <div className="text-slate-400">
                      Scope: <strong className="text-sky-400">{c.scope}</strong> • Valid until: {new Date(c.validUntil).toLocaleDateString()}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 break-all mt-0.5">
                      Fabric Tx: {c.blockchainTxId || 'Committed'}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.status === 'ACTIVE'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleRevokeConsent(c.id)}
                        className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-lg text-xs font-semibold"
                      >
                        Revoke Access
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Assistant Chat Tab */}
      {activeTab === 'aiAssistant' && (
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col h-[600px]">
          {/* Header */}
          <div className="flex justify-between items-center pb-4 border-b border-slate-800 mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">AI Clinical Assistant & RAG Explainer</h2>
                <p className="text-[11px] text-slate-400">Retrieves only authorized records from your profile</p>
              </div>
            </div>
            <div className="text-xs text-slate-400 font-mono hidden sm:block">Model: Clinical-RAG v1</div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl p-4 rounded-2xl text-xs ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-none'
                      : msg.isEmergency
                      ? 'bg-rose-950/80 border border-rose-800 text-rose-200 rounded-bl-none'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex flex-wrap gap-1 items-center">
                      <span className="text-[10px] text-slate-400">Sources:</span>
                      {msg.sources.map((src, i) => (
                        <span key={i} className="text-[10px] bg-slate-900 text-sky-300 px-2 py-0.5 rounded border border-slate-800">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.disclaimer && (
                    <div className="mt-2 text-[10px] text-slate-500 italic">
                      {msg.disclaimer}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="text-xs text-slate-400 animate-pulse">
                Assistant is retrieving your clinical records and preparing an answer...
              </div>
            )}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="Ask about your cholesterol test, medication schedule, or allergies..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="px-5 py-3 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-xs flex items-center space-x-1 transition-all shadow-lg shadow-sky-500/20"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
