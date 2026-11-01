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

/**
 * Supabase Differentiated Stakeholder Authentication Helpers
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

export async function signInDoctorWithSupabase(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email,
    password,
  });
}

export async function signInLabWithSupabase(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email,
    password,
  });
}

export async function signInPharmacyWithSupabase(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email,
    password,
  });
}

export async function signInAdminWithSupabase(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email,
    password,
  });
}
