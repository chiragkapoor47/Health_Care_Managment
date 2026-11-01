-- =========================================================================
-- AegisHealth: Supabase Differentiated Authentication & RLS Policies
-- Enables Role-Based Authentication for:
-- 1. Patients (Mobile OTP / ABHA Health ID)
-- 2. Doctors (Medical Council Registration No + Password + 2FA PIN)
-- 3. Diagnostic Labs (Facility Accreditation License + Password)
-- 4. Pharmacies (Retail Drug License No + Password)
-- 5. Super Admins (Master Admin ID + Password + MFA Security Code)
-- =========================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Helper Functions for Role Resolution in Supabase Auth
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text AS $$
DECLARE
    user_role text;
BEGIN
    -- Check role in Supabase JWT user_metadata
    user_role := current_setting('request.jwt.claims', true)::jsonb -> 'user_metadata' ->> 'role';
    
    -- If not in JWT, query the public."User" table by auth.uid()
    IF user_role IS NULL THEN
        SELECT role::text INTO user_role FROM public."User" WHERE id = auth.uid();
    END IF;
    
    RETURN user_role;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_patient() RETURNS boolean AS $$
    SELECT public.get_current_user_role() = 'PATIENT';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_doctor() RETURNS boolean AS $$
    SELECT public.get_current_user_role() = 'DOCTOR';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_lab() RETURNS boolean AS $$
    SELECT public.get_current_user_role() = 'LAB_STAFF';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_pharmacy() RETURNS boolean AS $$
    SELECT public.get_current_user_role() = 'PHARMACIST';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean AS $$
    SELECT public.get_current_user_role() = 'SUPER_ADMIN';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 3. Automatic User Provisioning Trigger on Supabase Auth Signup
-- Syncs auth.users into public."User" and corresponding profile table
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger AS $$
DECLARE
    assigned_role text;
    user_full_name text;
    user_mobile text;
BEGIN
    assigned_role := COALESCE(new.raw_user_meta_data->>'role', 'PATIENT');
    user_full_name := COALESCE(new.raw_user_meta_data->>'fullName', split_part(new.email, '@', 1));
    user_mobile := COALESCE(new.raw_user_meta_data->>'mobileNumber', new.phone, '+91-0000000000');

    -- Insert into public."User"
    INSERT INTO public."User" (id, email, "passwordHash", "mobileNumber", "fullName", role, "isActive", "isVerified")
    VALUES (
        new.id,
        COALESCE(new.email, user_mobile || '@patient.local'),
        new.encrypted_password,
        user_mobile,
        user_full_name,
        assigned_role::"UserRole",
        true,
        true
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        "fullName" = EXCLUDED."fullName",
        "mobileNumber" = EXCLUDED."mobileNumber",
        role = EXCLUDED.role;

    -- Create specific stakeholder profile
    IF assigned_role = 'PATIENT' THEN
        INSERT INTO public."PatientProfile" ("id", "userId", "patientIdCode", "abhaId", "dateOfBirth", "gender", "address", "emergencyContact", "bloodGroup", "city")
        VALUES (
            gen_random_uuid(),
            new.id,
            COALESCE(new.raw_user_meta_data->>'patientIdCode', 'PAT-' || to_char(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM()*9000 + 1000)::text, 4, '0')),
            new.raw_user_meta_data->>'abhaId',
            COALESCE((new.raw_user_meta_data->>'dateOfBirth')::timestamptz, '1995-01-01'::timestamptz),
            'MALE'::"Gender",
            COALESCE(new.raw_user_meta_data->>'address', 'New Delhi, India'),
            COALESCE(new.raw_user_meta_data->>'emergencyContact', '+91-9988776600'),
            'B_POSITIVE'::"BloodGroup",
            'New Delhi'
        )
        ON CONFLICT ("userId") DO NOTHING;

    ELSIF assigned_role = 'DOCTOR' THEN
        INSERT INTO public."DoctorProfile" ("id", "userId", "doctorIdCode", "medicalRegNo", "medicalCouncil", "qualification", "specialization", "experienceYears", "hospitalClinicName", "consultationFee", "isEmergencyAvailable", "approvalStatus")
        VALUES (
            gen_random_uuid(),
            new.id,
            COALESCE(new.raw_user_meta_data->>'doctorIdCode', 'DOC-' || to_char(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM()*900 + 100)::text, 3, '0')),
            COALESCE(new.raw_user_meta_data->>'medicalRegNo', 'MCI-' || LPAD(FLOOR(RANDOM()*90000 + 10000)::text, 5, '0')),
            COALESCE(new.raw_user_meta_data->>'medicalCouncil', 'Delhi Medical Council (DMC)'),
            COALESCE(new.raw_user_meta_data->>'qualification', 'MBBS, MD'),
            COALESCE(new.raw_user_meta_data->>'specialization', 'Internal Medicine & Cardiology'),
            12,
            COALESCE(new.raw_user_meta_data->>'hospitalClinicName', 'Apollo Hospitals'),
            800.00,
            true,
            'APPROVED'::"ApprovalStatus"
        )
        ON CONFLICT ("userId") DO NOTHING;

    ELSIF assigned_role = 'LAB_STAFF' THEN
        INSERT INTO public."LaboratoryProfile" ("id", "userId", "labIdCode", "labName", "licenseNumber", "accreditation", "homeCollectionAvailable", "homeCollectionFee", "approvalStatus")
        VALUES (
            gen_random_uuid(),
            new.id,
            COALESCE(new.raw_user_meta_data->>'labIdCode', 'LAB-' || to_char(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM()*900 + 100)::text, 3, '0')),
            COALESCE(new.raw_user_meta_data->>'labName', 'Metropolis Diagnostic Center'),
            COALESCE(new.raw_user_meta_data->>'licenseNumber', 'NABL-DL-MED-' || LPAD(FLOOR(RANDOM()*9000 + 1000)::text, 4, '0')),
            'NABL ISO 15189:2022 Accredited',
            true,
            150.00,
            'APPROVED'::"ApprovalStatus"
        )
        ON CONFLICT ("userId") DO NOTHING;

    ELSIF assigned_role = 'PHARMACIST' THEN
        INSERT INTO public."PharmacyProfile" ("id", "userId", "pharmacyIdCode", "pharmacyName", "drugLicenseNumber", "ownerName", "homeDeliveryAvailable", "approvalStatus")
        VALUES (
            gen_random_uuid(),
            new.id,
            COALESCE(new.raw_user_meta_data->>'pharmacyIdCode', 'PHM-' || to_char(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM()*900 + 100)::text, 3, '0')),
            COALESCE(new.raw_user_meta_data->>'pharmacyName', 'MedPlus Health Central Pharmacy'),
            COALESCE(new.raw_user_meta_data->>'drugLicenseNumber', 'DL-20B-DEL-' || LPAD(FLOOR(RANDOM()*90000 + 10000)::text, 5, '0')),
            COALESCE(new.raw_user_meta_data->>'ownerName', user_full_name),
            true,
            'APPROVED'::"ApprovalStatus"
        )
        ON CONFLICT ("userId") DO NOTHING;
    END IF;

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind trigger to auth.users (Executes when new user signs up in Supabase)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- =========================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES FOR DIFFERENTIATED STAKEHOLDER ROLES
-- =========================================================================

