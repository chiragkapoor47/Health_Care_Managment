-- =========================================================================
-- AegisHealth: Supabase Production Database Schema & RLS Policies
-- Compatible with Supabase PostgreSQL (Postgres 15 / 16)
-- =========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ENUMS
DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'DOCTOR', 'PATIENT', 'LAB_STAFF', 'PHARMACIST');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "OrgType" AS ENUM ('HOSPITAL', 'CLINIC', 'DIAGNOSTIC_LAB', 'PHARMACY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "BloodGroup" AS ENUM ('A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE', 'UNKNOWN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "ConsentScopeType" AS ENUM ('ALL', 'PRESCRIPTIONS_ONLY', 'LABS_ONLY', 'CONSULTATIONS_ONLY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "ConsentStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "PrescriptionStatus" AS ENUM ('ACTIVE', 'PARTIALLY_DISPENSED', 'DISPENSED', 'CANCELLED', 'SUPERSEDED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "LabOrderStatus" AS ENUM ('PENDING', 'ACCEPTED', 'SAMPLE_COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "BlockchainTxStatus" AS ENUM ('SUBMITTED', 'COMMITTED', 'FAILED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. TABLES

-- Users
CREATE TABLE IF NOT EXISTS "User" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" TEXT UNIQUE NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "mobileNumber" TEXT UNIQUE NOT NULL,
    "fullName" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "isActive" BOOLEAN DEFAULT true,
    "isVerified" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Organizations
CREATE TABLE IF NOT EXISTS "Organization" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "orgType" "OrgType" NOT NULL,
    "registrationNo" TEXT UNIQUE NOT NULL,
    "address" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "approvalStatus" "ApprovalStatus" DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Patient Profiles
CREATE TABLE IF NOT EXISTS "PatientProfile" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID UNIQUE NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "patientIdCode" TEXT UNIQUE NOT NULL,
    "abhaId" TEXT UNIQUE,
    "dateOfBirth" TIMESTAMPTZ NOT NULL,
    "gender" "Gender" NOT NULL,
    "address" TEXT NOT NULL,
    "emergencyContact" TEXT NOT NULL,
    "bloodGroup" "BloodGroup" DEFAULT 'UNKNOWN',
    "profilePhotoUrl" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Doctor Profiles
CREATE TABLE IF NOT EXISTS "DoctorProfile" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID UNIQUE NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "doctorIdCode" TEXT UNIQUE NOT NULL,
    "medicalRegNo" TEXT UNIQUE NOT NULL,
    "medicalCouncil" TEXT NOT NULL,
    "qualification" TEXT NOT NULL,
    "specialization" TEXT NOT NULL,
    "experienceYears" INT NOT NULL,
    "hospitalClinicName" TEXT NOT NULL,
    "organizationId" UUID REFERENCES "Organization"("id"),
    "approvalStatus" "ApprovalStatus" DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMPTZ,
    "digitalSignatureUrl" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Laboratory Profiles
CREATE TABLE IF NOT EXISTS "LaboratoryProfile" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID UNIQUE NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "labIdCode" TEXT UNIQUE NOT NULL,
    "labName" TEXT NOT NULL,
    "licenseNumber" TEXT UNIQUE NOT NULL,
    "accreditation" TEXT,
    "organizationId" UUID REFERENCES "Organization"("id"),
    "approvalStatus" "ApprovalStatus" DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Pharmacy Profiles
CREATE TABLE IF NOT EXISTS "PharmacyProfile" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID UNIQUE NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "pharmacyIdCode" TEXT UNIQUE NOT NULL,
    "pharmacyName" TEXT NOT NULL,
    "drugLicenseNumber" TEXT UNIQUE NOT NULL,
    "ownerName" TEXT NOT NULL,
    "organizationId" UUID REFERENCES "Organization"("id"),
    "approvalStatus" "ApprovalStatus" DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Consultations
CREATE TABLE IF NOT EXISTS "Consultation" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "doctorId" UUID NOT NULL REFERENCES "DoctorProfile"("id"),
    "consultationDate" TIMESTAMPTZ DEFAULT NOW(),
    "symptoms" TEXT NOT NULL,
    "clinicalNotes" TEXT NOT NULL,
    "diagnosisText" TEXT NOT NULL,
    "treatmentPlan" TEXT NOT NULL,
    "followUpDate" TIMESTAMPTZ,
    "documentHash" TEXT NOT NULL,
    "blockchainTxId" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Allergies
CREATE TABLE IF NOT EXISTS "Allergy" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "substance" TEXT NOT NULL,
    "reaction" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "recordedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Prescriptions
CREATE TABLE IF NOT EXISTS "Prescription" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "prescriptionCode" TEXT UNIQUE NOT NULL,
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "doctorId" UUID NOT NULL REFERENCES "DoctorProfile"("id"),
    "consultationId" UUID UNIQUE REFERENCES "Consultation"("id"),
    "prescriptionDate" TIMESTAMPTZ DEFAULT NOW(),
    "diagnosis" TEXT NOT NULL,
    "instructions" TEXT,
    "followUpDate" TIMESTAMPTZ,
    "qrCodeUrl" TEXT,
    "documentHash" TEXT NOT NULL,
    "status" "PrescriptionStatus" DEFAULT 'ACTIVE',
    "blockchainTxId" TEXT,
    "isBlockchainVerified" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Prescription Items
CREATE TABLE IF NOT EXISTS "PrescriptionItem" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "prescriptionId" UUID NOT NULL REFERENCES "Prescription"("id") ON DELETE CASCADE,
    "medicineName" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "durationDays" INT NOT NULL,
    "route" TEXT DEFAULT 'Oral',
    "specialNotes" TEXT,
    "dispensedQuantity" INT DEFAULT 0,
    "totalQuantity" INT NOT NULL
);

-- Lab Tests (Catalog)
CREATE TABLE IF NOT EXISTS "LabTest" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "laboratoryId" UUID NOT NULL REFERENCES "LaboratoryProfile"("id") ON DELETE CASCADE,
    "testName" TEXT NOT NULL,
    "testCode" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "price" NUMERIC(10, 2) NOT NULL,
    "sampleType" TEXT NOT NULL,
    "preparationNotes" TEXT,
    "turnaroundHours" INT DEFAULT 24,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE ("laboratoryId", "testCode")
);

-- Lab Orders
CREATE TABLE IF NOT EXISTS "LabOrder" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderCode" TEXT UNIQUE NOT NULL,
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "doctorId" UUID NOT NULL REFERENCES "DoctorProfile"("id"),
    "laboratoryId" UUID NOT NULL REFERENCES "LaboratoryProfile"("id"),
    "testId" UUID NOT NULL REFERENCES "LabTest"("id"),
    "clinicalNotes" TEXT,
    "status" "LabOrderStatus" DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "orderedAt" TIMESTAMPTZ DEFAULT NOW(),
    "sampleCollectedAt" TIMESTAMPTZ,
    "completedAt" TIMESTAMPTZ
);

