'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  Pill,
  Smartphone,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import { api, DEMO_ACCOUNTS } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<'PATIENT' | 'DOCTOR' | 'LAB' | 'PHARMACY' | 'ADMIN'>('PATIENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 1. Patient Form State
  const [patientId, setPatientId] = useState('PAT-2026-8941');
  const [patientOtp, setPatientOtp] = useState('123456');
  const [otpSent, setOtpSent] = useState(false);

  // 2. Doctor Form State
  const [doctorId, setDoctorId] = useState('DOC-2026-101');
  const [docPassword, setDocPassword] = useState('Healthcare@123');
  const [doc2FaPin, setDoc2FaPin] = useState('246810');

  // 3. Lab Form State
  const [labId, setLabId] = useState('LAB-2026-201');
  const [labPassword, setLabPassword] = useState('Healthcare@123');

  // 4. Pharmacy Form State
  const [pharmId, setPharmId] = useState('PHM-2026-301');
  const [pharmPassword, setPharmPassword] = useState('Healthcare@123');

  // 5. Admin Form State
  const [adminId, setAdminId] = useState('ADMIN-GOV-001');
  const [adminPassword, setAdminPassword] = useState('Healthcare@123');
  const [adminMfaCode, setAdminMfaCode] = useState('999888');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRequestOtp = async () => {
    try {
      await api.post('/auth/otp/request', { mobileNumber: patientId });
      setOtpSent(true);
      alert(`OTP sent! Use demo verification code: 123456`);
    } catch {
      // Even if mock endpoint returns or fails on non-mobile syntax, prototype OTP is always 123456
      setOtpSent(true);
      alert(`Verification code generated! Use demo OTP: 123456`);
    }
  };

  const handlePatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/patient/otp-login', {
        identifier: patientId,
        mobileNumber: patientId,
        otp: patientOtp,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/patient');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Patient authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/doctor/login', {
        identifier: doctorId,
        medicalRegNo: doctorId,
        password: docPassword,
        twoFactorPin: doc2FaPin,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/doctor');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Doctor login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLabSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/lab/login', {
        identifier: labId,
        licenseNumber: labId,
        password: labPassword,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/lab');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Lab verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePharmacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/pharmacy/login', {
        identifier: pharmId,
        drugLicenseNumber: pharmId,
        password: pharmPassword,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/pharmacy');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Pharmacy authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/admin/login', {
        identifier: adminId,
        email: adminId,
        password: adminPassword,
        mfaCode: adminMfaCode,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/admin');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Admin MFA authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-950 px-4 py-8">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-400 mx-auto flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Healthcare Stakeholder Authentication</h2>
          <p className="text-xs text-slate-400 mt-1">
            Distinct identification credentials and specialized authorization workflows for each role
          </p>
        </div>

        {/* Role Tabs */}
        <div className="grid grid-cols-5 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 mb-6">
          {[
            { key: 'PATIENT', label: 'Patient', icon: Smartphone, tag: 'PAT-ID' },
            { key: 'DOCTOR', label: 'Doctor', icon: Stethoscope, tag: 'DOC-ID' },
            { key: 'LAB', label: 'Pathology', icon: FlaskConical, tag: 'LAB-ID' },
            { key: 'PHARMACY', label: 'Pharmacy', icon: Pill, tag: 'PHM-ID' },
            { key: 'ADMIN', label: 'Admin', icon: ShieldCheck, tag: 'GOV-ID' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = roleTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setRoleTab(tab.key as any);
                  setError(null);
                }}
                className={`py-2 px-1 text-center rounded-xl text-xs font-semibold flex flex-col items-center space-y-1 transition-all ${
                  isActive
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] font-medium">{tab.label}</span>
                <span className={`text-[9px] px-1 rounded font-mono ${isActive ? 'bg-sky-600 text-sky-100' : 'bg-slate-800 text-slate-400'}`}>
                  {tab.tag}
                </span>
              </button>
            );
          })}
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. PATIENT AUTHENTICATION */}
        {roleTab === 'PATIENT' && (
          <form onSubmit={handlePatientSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-sky-950/40 border border-sky-800/60 rounded-xl text-sky-300">
              <div className="font-semibold text-xs mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                Patient Login Protocol: Health ID / Mobile + OTP
              </div>
              <p className="text-[11px] text-sky-200/80 leading-relaxed">
                Log in using your unique <strong>Patient ID</strong> (PAT-2026-8941), <strong>Registered Mobile</strong> (+91-9988776655), or <strong>ABHA ID</strong> (91-4402-9812-7721).
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">Patient Identifier</label>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setPatientId('PAT-2026-8941')}
                    className="text-sky-400 bg-sky-950/80 hover:bg-sky-900 px-2 py-0.5 rounded border border-sky-800 font-mono"
                  >
                    PAT-2026-8941
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatientId('+91-9988776655')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    +91-9988776655
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatientId('91-4402-9812-7721')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    ABHA ID
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="PAT-2026-8941 or Mobile"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">6-Digit Verification OTP</label>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="text-sky-400 hover:text-sky-300 font-semibold text-[11px]"
                >
                  {otpSent ? 'Resend OTP' : 'Request OTP'}
                </button>
              </div>
              <input
                type="text"
                required
                value={patientOtp}
                onChange={(e) => setPatientOtp(e.target.value)}
                placeholder="123456"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest text-sm"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Test Verification Code: <strong>123456</strong></span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-sky-500/20"
            >
              {loading ? 'Verifying OTP...' : 'Authenticate Patient Profile (PAT-2026-8941)'}
            </button>
          </form>
        )}

        {/* 2. DOCTOR AUTHENTICATION */}
        {roleTab === 'DOCTOR' && (
          <form onSubmit={handleDoctorSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-teal-950/40 border border-teal-800/60 rounded-xl text-teal-300">
              <div className="font-semibold text-xs mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                Doctor Authentication: Doctor ID / MCI Reg No + Password + 2FA PIN
              </div>
              <p className="text-[11px] text-teal-200/80 leading-relaxed">
                Registered clinicians authenticate via their <strong>Doctor ID</strong> (DOC-2026-101) or <strong>State Medical Council Reg No</strong> (MCI-DEL-48291).
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">Doctor ID / Medical Reg No</label>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setDoctorId('DOC-2026-101')}
                    className="text-teal-400 bg-teal-950/80 hover:bg-teal-900 px-2 py-0.5 rounded border border-teal-800 font-mono"
                  >
                    DOC-2026-101
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoctorId('MCI-DEL-48291')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    MCI-DEL-48291
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                placeholder="DOC-2026-101 or MCI-DEL-48291"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Clinical Password</label>
              <input
                type="password"
                required
                value={docPassword}
                onChange={(e) => setDocPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Doctor 2FA Security PIN</label>
              <input
                type="text"
                value={doc2FaPin}
                onChange={(e) => setDoc2FaPin(e.target.value)}
                placeholder="246810"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest text-sm"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Test 2FA PIN: <strong>246810</strong></span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-teal-500/20"
            >
              {loading ? 'Authenticating Doctor...' : 'Enter Clinical Console (DOC-2026-101)'}
            </button>
          </form>
        )}

        {/* 3. LAB AUTHENTICATION */}
        {roleTab === 'LAB' && (
          <form onSubmit={handleLabSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-indigo-950/40 border border-indigo-800/60 rounded-xl text-indigo-300">
              <div className="font-semibold text-xs mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Pathology Lab Login: Lab ID / NABL Diagnostic License + Password
              </div>
              <p className="text-[11px] text-indigo-200/80 leading-relaxed">
                Accredited diagnostic facilities authenticate using their <strong>Lab ID</strong> (LAB-2026-201) or <strong>NABL License Number</strong> (NABL-DL-MED-0941).
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">Laboratory ID / Diagnostic License</label>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setLabId('LAB-2026-201')}
                    className="text-indigo-400 bg-indigo-950/80 hover:bg-indigo-900 px-2 py-0.5 rounded border border-indigo-800 font-mono"
                  >
                    LAB-2026-201
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabId('NABL-DL-MED-0941')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    NABL-DL-MED-0941
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={labId}
                onChange={(e) => setLabId(e.target.value)}
                placeholder="LAB-2026-201 or NABL-DL-MED-0941"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Laboratory Staff Password</label>
              <input
                type="password"
                required
                value={labPassword}
                onChange={(e) => setLabPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Default demo password: <strong>Healthcare@123</strong></span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-indigo-600/20"
            >
              {loading ? 'Authenticating Lab...' : 'Access Pathology Portal (LAB-2026-201)'}
            </button>
          </form>
        )}

        {/* 4. PHARMACY AUTHENTICATION */}
        {roleTab === 'PHARMACY' && (
          <form onSubmit={handlePharmacySubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-amber-300">
              <div className="font-semibold text-xs mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Pharmacy Login: Pharmacy ID / Form 20B Drug License + Password
              </div>
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                Licensed retail dispensing pharmacies authenticate via their <strong>Pharmacy ID</strong> (PHM-2026-301) or <strong>Drug License Number</strong> (DL-20B-DEL-98214).
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">Pharmacy ID / Drug License Number</label>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setPharmId('PHM-2026-301')}
                    className="text-amber-400 bg-amber-950/80 hover:bg-amber-900 px-2 py-0.5 rounded border border-amber-800 font-mono"
                  >
                    PHM-2026-301
                  </button>
                  <button
                    type="button"
                    onClick={() => setPharmId('DL-20B-DEL-98214')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    DL-20B-DEL-98214
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={pharmId}
                onChange={(e) => setPharmId(e.target.value)}
                placeholder="PHM-2026-301 or DL-20B-DEL-98214"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Dispensing Pharmacist Password</label>
              <input
                type="password"
                required
                value={pharmPassword}
                onChange={(e) => setPharmPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Default demo password: <strong>Healthcare@123</strong></span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-amber-500/20"
            >
              {loading ? 'Authenticating Pharmacy...' : 'Access Dispensing Workspace (PHM-2026-301)'}
            </button>
          </form>
        )}

        {/* 5. ADMIN AUTHENTICATION */}
        {roleTab === 'ADMIN' && (
          <form onSubmit={handleAdminSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-purple-950/40 border border-purple-800/60 rounded-xl text-purple-300">
              <div className="font-semibold text-xs mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                Super Admin Login: Admin ID / Master Email + Password + MFA Code
              </div>
              <p className="text-[11px] text-purple-200/80 leading-relaxed">
                Healthcare regulatory administrators authenticate via their <strong>Admin ID</strong> (ADMIN-GOV-001) or <strong>Master Email</strong> (admin@healthcare.gov) + 6-digit MFA.
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300 font-medium">Super Admin ID / Master Email</label>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setAdminId('ADMIN-GOV-001')}
                    className="text-purple-400 bg-purple-950/80 hover:bg-purple-900 px-2 py-0.5 rounded border border-purple-800 font-mono"
                  >
                    ADMIN-GOV-001
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminId('admin@healthcare.gov')}
                    className="text-slate-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded font-mono"
                  >
                    admin@healthcare.gov
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="ADMIN-GOV-001 or admin@healthcare.gov"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Master Password</label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Hardware MFA Security Code</label>
              <input
                type="text"
                required
                value={adminMfaCode}
                onChange={(e) => setAdminMfaCode(e.target.value)}
                placeholder="999888"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest text-sm"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Master Admin MFA Code: <strong>999888</strong></span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-purple-600/20"
            >
              {loading ? 'Verifying MFA Token...' : 'Verify MFA & Enter Governance (ADMIN-GOV-001)'}
            </button>
          </form>
        )}

        {/* Universal Credentials Cheat Sheet for Evaluators */}
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>Verified System Credentials (All 5 Stakeholder Roles)</span>
            <span className="text-[10px] font-normal text-slate-500">Click any ID to copy</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.role}
                onClick={() => copyToClipboard(acc.idCode)}
                className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition-colors group flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <span className="font-mono text-sky-400 font-bold">{acc.idCode}</span>
                    <span className="text-[10px] text-slate-400">({acc.label.split(' ')[0]})</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {acc.regNumber ? `Reg: ${acc.regNumber} • ` : ''}
                    {acc.securityAuthDesc}
                  </div>
                </div>
                <div className="shrink-0 text-slate-500 group-hover:text-slate-300">
                  {copiedId === acc.idCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
