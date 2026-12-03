import axios from 'axios';

function resolveApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  if (!raw) return 'http://localhost:4000';
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw.replace(/\/+$/, '');
  }
  if (!raw.includes('.') && !raw.includes(':')) {
    return `https://${raw}.onrender.com`;
  }
  return `https://${raw.replace(/\/+$/, '')}`;
}

const API_BASE = resolveApiBase();

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ehr_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export interface DemoAccount {
  role: 'PATIENT' | 'DOCTOR' | 'LAB_STAFF' | 'PHARMACIST' | 'SUPER_ADMIN';
  label: string;
  idCode: string;
  regNumber?: string;
  email: string;
  mobile?: string;
  abhaId?: string;
  pass: string;
  securityAuthDesc: string;
  secondaryAuthCode: string;
  path: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'PATIENT',
    label: 'Rahul Sharma (Patient)',
    idCode: 'PAT-2026-8941',
    mobile: '+91-9988776655',
    abhaId: '91-4402-9812-7721',
    email: 'rahul.sharma@example.com',
    pass: 'Healthcare@123',
    securityAuthDesc: 'Mobile / Patient ID OTP Verification',
    secondaryAuthCode: '123456',
    path: '/patient',
  },
  {
    role: 'DOCTOR',
    label: 'Dr. Ananya Sharma (Cardiologist)',
    idCode: 'DOC-2026-101',
    regNumber: 'MCI-DEL-48291',
    email: 'doctor.ananya@apollo.com',
    mobile: '+91-9811223344',
    pass: 'Healthcare@123',
    securityAuthDesc: 'Medical Council Reg No + 2FA PIN',
    secondaryAuthCode: '246810',
    path: '/doctor',
  },
  {
    role: 'LAB_STAFF',
    label: 'Metropolis Diagnostics (Lab Staff)',
    idCode: 'LAB-2026-201',
    regNumber: 'NABL-DL-MED-0941',
    email: 'lead.pathologist@metropolis.com',
    pass: 'Healthcare@123',
    securityAuthDesc: 'Diagnostic License / Facility ID + Password',
    secondaryAuthCode: 'N/A',
    path: '/lab',
  },
  {
    role: 'PHARMACIST',
    label: 'MedPlus Central (Dispensing Pharmacist)',
    idCode: 'PHM-2026-301',
    regNumber: 'DL-20B-DEL-98214',
    email: 'dispensing@medplus.com',
    pass: 'Healthcare@123',
    securityAuthDesc: 'Drug License Form 20B / Pharmacy ID + Password',
    secondaryAuthCode: 'N/A',
    path: '/pharmacy',
  },
  {
    role: 'SUPER_ADMIN',
    label: 'Healthcare Governance (Super Admin)',
    idCode: 'ADMIN-GOV-001',
    email: 'admin@healthcare.gov',
    pass: 'Healthcare@123',
    securityAuthDesc: 'Admin ID / Master Email + 6-digit MFA Code',
    secondaryAuthCode: '999888',
    path: '/admin',
  },
];