-- Lab Reports
CREATE TABLE IF NOT EXISTS "LabReport" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "reportCode" TEXT UNIQUE NOT NULL,
    "labOrderId" UUID UNIQUE NOT NULL REFERENCES "LabOrder"("id") ON DELETE CASCADE,
    "laboratoryId" UUID NOT NULL REFERENCES "LaboratoryProfile"("id"),
    "reportDate" TIMESTAMPTZ DEFAULT NOW(),
    "overallRemark" TEXT,
    "documentHash" TEXT NOT NULL,
    "qrCodeUrl" TEXT,
    "blockchainTxId" TEXT,
    "isBlockchainVerified" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Lab Results (Individual parameters)
CREATE TABLE IF NOT EXISTS "LabResult" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "labReportId" UUID NOT NULL REFERENCES "LabReport"("id") ON DELETE CASCADE,
    "parameterName" TEXT NOT NULL,
    "measuredValue" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "referenceRange" TEXT NOT NULL,
    "isAbnormal" BOOLEAN DEFAULT false,
    "flag" TEXT
);

-- Medicine Inventory
CREATE TABLE IF NOT EXISTS "Medicine" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "pharmacyId" UUID NOT NULL REFERENCES "PharmacyProfile"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "genericName" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "composition" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "dosageForm" TEXT NOT NULL,
    "unitPrice" NUMERIC(10, 2) NOT NULL,
    "stockQuantity" INT DEFAULT 0,
    "reorderLevel" INT DEFAULT 15,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Medicine Batches
CREATE TABLE IF NOT EXISTS "MedicineBatch" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "medicineId" UUID NOT NULL REFERENCES "Medicine"("id") ON DELETE CASCADE,
    "batchNumber" TEXT NOT NULL,
    "quantity" INT NOT NULL,
    "expiryDate" TIMESTAMPTZ NOT NULL,
    "mfgDate" TIMESTAMPTZ NOT NULL,
    "mrp" NUMERIC(10, 2) NOT NULL,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE ("medicineId", "batchNumber")
);