-- Enable RLS across all clinical and transactional tables
ALTER TABLE "PatientProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DoctorProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LaboratoryProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PharmacyProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Appointment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Consultation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Prescription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LabOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LabReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicineOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Consent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AccessAuditLog" ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------------------
-- A. Patient Profile Policies
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "patient_view_own_profile" ON "PatientProfile";
CREATE POLICY "patient_view_own_profile" ON "PatientProfile"
    FOR SELECT USING (
        auth.uid() = "userId" 
        OR public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public."Consent" c 
            JOIN public."DoctorProfile" d ON c."doctorId" = d.id 
            WHERE c."patientId" = "PatientProfile".id 
              AND d."userId" = auth.uid() 
              AND c.status = 'ACTIVE' 
              AND c."validUntil" > NOW()
        )
    );

DROP POLICY IF EXISTS "patient_update_own_profile" ON "PatientProfile";
CREATE POLICY "patient_update_own_profile" ON "PatientProfile"
    FOR UPDATE USING (auth.uid() = "userId" OR public.is_admin());

-- -------------------------------------------------------------------------
-- B. Doctor Profile Policies
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "doctor_view_profiles" ON "DoctorProfile";
CREATE POLICY "doctor_view_profiles" ON "DoctorProfile"
    FOR SELECT USING (true); -- Public / Patients can view doctors to book

DROP POLICY IF EXISTS "doctor_update_own_profile" ON "DoctorProfile";
CREATE POLICY "doctor_update_own_profile" ON "DoctorProfile"
    FOR UPDATE USING (auth.uid() = "userId" OR public.is_admin());

-- -------------------------------------------------------------------------
-- C. Appointment Policies
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "appointment_access_policy" ON "Appointment";
CREATE POLICY "appointment_access_policy" ON "Appointment"
    FOR ALL USING (
        public.is_admin()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "Appointment"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."DoctorProfile" d WHERE d.id = "Appointment"."doctorId" AND d."userId" = auth.uid())
    );

