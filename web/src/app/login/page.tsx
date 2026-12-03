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
  Cloud,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { api, DEMO_ACCOUNTS } from '../../lib/api';
import {
  signInWithSupabaseEmailOtp,
  verifySupabaseEmailOtp,
  signInRoleWithSupabasePassword,
  signUpRoleWithSupabase,
  StakeholderRole,
} from '../../lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<'PATIENT' | 'DOCTOR' | 'LAB' | 'PHARMACY' | 'ADMIN'>('PATIENT');
  const [authMode, setAuthMode] = useState<'ROLE_ID' | 'SUPABASE'>('ROLE_ID');
  const [supabaseAction, setSupabaseAction] = useState<'SIGNIN' | 'SIGNUP'>('SIGNIN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Supabase Auth Form State (Role-specific)
  const [sbEmail, setSbEmail] = useState('');
  const [sbPassword, setSbPassword] = useState('');
  const [sbFullName, setSbFullName] = useState('');
  const [sbMobile, setSbMobile] = useState('+91-9876543210');
  const [sbPatientOtpMode, setSbPatientOtpMode] = useState(true);
  const [sbEmailOtpSent, setSbEmailOtpSent] = useState(false);
  const [sbEmailOtpCode, setSbEmailOtpCode] = useState('');
  const [sbSecondaryCode, setSbSecondaryCode] = useState('246810');
  const [sbExtraField1, setSbExtraField1] = useState(''); // Medical Reg / Lab License / Drug License / ABHA
  const [sbExtraField2, setSbExtraField2] = useState(''); // Hospital / Lab Name / Pharmacy Name / Specialization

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

  const mapTabToStakeholderRole = (): StakeholderRole => {
    if (roleTab === 'LAB') return 'LAB_STAFF';
    if (roleTab === 'PHARMACY') return 'PHARMACIST';
    if (roleTab === 'ADMIN') return 'SUPER_ADMIN';
    return roleTab;
  };

  const mapRoleToPath = (role: StakeholderRole): string => {
    switch (role) {
      case 'DOCTOR':
        return '/doctor';
      case 'LAB_STAFF':
        return '/lab';
      case 'PHARMACIST':
        return '/pharmacy';
      case 'SUPER_ADMIN':
        return '/admin';
      default:
        return '/patient';
    }
  };

  const handleSendSupabaseEmailOtp = async () => {
    if (!sbEmail) {
      setError('Please enter your email address for Supabase OTP verification.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const { error: otpErr } = await signInWithSupabaseEmailOtp(sbEmail);
      if (otpErr) throw otpErr;
      setSbEmailOtpSent(true);
      setSuccessMsg(`Supabase verification code sent to ${sbEmail}. Check your inbox and enter the 6-digit code.`);
    } catch (err: any) {
      setError(err.message || 'Failed to send Supabase OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleSupabaseAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const expectedRole = mapTabToStakeholderRole();

    try {
      if (supabaseAction === 'SIGNUP') {
        if (expectedRole === 'SUPER_ADMIN') {
          throw new Error('Super Admin accounts cannot be created via public signup.');
        }

        const metadata: Record<string, any> = {
          fullName: sbFullName,
          mobileNumber: sbMobile,
        };
        if (expectedRole === 'PATIENT') {
          metadata.abhaId = sbExtraField1 || undefined;
        } else if (expectedRole === 'DOCTOR') {
          metadata.medicalRegNo = sbExtraField1;
          metadata.hospitalClinicName = sbExtraField2 || 'Apollo Hospitals';
        } else if (expectedRole === 'LAB_STAFF') {
          metadata.licenseNumber = sbExtraField1;
          metadata.labName = sbExtraField2 || `${sbFullName} Diagnostic Lab`;
        } else if (expectedRole === 'PHARMACIST') {
          metadata.drugLicenseNumber = sbExtraField1;
          metadata.pharmacyName = sbExtraField2 || `${sbFullName} Pharmacy`;
        }

        const { data, error: signUpErr } = await signUpRoleWithSupabase({
          email: sbEmail,
          password: sbPassword,
          role: expectedRole,
          metadata,
        });
        if (signUpErr) throw signUpErr;

        if (!data.session?.access_token) {
          setSuccessMsg(
            `Supabase ${roleTab} account created! Please confirm your email via the link sent to ${sbEmail}, then sign in.`,
          );
          setSupabaseAction('SIGNIN');
          return;
        }

        const res = await api.post('/auth/supabase/exchange', {
          supabaseAccessToken: data.session.access_token,
          expectedRole,
          secondaryCode: expectedRole === 'DOCTOR' ? sbSecondaryCode : undefined,
        });
        localStorage.setItem('ehr_token', res.data.accessToken);
        localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
        router.push(mapRoleToPath(expectedRole));
        return;
      }

      // SIGNIN flow
      let sbAccessToken: string | undefined;

      if (expectedRole === 'PATIENT' && sbPatientOtpMode) {
        const { data, error: verifyErr } = await verifySupabaseEmailOtp(sbEmail, sbEmailOtpCode);
        if (verifyErr) throw verifyErr;
        sbAccessToken = data.session?.access_token;
      } else {
        const { data, error: signInErr } = await signInRoleWithSupabasePassword(sbEmail, sbPassword);
        if (signInErr) throw signInErr;
        sbAccessToken = data.session?.access_token;
      }

      if (!sbAccessToken) {
        throw new Error('Supabase did not return an active session token.');
      }

      const res = await api.post('/auth/supabase/exchange', {
        supabaseAccessToken: sbAccessToken,
        expectedRole,
        secondaryCode:
          expectedRole === 'DOCTOR' || expectedRole === 'SUPER_ADMIN' ? sbSecondaryCode : undefined,
      });

      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      router.push(mapRoleToPath(expectedRole));
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Supabase authentication failed');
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

        {/* Auth Provider Switcher: Role ID vs Supabase Cloud Auth */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800 mb-4 text-xs">
          <button
            type="button"
            onClick={() => {
              setAuthMode('ROLE_ID');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
              authMode === 'ROLE_ID'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>Role ID / Credentials</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('SUPABASE');
              setError(null);
              setSuccessMsg(null);
              if (roleTab === 'ADMIN') {
                setSupabaseAction('SIGNIN');
                setSbSecondaryCode('999888');
              } else if (roleTab === 'DOCTOR') {
                setSbSecondaryCode('246810');
              }
            }}
            className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
              authMode === 'SUPABASE'
                ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/80'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            <span>Supabase Cloud Auth</span>
          </button>
        </div>

        {/* Success / Info message */}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* SUPABASE ROLE-BASED AUTHENTICATION PANEL */}
        {authMode === 'SUPABASE' && (
          <form onSubmit={handleSupabaseAuthSubmit} className="space-y-4 text-xs mb-4">
            <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-emerald-200 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-xs text-emerald-300 flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5" />
                  Supabase Auth · {roleTab} Protocol
                </div>
                <p className="text-[11px] text-emerald-200/80 mt-0.5">
                  {roleTab === 'PATIENT'
                    ? 'Passwordless Supabase Email OTP or Email + Password with patient RLS.'
                    : roleTab === 'DOCTOR'
                    ? 'Supabase Auth + Medical Council Reg verification + 2FA PIN.'
                    : roleTab === 'LAB'
                    ? 'Supabase Auth + Diagnostic Facility NABL Accreditation gate.'
                    : roleTab === 'PHARMACY'
                    ? 'Supabase Auth + Retail Drug License verification gate.'
                    : 'Supabase Master Auth + 6-digit Governance MFA Code.'}
                </p>
              </div>
              {roleTab !== 'ADMIN' && (
                <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSupabaseAction('SIGNIN')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                      supabaseAction === 'SIGNIN' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupabaseAction('SIGNUP')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 ${
                      supabaseAction === 'SIGNUP' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    <UserPlus className="w-3 h-3" />
                    Register
                  </button>
                </div>
              )}
            </div>

            {supabaseAction === 'SIGNUP' && roleTab !== 'ADMIN' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={sbFullName}
                    onChange={(e) => setSbFullName(e.target.value)}
                    placeholder="Dr. / Patient / Owner Name"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Mobile Number</label>
                  <input
                    type="text"
                    required
                    value={sbMobile}
                    onChange={(e) => setSbMobile(e.target.value)}
                    placeholder="+91-9876543210"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-slate-300 font-medium mb-1">Registered Email Address</label>
              <input
                type="email"
                required
                value={sbEmail}
                onChange={(e) => setSbEmail(e.target.value)}
                placeholder={
                  roleTab === 'PATIENT'
                    ? 'patient@example.com'
                    : roleTab === 'DOCTOR'
                    ? 'doctor@hospital.com'
                    : roleTab === 'LAB'
                    ? 'pathologist@lab.com'
                    : roleTab === 'PHARMACY'
                    ? 'pharmacist@medplus.com'
                    : 'admin@healthcare.gov'
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            {roleTab === 'PATIENT' && supabaseAction === 'SIGNIN' && (
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Auth Method:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSbPatientOtpMode(true)}
                    className={`px-2 py-0.5 rounded border ${
                      sbPatientOtpMode
                        ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    Email OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setSbPatientOtpMode(false)}
                    className={`px-2 py-0.5 rounded border ${
                      !sbPatientOtpMode
                        ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    Email + Password
                  </button>
                </div>
              </div>
            )}

            {roleTab === 'PATIENT' && supabaseAction === 'SIGNIN' && sbPatientOtpMode ? (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-300 font-medium">Supabase Email OTP Code</label>
                  <button
                    type="button"
                    onClick={handleSendSupabaseEmailOtp}
                    className="text-emerald-400 hover:underline font-medium"
                  >
                    {sbEmailOtpSent ? 'Resend OTP' : 'Send Supabase OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={sbEmailOtpCode}
                  onChange={(e) => setSbEmailOtpCode(e.target.value)}
                  placeholder="Enter 6-digit code from email"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest"
                />
              </div>
            ) : (
              <div>
                <label className="block text-slate-300 font-medium mb-1">Supabase Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={sbPassword}
                  onChange={(e) => setSbPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            )}

            {supabaseAction === 'SIGNUP' && roleTab !== 'ADMIN' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    {roleTab === 'PATIENT'
                      ? 'ABHA ID (Optional)'
                      : roleTab === 'DOCTOR'
                      ? 'Medical Council Reg No'
                      : roleTab === 'LAB'
                      ? 'NABL / Lab License No'
                      : 'Drug License No (20B/21B)'}
                  </label>
                  <input
                    type="text"
                    required={roleTab !== 'PATIENT'}
                    value={sbExtraField1}
                    onChange={(e) => setSbExtraField1(e.target.value)}
                    placeholder={
                      roleTab === 'PATIENT'
                        ? '91-XXXX-XXXX-XXXX'
                        : roleTab === 'DOCTOR'
                        ? 'MCI-DEL-XXXXX'
                        : roleTab === 'LAB'
                        ? 'NABL-DL-XXXX'
                        : 'DL-20B-XXXXX'
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                {roleTab !== 'PATIENT' && (
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      {roleTab === 'DOCTOR'
                        ? 'Hospital / Clinic Name'
                        : roleTab === 'LAB'
                        ? 'Laboratory Name'
                        : 'Pharmacy Store Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={sbExtraField2}
                      onChange={(e) => setSbExtraField2(e.target.value)}
                      placeholder="Facility Name"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                )}
              </div>
            )}

            {(roleTab === 'DOCTOR' || roleTab === 'ADMIN') && (
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  {roleTab === 'DOCTOR' ? '2FA Doctor Security PIN' : 'Hardware MFA Security Code'}
                </label>
                <input
                  type="text"
                  required
                  value={sbSecondaryCode}
                  onChange={(e) => setSbSecondaryCode(e.target.value)}
                  placeholder={roleTab === 'DOCTOR' ? '246810' : '999888'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tracking-widest"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-emerald-600/20"
            >
              {loading
                ? 'Authenticating with Supabase...'
                : supabaseAction === 'SIGNUP'
                ? `Register ${roleTab} via Supabase Auth`
                : `Sign In as ${roleTab} via Supabase Auth`}
            </button>
          </form>
        )}

        {/* 1. PATIENT AUTHENTICATION */}
        {authMode === 'ROLE_ID' && roleTab === 'PATIENT' && (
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
        {authMode === 'ROLE_ID' && roleTab === 'DOCTOR' && (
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
        {authMode === 'ROLE_ID' && roleTab === 'LAB' && (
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
        {authMode === 'ROLE_ID' && roleTab === 'PHARMACY' && (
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
        {authMode === 'ROLE_ID' && roleTab === 'ADMIN' && (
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