-- Dispensing Records
CREATE TABLE IF NOT EXISTS "DispensingRecord" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "dispensingCode" TEXT UNIQUE NOT NULL,
    "prescriptionId" UUID NOT NULL REFERENCES "Prescription"("id"),
    "pharmacyId" UUID NOT NULL REFERENCES "PharmacyProfile"("id"),
    "dispensedAt" TIMESTAMPTZ DEFAULT NOW(),
    "pharmacistName" TEXT NOT NULL,
    "receiptUrl" TEXT,
    "documentHash" TEXT NOT NULL,
    "blockchainTxId" TEXT,
    "isBlockchainVerified" BOOLEAN DEFAULT false
);

-- Patient Consent Management
CREATE TABLE IF NOT EXISTS "Consent" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "doctorId" UUID NOT NULL REFERENCES "DoctorProfile"("id") ON DELETE CASCADE,
    "scope" "ConsentScopeType" DEFAULT 'ALL',
    "validFrom" TIMESTAMPTZ DEFAULT NOW(),
    "validUntil" TIMESTAMPTZ NOT NULL,
    "status" "ConsentStatus" DEFAULT 'ACTIVE',
    "blockchainTxId" TEXT,
    "revokedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Access Audit Logs
CREATE TABLE IF NOT EXISTS "AccessAuditLog" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "userRole" "UserRole" NOT NULL,
    "patientId" UUID,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "action" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "blockchainTxId" TEXT,
    "timestamp" TIMESTAMPTZ DEFAULT NOW()
);

-- Blockchain Transaction Registry
CREATE TABLE IF NOT EXISTS "BlockchainTransaction" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "txHash" TEXT UNIQUE NOT NULL,
    "functionName" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "documentHash" TEXT NOT NULL,
    "status" "BlockchainTxStatus" DEFAULT 'COMMITTED',
    "blockNumber" INT,
    "payloadJson" TEXT NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ROW LEVEL SECURITY (RLS) FOR ZERO-TRUST HEALTHCARE DATA
ALTER TABLE "PatientProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Consultation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Prescription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LabReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Consent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AccessAuditLog" ENABLE ROW LEVEL SECURITY;

-- Allow service role and postgres full access
CREATE POLICY "service_role_all_patient" ON "PatientProfile" FOR ALL USING (true);
CREATE POLICY "service_role_all_consultation" ON "Consultation" FOR ALL USING (true);
CREATE POLICY "service_role_all_prescription" ON "Prescription" FOR ALL USING (true);
CREATE POLICY "service_role_all_lab_report" ON "LabReport" FOR ALL USING (true);
CREATE POLICY "service_role_all_consent" ON "Consent" FOR ALL USING (true);
CREATE POLICY "service_role_all_audit" ON "AccessAuditLog" FOR ALL USING (true);

-- 4. INTEGRATED HEALTHCARE ECOSYSTEM EXTENSIONS (Medicine Orders, Generic Substitutions, Notifications)
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "city" TEXT DEFAULT 'New Delhi';
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION DEFAULT 28.6139;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION DEFAULT 77.2090;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "aadhaarMasked" TEXT;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "aadhaarHash" TEXT;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "insurancePolicyNo" TEXT;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "insuranceProvider" TEXT;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "insuranceValidTill" TIMESTAMPTZ;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "isAyushmanBharatEligible" BOOLEAN DEFAULT false;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "pmjayId" TEXT;
ALTER TABLE "PatientProfile" ADD COLUMN IF NOT EXISTS "existingConditions" TEXT;

ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "consultationFee" NUMERIC(10, 2) DEFAULT 800.00;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "isOnlineAvailable" BOOLEAN DEFAULT true;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "isOfflineAvailable" BOOLEAN DEFAULT true;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "isEmergencyAvailable" BOOLEAN DEFAULT false;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "availableDays" TEXT DEFAULT 'Mon,Tue,Wed,Thu,Fri,Sat';
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "availableTimeSlots" TEXT DEFAULT '09:00 AM - 01:00 PM, 05:00 PM - 09:00 PM';
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "city" TEXT DEFAULT 'New Delhi';
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION DEFAULT 28.6139;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION DEFAULT 77.2090;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "rating" DOUBLE PRECISION DEFAULT 4.8;
ALTER TABLE "DoctorProfile" ADD COLUMN IF NOT EXISTS "totalConsultationsCount" INT DEFAULT 0;

ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "homeCollectionAvailable" BOOLEAN DEFAULT true;
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "homeCollectionFee" NUMERIC(10, 2) DEFAULT 150.00;
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "operatingHours" TEXT DEFAULT '07:00 AM - 08:30 PM';
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "city" TEXT DEFAULT 'New Delhi';
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION DEFAULT 28.6139;
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION DEFAULT 77.2090;
ALTER TABLE "LaboratoryProfile" ADD COLUMN IF NOT EXISTS "rating" DOUBLE PRECISION DEFAULT 4.9;

ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "homeDeliveryAvailable" BOOLEAN DEFAULT true;
ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "operatingHours" TEXT DEFAULT '08:00 AM - 11:00 PM';
ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "city" TEXT DEFAULT 'New Delhi';
ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION DEFAULT 28.6139;
ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION DEFAULT 77.2090;
ALTER TABLE "PharmacyProfile" ADD COLUMN IF NOT EXISTS "rating" DOUBLE PRECISION DEFAULT 4.8;

ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "consultationType" TEXT DEFAULT 'IN_PERSON';
ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "paymentStatus" TEXT DEFAULT 'PAID';
ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "consultationFee" NUMERIC(10, 2) DEFAULT 800.00;
ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "meetingLink" TEXT;
ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "doctorNotes" TEXT;

