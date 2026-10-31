'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  Pill,
  UserCheck,
  ShieldAlert,
  ArrowRight,
  Database,
  Cpu,
  Lock,
  Search,
  CheckCircle,
  XCircle,
  FileText,
  Bot,
  Sparkles,
} from 'lucide-react';
import { DEMO_ACCOUNTS, api } from '../lib/api';

export default function HomePage() {
  const router = useRouter();
  const [verifyCode, setVerifyCode] = useState('RX-2026-904128');
  const [tamperTest, setTamperTest] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  const handleLaunchRole = async (acc: typeof DEMO_ACCOUNTS[0]) => {
    try {
      const res = await api.post('/auth/login', {
        email: acc.email,
        password: acc.pass,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push(acc.path);
    } catch (e: any) {
      alert(`Login failed: ${e.response?.data?.message || e.message}`);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    setVerificationResult(null);
    try {
      const isRx = verifyCode.startsWith('RX');
      const endpoint = isRx ? `/prescriptions/verify/${verifyCode}` : `/lab/reports/verify/${verifyCode}`;
      const tamperQuery = tamperTest ? '?tamperHash=0000000000000000000000000000000000000000000000000000000000000000' : '';
      const res = await api.get(endpoint + tamperQuery);
      setVerificationResult(res.data);
    } catch (err: any) {
      setVerificationResult({
        isAuthentic: false,
        verificationResult: 'NOT_FOUND',
        message: err.response?.data?.message || 'Record not found in blockchain registry',
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="bg-slate-950 text-slate-100 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.15),transparent_50%)]" />
        <div className="max-w-7xl mx-auto relative z-10 text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-sky-950/80 border border-sky-800 text-sky-400 text-xs font-medium mb-6">
            <Lock className="w-3.5 h-3.5" />
            <span>Zero-Trust Architecture • Hyperledger Fabric v2.5 • AES-256-GCM</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight sm:leading-tight">
            Commercial Blockchain Healthcare Platform &{' '}
            <span className="bg-gradient-to-r from-sky-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              AI Medical Assistant
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-3xl mx-auto">
            A unified ecosystem connecting <strong className="text-slate-200">Patients</strong>,{' '}
            <strong className="text-slate-200">Doctors</strong>,{' '}
            <strong className="text-slate-200">Pathology Laboratories</strong>, and{' '}
            <strong className="text-slate-200">Pharmacies</strong> with granular consent management,
            cryptographic document provenance, and an intelligent clinical RAG assistant.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => handleLaunchRole(DEMO_ACCOUNTS[0])}
              className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold shadow-lg shadow-sky-500/25 flex items-center space-x-2 transition-all hover:scale-[1.02]"
            >
              <span>Explore as Patient</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleLaunchRole(DEMO_ACCOUNTS[1])}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 flex items-center space-x-2 transition-all"
            >
              <Stethoscope className="w-4 h-4 text-sky-400" />
              <span>Doctor Dashboard</span>
            </button>
            <Link
              href="/ai"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500/20 to-indigo-500/20 hover:from-sky-500/30 hover:to-indigo-500/30 text-sky-300 hover:text-white font-semibold border border-sky-500/40 flex items-center space-x-2 transition-all hover:scale-[1.02]"
            >
              <Bot className="w-4 h-4 text-sky-400" />
              <span>AI Medical Assistant</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </Link>
            <button
              onClick={() => handleLaunchRole(DEMO_ACCOUNTS[4])}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 flex items-center space-x-2 transition-all"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>Admin & Ledger</span>
            </button>
          </div>
        </div>
      </section>

      {/* Stakeholder Role Launchpads */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-white">Five Connected Stakeholder Dashboards</h2>
          <p className="text-sm text-slate-400">Click any card to immediately launch that stakeholder experience</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Patient Card */}
          <div
            onClick={() => handleLaunchRole(DEMO_ACCOUNTS[0])}
            className="group cursor-pointer bg-slate-900/80 border border-slate-800 hover:border-sky-500/50 p-6 rounded-2xl transition-all hover:shadow-xl hover:shadow-sky-500/10"
          >
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 mb-4 group-hover:scale-110 transition-transform">
              <UserCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white group-hover:text-sky-400 transition-colors">Patient Application</h3>
            <p className="text-xs text-slate-400 mt-2">
              Sovereign health records, active consent granting/revocation, appointment scheduling, and AI medical assistant chat.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-sky-400 space-x-1">
              <span>Launch Patient Portal</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Doctor Card */}
          <div
            onClick={() => handleLaunchRole(DEMO_ACCOUNTS[1])}
            className="group cursor-pointer bg-slate-900/80 border border-slate-800 hover:border-teal-500/50 p-6 rounded-2xl transition-all hover:shadow-xl hover:shadow-teal-500/10"
          >
            <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-4 group-hover:scale-110 transition-transform">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white group-hover:text-teal-400 transition-colors">Doctor Web Dashboard</h3>
            <p className="text-xs text-slate-400 mt-2">
              Patient search, consent enforcement check, electronic prescriptions with QR codes, and lab test requisitions.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-teal-400 space-x-1">
              <span>Launch Doctor Console</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Lab Card */}
          <div
            onClick={() => handleLaunchRole(DEMO_ACCOUNTS[2])}
            className="group cursor-pointer bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 p-6 rounded-2xl transition-all hover:shadow-xl hover:shadow-indigo-500/10"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <FlaskConical className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors">Pathology Laboratory</h3>
            <p className="text-xs text-slate-400 mt-2">
              Sample collection, structured test reporting, abnormal flags, SHA-256 calculation, and Hyperledger Fabric registration.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-indigo-400 space-x-1">
              <span>Launch Lab Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Pharmacy Card */}
          <div
            onClick={() => handleLaunchRole(DEMO_ACCOUNTS[3])}
            className="group cursor-pointer bg-slate-900/80 border border-slate-800 hover:border-amber-500/50 p-6 rounded-2xl transition-all hover:shadow-xl hover:shadow-amber-500/10"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-110 transition-transform">
              <Pill className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">Pharmacy & Dispensing</h3>
            <p className="text-xs text-slate-400 mt-2">
              QR prescription verification against blockchain, batch inventory control, partial dispensing, and receipt generation.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-amber-400 space-x-1">
              <span>Launch Pharmacy Console</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Super Admin Card */}
          <div
            onClick={() => handleLaunchRole(DEMO_ACCOUNTS[4])}
            className="group cursor-pointer bg-slate-900/80 border border-slate-800 hover:border-purple-500/50 p-6 rounded-2xl transition-all hover:shadow-xl hover:shadow-purple-500/10"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white group-hover:text-purple-400 transition-colors">Super Admin & Explorer</h3>
            <p className="text-xs text-slate-400 mt-2">
              Stakeholder accreditation queue, live blockchain ledger transaction viewer, system security audits, and platform metrics.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-purple-400 space-x-1">
              <span>Launch Admin Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Architecture Card */}
          <div className="bg-slate-900/50 border border-dashed border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                <Database className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Full-Stack Prototype</h3>
              <p className="text-xs text-slate-400 mt-2">
                NestJS • Prisma • PostgreSQL • Hyperledger Fabric Go Chaincode • Python FastAPI RAG AI • Expo Android React Native.
              </p>
            </div>
            <div className="text-xs text-emerald-400 font-mono mt-4">
              ● Ready for investor & hospital demo
            </div>
          </div>
        </div>
      </section>

      {/* Live Blockchain Verification Sandbox */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Lock className="w-64 h-64 text-sky-400" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                <Search className="w-4 h-4" />
              </div>
              <h3 className="text-xl font-bold text-white">Live Blockchain Verification Sandbox</h3>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Test tamper-detection against Hyperledger Fabric. You can verify authentic documents or inject a simulated bit-flip to demonstrate cryptographic mismatch detection.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="e.g. RX-2026-904128 or LBR-2026-339102"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-500"
              />
              <button
                onClick={handleVerify}
                disabled={verifying}
                className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-sm transition-all"
              >
                {verifying ? 'Querying Ledger...' : 'Verify on Blockchain'}
              </button>
            </div>

            <div className="mt-4 flex items-center space-x-2">
              <input
                type="checkbox"
                id="tamperCheck"
                checked={tamperTest}
                onChange={(e) => setTamperTest(e.target.checked)}
                className="w-4 h-4 text-sky-500 bg-slate-950 border-slate-700 rounded focus:ring-sky-500"
              />
              <label htmlFor="tamperCheck" className="text-xs text-slate-400 cursor-pointer">
                Simulate Tampered Document (inject altered SHA-256 hash to test tamper alert)
              </label>
            </div>

            {/* Result Box */}
            {verificationResult && (
              <div
                className={`mt-6 p-4 rounded-2xl border ${
                  verificationResult.isAuthentic
                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                }`}
              >
                <div className="flex items-start space-x-3">
                  {verificationResult.isAuthentic ? (
                    <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-sm">
                      {verificationResult.isAuthentic ? 'Cryptographically Verified Authentic' : 'Tamper Alert / Verification Mismatch'}
                    </div>
                    {verificationResult.isAuthentic ? (
                      <>
                        <div>Issuer: {verificationResult.doctorName || verificationResult.labName}</div>
                        <div>Patient: {verificationResult.patientName} ({verificationResult.patientIdCode})</div>
                        <div className="font-mono text-[10px] break-all opacity-80">Ledger Hash: {verificationResult.documentHash}</div>
                        <div className="font-mono text-[10px] text-emerald-400">Blockchain TxID: {verificationResult.blockchainTxId}</div>
                      </>
                    ) : (
                      <div>{verificationResult.message || 'Calculated document hash does not match the immutable ledger state!'}</div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
