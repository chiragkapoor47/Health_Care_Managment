import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://citszvquxyaegescgtdi.supabase.co';

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_PKQvdWEQVeUEae5O7OVnSA_9v17K8bM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type StakeholderRole = 'PATIENT' | 'DOCTOR' | 'LAB_STAFF' | 'PHARMACIST' | 'SUPER_ADMIN';

/**
 * 1. Patient: Passwordless Email OTP via Supabase Auth
 */
export async function signInWithSupabaseEmailOtp(email: string) {
  return supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      data: { role: 'PATIENT' },
    },
  });
}

export async function verifySupabaseEmailOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });
}

/**
 * 2. Patient: Phone SMS OTP via Supabase Auth (requires SMS provider configured)
 */
export async function signInPatientWithSupabaseOtp(mobileNumber: string) {
  return supabase.auth.signInWithOtp({
    phone: mobileNumber,
  });
}

export async function verifyPatientSupabaseOtp(mobileNumber: string, token: string) {
  return supabase.auth.verifyOtp({
    phone: mobileNumber,
    token,
    type: 'sms',
  });
}

/**
 * 3. Role-Based Email + Password Login via Supabase Auth
 *    Used for Doctors, Pathology Labs, Pharmacies, and Super Admins (and Patients with password)
 */
export async function signInRoleWithSupabasePassword(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email,
    password,
  });
}

/**
 * 4. Role-Specific Registration via Supabase Auth (sets user_metadata.role for triggers & RLS)
 */
export async function signUpRoleWithSupabase(params: {
  email: string;
  password: string;
  role: Exclude<StakeholderRole, 'SUPER_ADMIN'>;
  metadata: Record<string, any>;
}) {
  return supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: {
        role: params.role,
        ...params.metadata,
      },
    },
  });
}

/**
 * 5. Sign Out from Supabase Auth
 */
export async function signOutSupabase() {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore if no active Supabase session
  }
}

export const signInDoctorWithSupabase = signInRoleWithSupabasePassword;
export const signInLabWithSupabase = signInRoleWithSupabasePassword;
export const signInPharmacyWithSupabase = signInRoleWithSupabasePassword;
export const signInAdminWithSupabase = signInRoleWithSupabasePassword;