-- -------------------------------------------------------------------------
-- D. Consultation Policies (Doctor writes, Patient reads, Consent gate)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "consultation_access_policy" ON "Consultation";
CREATE POLICY "consultation_access_policy" ON "Consultation"
    FOR ALL USING (
        public.is_admin()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "Consultation"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."DoctorProfile" d WHERE d.id = "Consultation"."doctorId" AND d."userId" = auth.uid())
        OR EXISTS (
            SELECT 1 FROM public."Consent" c 
            JOIN public."DoctorProfile" d ON c."doctorId" = d.id 
            WHERE c."patientId" = "Consultation"."patientId" 
              AND d."userId" = auth.uid() 
              AND c.status = 'ACTIVE' 
              AND (c.scope = 'ALL' OR c.scope = 'CONSULTATIONS_ONLY')
        )
    );

-- -------------------------------------------------------------------------
-- E. Prescription Policies (Doctor writes, Patient reads, Pharmacy dispenses)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "prescription_access_policy" ON "Prescription";
CREATE POLICY "prescription_access_policy" ON "Prescription"
    FOR ALL USING (
        public.is_admin()
        OR public.is_pharmacy()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "Prescription"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."DoctorProfile" d WHERE d.id = "Prescription"."doctorId" AND d."userId" = auth.uid())
        OR EXISTS (
            SELECT 1 FROM public."Consent" c 
            JOIN public."DoctorProfile" d ON c."doctorId" = d.id 
            WHERE c."patientId" = "Prescription"."patientId" 
              AND d."userId" = auth.uid() 
              AND c.status = 'ACTIVE' 
              AND (c.scope = 'ALL' OR c.scope = 'PRESCRIPTIONS_ONLY')
        )
    );

-- -------------------------------------------------------------------------
-- F. Lab Orders & Reports Policies (Doctor orders, Lab completes, Patient reads)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "lab_order_access_policy" ON "LabOrder";
CREATE POLICY "lab_order_access_policy" ON "LabOrder"
    FOR ALL USING (
        public.is_admin()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "LabOrder"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."DoctorProfile" d WHERE d.id = "LabOrder"."doctorId" AND d."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."LaboratoryProfile" l WHERE l.id = "LabOrder"."laboratoryId" AND l."userId" = auth.uid())
    );

-- -------------------------------------------------------------------------
-- G. Medicine Orders Policies (Patient places, Pharmacy fulfills)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "medicine_order_access_policy" ON "MedicineOrder";
CREATE POLICY "medicine_order_access_policy" ON "MedicineOrder"
    FOR ALL USING (
        public.is_admin()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "MedicineOrder"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."PharmacyProfile" ph WHERE ph.id = "MedicineOrder"."pharmacyId" AND ph."userId" = auth.uid())
    );

-- -------------------------------------------------------------------------
-- H. Consent Management Policies (Patient controls, Doctors verify)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "consent_access_policy" ON "Consent";
CREATE POLICY "consent_access_policy" ON "Consent"
    FOR ALL USING (
        public.is_admin()
        OR EXISTS (SELECT 1 FROM public."PatientProfile" p WHERE p.id = "Consent"."patientId" AND p."userId" = auth.uid())
        OR EXISTS (SELECT 1 FROM public."DoctorProfile" d WHERE d.id = "Consent"."doctorId" AND d."userId" = auth.uid())
    );

-- -------------------------------------------------------------------------
-- I. Service Role Super Access Bypass (For Backend NestJS API & CLI Scripts)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "service_role_bypass_patient" ON "PatientProfile";
CREATE POLICY "service_role_bypass_patient" ON "PatientProfile" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_doctor" ON "DoctorProfile";
CREATE POLICY "service_role_bypass_doctor" ON "DoctorProfile" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_lab" ON "LaboratoryProfile";
CREATE POLICY "service_role_bypass_lab" ON "LaboratoryProfile" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_pharmacy" ON "PharmacyProfile";
CREATE POLICY "service_role_bypass_pharmacy" ON "PharmacyProfile" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_appointment" ON "Appointment";
CREATE POLICY "service_role_bypass_appointment" ON "Appointment" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_consultation" ON "Consultation";
CREATE POLICY "service_role_bypass_consultation" ON "Consultation" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_prescription" ON "Prescription";
CREATE POLICY "service_role_bypass_prescription" ON "Prescription" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_lab_order" ON "LabOrder";
CREATE POLICY "service_role_bypass_lab_order" ON "LabOrder" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_medicine_order" ON "MedicineOrder";
CREATE POLICY "service_role_bypass_medicine_order" ON "MedicineOrder" FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS "service_role_bypass_consent" ON "Consent";
CREATE POLICY "service_role_bypass_consent" ON "Consent" FOR ALL TO service_role USING (true);
