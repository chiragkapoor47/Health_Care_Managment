import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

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

export const DEMO_ACCOUNTS = [
  { role: 'PATIENT', label: 'Rahul Sharma (Patient)', email: 'rahul.sharma@example.com', pass: 'Healthcare@123', path: '/patient' },
  { role: 'DOCTOR', label: 'Dr. Ananya Sharma (Cardiologist)', email: 'doctor.ananya@apollo.com', pass: 'Healthcare@123', path: '/doctor' },
  { role: 'LAB_STAFF', label: 'Metropolis Diagnostic (Lab)', email: 'lead.pathologist@metropolis.com', pass: 'Healthcare@123', path: '/lab' },
  { role: 'PHARMACIST', label: 'MedPlus Pharmacy (Pharmacist)', email: 'dispensing@medplus.com', pass: 'Healthcare@123', path: '/pharmacy' },
  { role: 'SUPER_ADMIN', label: 'Super Admin (Regulator)', email: 'admin@healthcare.gov', pass: 'Healthcare@123', path: '/admin' },
];