ALTER TABLE "LabOrder" ADD COLUMN IF NOT EXISTS "orderType" TEXT DEFAULT 'LAB_VISIT';
ALTER TABLE "LabOrder" ADD COLUMN IF NOT EXISTS "collectionSlot" TEXT;
ALTER TABLE "LabOrder" ADD COLUMN IF NOT EXISTS "collectionAddress" TEXT;
ALTER TABLE "LabOrder" ADD COLUMN IF NOT EXISTS "paymentStatus" TEXT DEFAULT 'PAID';
ALTER TABLE "LabOrder" ADD COLUMN IF NOT EXISTS "paymentAmount" NUMERIC(10, 2);

ALTER TABLE "Medicine" ADD COLUMN IF NOT EXISTS "mrp" NUMERIC(10, 2) DEFAULT 100.00;
ALTER TABLE "Medicine" ADD COLUMN IF NOT EXISTS "sellingPrice" NUMERIC(10, 2) DEFAULT 85.00;
ALTER TABLE "Medicine" ADD COLUMN IF NOT EXISTS "genericGroup" TEXT;
ALTER TABLE "Medicine" ADD COLUMN IF NOT EXISTS "isGeneric" BOOLEAN DEFAULT false;
ALTER TABLE "Medicine" ADD COLUMN IF NOT EXISTS "isAvailable" BOOLEAN DEFAULT true;

-- Medicine Orders
CREATE TABLE IF NOT EXISTS "MedicineOrder" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderCode" TEXT UNIQUE NOT NULL,
    "patientId" UUID NOT NULL REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "pharmacyId" UUID NOT NULL REFERENCES "PharmacyProfile"("id"),
    "prescriptionId" UUID,
    "orderType" TEXT DEFAULT 'HOME_DELIVERY',
    "deliveryAddress" TEXT,
    "status" TEXT DEFAULT 'PRESCRIPTION_RECEIVED',
    "totalAmount" NUMERIC(10, 2) NOT NULL,
    "savingsAmount" NUMERIC(10, 2) DEFAULT 0.00,
    "paymentStatus" TEXT DEFAULT 'PAID',
    "deliveryPersonName" TEXT,
    "deliveryPersonContact" TEXT,
    "estimatedDeliveryTime" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Medicine Order Items
CREATE TABLE IF NOT EXISTS "MedicineOrderItem" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderId" UUID NOT NULL REFERENCES "MedicineOrder"("id") ON DELETE CASCADE,
    "medicineId" TEXT NOT NULL,
    "medicineName" TEXT NOT NULL,
    "genericName" TEXT,
    "quantity" INT NOT NULL,
    "unitPrice" NUMERIC(10, 2) NOT NULL,
    "totalPrice" NUMERIC(10, 2) NOT NULL,
    "isGenericSubstituted" BOOLEAN DEFAULT false
);

-- In-App Notifications
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "patientId" UUID REFERENCES "PatientProfile"("id") ON DELETE CASCADE,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN DEFAULT false,
    "link" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);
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
