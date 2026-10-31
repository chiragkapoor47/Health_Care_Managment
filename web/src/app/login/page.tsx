'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  Pill,
  Smartphone,
  Lock,
  KeyRound,
  FileBadge,
  CheckCircle2,
  AlertCircle,
  Mail,
  Building,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<'PATIENT' | 'DOCTOR' | 'LAB' | 'PHARMACY' | 'ADMIN'>('PATIENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Patient Form State (Mobile OTP)
  const [patientMobile, setPatientMobile] = useState('+91-9988776655');
  const [patientOtp, setPatientOtp] = useState('123456');
  const [otpSent, setOtpSent] = useState(false);
  const [patientAbha, setPatientAbha] = useState('91-4402-9812-7721');

  // 2. Doctor Form State (MCI Reg No + 2FA)
  const [docRegNo, setDocRegNo] = useState('MCI-DEL-48291');
  const [docPassword, setDocPassword] = useState('Healthcare@123');
  const [doc2FaPin, setDoc2FaPin] = useState('246810');

  // 3. Lab Form State (License No)
  const [labLicense, setLabLicense] = useState('NABL-DL-MED-0941');
  const [labEmail, setLabEmail] = useState('lead.pathologist@metropolis.com');
  const [labPassword, setLabPassword] = useState('Healthcare@123');

  // 4. Pharmacy Form State (Drug License)
  const [pharmLicense, setPharmLicense] = useState('DL-20B-DEL-98214');
  const [pharmEmail, setPharmEmail] = useState('dispensing@medplus.com');
  const [pharmPassword, setPharmPassword] = useState('Healthcare@123');

  // 5. Admin Form State (MFA Code)
  const [adminEmail, setAdminEmail] = useState('admin@healthcare.gov');
  const [adminPassword, setAdminPassword] = useState('Healthcare@123');
  const [adminMfaCode, setAdminMfaCode] = useState('999888');

  const handleRequestOtp = async () => {
    try {
      const res = await api.post('/auth/otp/request', { mobileNumber: patientMobile });
      setOtpSent(true);
      alert(`OTP sent to ${patientMobile}! Use test OTP: 123456`);
    } catch (e: any) {
      alert('Error sending OTP');
    }
  };

  const handlePatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/patient/otp-login', {
        mobileNumber: patientMobile,
        otp: patientOtp,
        abhaId: patientAbha,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push('/patient');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Patient OTP verification failed');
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
        medicalRegNo: docRegNo,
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
        licenseNumber: labLicense,
        email: labEmail,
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
        drugLicenseNumber: pharmLicense,
        email: pharmEmail,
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
        email: adminEmail,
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
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-400 mx-auto flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-white">Role-Specific Authentication Portal</h2>
          <p className="text-xs text-slate-400 mt-1">
            Different authentication flows tailored for Patients, Doctors, Labs, Pharmacies & Admins
          </p>
        </div>

        {/* 5 Distinct Authentication Role Tabs */}
        <div className="grid grid-cols-5 gap-1 p-1 bg-slate-950 rounded-2xl border border-slate-800 mb-6">
          {[
            { key: 'PATIENT', label: 'Patient', icon: Smartphone },
            { key: 'DOCTOR', label: 'Doctor', icon: Stethoscope },
            { key: 'LAB', label: 'Lab', icon: FlaskConical },
            { key: 'PHARMACY', label: 'Pharmacy', icon: Pill },
            { key: 'ADMIN', label: 'Admin', icon: ShieldCheck },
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
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. PATIENT AUTHENTICATION (Mobile + OTP) */}
        {roleTab === 'PATIENT' && (
          <form onSubmit={handlePatientSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-sky-950/40 border border-sky-800/60 rounded-xl text-sky-300 text-[11px]">
              <strong>Patient Login Method:</strong> Mobile Number + One-Time Password (OTP) verification with optional ABHA health ID matching.
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Registered Mobile Number</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={patientMobile}
                  onChange={(e) => setPatientMobile(e.target.value)}
                  placeholder="+91-9988776655"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-xl font-semibold text-[11px]"
                >
                  Send OTP
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">6-Digit Verification OTP</label>
              <input
                type="text"
                required
                value={patientOtp}
                onChange={(e) => setPatientOtp(e.target.value)}
                placeholder="123456"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest text-sm"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Pre-filled with testing mock OTP (123456)</span>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">ABHA ID (Optional)</label>
              <input
                type="text"
                value={patientAbha}
                onChange={(e) => setPatientAbha(e.target.value)}
                placeholder="91-4402-9812-7721"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-sky-500/20"
            >
              {loading ? 'Verifying OTP...' : 'Verify OTP & Access Patient Portal'}
            </button>
          </form>
        )}

        {/* 2. DOCTOR AUTHENTICATION (Medical Council Reg No + 2FA) */}
        {roleTab === 'DOCTOR' && (
          <form onSubmit={handleDoctorSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-teal-950/40 border border-teal-800/60 rounded-xl text-teal-300 text-[11px]">
              <strong>Doctor Login Method:</strong> Medical Council Registration Number (MCI/NMC) + Password + 2FA Security PIN.
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Medical Registration Number</label>
              <input
                type="text"
                required
                value={docRegNo}
                onChange={(e) => setDocRegNo(e.target.value)}
                placeholder="e.g. MCI-DEL-48291"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Account Password</label>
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
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Demo 2FA Security PIN: 246810</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-teal-500/20"
            >
              {loading ? 'Authenticating Doctor...' : 'Authenticate Clinical Workspace'}
            </button>
          </form>
        )}

        {/* 3. LAB AUTHENTICATION (License No + Email) */}
        {roleTab === 'LAB' && (
          <form onSubmit={handleLabSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-indigo-950/40 border border-indigo-800/60 rounded-xl text-indigo-300 text-[11px]">
              <strong>Pathology Lab Login Method:</strong> Diagnostic Facility License Number (NABL/State Board) + Staff Credentials.
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Diagnostic License Number</label>
              <input
                type="text"
                required
                value={labLicense}
                onChange={(e) => setLabLicense(e.target.value)}
                placeholder="e.g. NABL-DL-MED-0941"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Pathologist / Staff Email</label>
              <input
                type="email"
                required
                value={labEmail}
                onChange={(e) => setLabEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Password</label>
              <input
                type="password"
                required
                value={labPassword}
                onChange={(e) => setLabPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-all"
            >
              {loading ? 'Authenticating Lab...' : 'Access Pathology Console'}
            </button>
          </form>
        )}

        {/* 4. PHARMACY AUTHENTICATION (Drug License No) */}
        {roleTab === 'PHARMACY' && (
          <form onSubmit={handlePharmacySubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-amber-300 text-[11px]">
              <strong>Pharmacy Login Method:</strong> Drug License Number (Form 20B/21B) + Registered Dispensing Pharmacist Email.
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Drug License Number (Form 20B/21B)</label>
              <input
                type="text"
                required
                value={pharmLicense}
                onChange={(e) => setPharmLicense(e.target.value)}
                placeholder="e.g. DL-20B-DEL-98214"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Pharmacist Email</label>
              <input
                type="email"
                required
                value={pharmEmail}
                onChange={(e) => setPharmEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Password</label>
              <input
                type="password"
                required
                value={pharmPassword}
                onChange={(e) => setPharmPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all"
            >
              {loading ? 'Authenticating Pharmacy...' : 'Access Dispensing Workspace'}
            </button>
          </form>
        )}

        {/* 5. ADMIN AUTHENTICATION (MFA Key) */}
        {roleTab === 'ADMIN' && (
          <form onSubmit={handleAdminSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-purple-950/40 border border-purple-800/60 rounded-xl text-purple-300 text-[11px]">
              <strong>Regulator Admin Login:</strong> Master Credentials + Hardware / TOTP Multi-Factor Authentication Code.
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Password</label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">6-Digit MFA Security Code</label>
              <input
                type="text"
                required
                value={adminMfaCode}
                onChange={(e) => setAdminMfaCode(e.target.value)}
                placeholder="999888"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Master Admin Demo MFA Code: 999888</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs transition-all"
            >
              {loading ? 'Verifying MFA Token...' : 'Verify MFA & Enter Governance Console'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
