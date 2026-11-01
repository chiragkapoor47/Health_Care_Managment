# Supabase Cloud Deployment Guide & Differentiated Authentication

This guide details how to connect the **AegisHealth** platform to **Supabase** and use the **role-specific authentication systems** designed for Patients, Doctors, Diagnostic Laboratories, Pharmacies, and Super Admins.

---

## 1. Quick Deploy to Supabase Database

### Step 1: Obtain your Supabase Database Connection String
1. Log in to [Supabase Dashboard](https://supabase.com/dashboard) and open or create your project (`citszvquxyaegescgtdi`).
2. Navigate to **Project Settings** ➔ **Database**.
3. Under **Connection string**:
   - Choose **URI** and copy the **Transaction Connection Pooler** (Port 6543) and **Direct Connection** (Port 5432).

### Step 2: Configure Environment Variables
Open `E:\EHR\backend\.env` and paste your Supabase connection strings:

```env
# Supabase Transaction Pooler (Port 6543)
DATABASE_URL="postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Supabase Direct Connection (Port 5432)
DIRECT_URL="postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# Supabase API Settings
SUPABASE_URL="https://citszvquxyaegescgtdi.supabase.co"
SUPABASE_ANON_KEY="sb_publishable_PKQvdWEQVeUEae5O7OVnSA_9v17K8bM"
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOi..."
```

### Step 3: Push Schema & Seed Data (One Command)
Run from the `E:\EHR\backend` directory:

```powershell
cd E:\EHR\backend
npx prisma db push
npm run prisma:seed
```

> **Alternative (Direct SQL Editor):**
> You can also copy the contents of [`E:\EHR\supabase-schema.sql`](file:///E:/EHR/supabase-schema.sql) and paste them directly into the **Supabase SQL Editor** to create all tables, enums, indexes, and Row Level Security (RLS) policies.

---

## 2. Supabase Differentiated Authentication Architecture

A generic single-form login is replaced with dedicated authentication flows for each healthcare stakeholder:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       MULTI-STAKEHOLDER AUTHENTICATION                      │
├─────────────────┬─────────────────┬────────────────────┬────────────────────┤
│ 1. PATIENTS     │ 2. DOCTORS      │ 3. PATHOLOGY LABS  │ 4. PHARMACIES      │
│ Mobile + OTP    │ MCI/NMC Reg No  │ Facility License   │ Drug License       │
│ & ABHA Health ID│ + Password + 2FA│ + Staff Email + PWD│ + Pharmacist + PWD │
└─────────────────┴─────────────────┴────────────────────┴────────────────────┘
```

### 1. Patient Authentication (`POST /auth/patient/otp-login` & Supabase Phone Auth)
- **Login Mechanism:** Mobile Phone Number + One-Time Password (OTP) verification.
- **ABHA ID Matching:** Optionally validates against Indian National Digital Health Mission (ABHA) IDs.
- **Passwordless:** Patients do not need to memorize passwords.
- **Testing Credentials:**
  - Mobile: `+91-9988776655`
  - Demo OTP: `123456`
  - ABHA ID: `91-4402-9812-7721`

### 2. Doctor Authentication (`POST /auth/doctor/login` & Supabase Password + 2FA)
- **Login Mechanism:** Medical Council Registration Number (e.g. `MCI-DEL-48291`) + Account Password + 2FA Security PIN (`246810`).
- **Zero-Trust Gate:** Enforces Super Admin accreditation. Pending or rejected doctors cannot access clinical consoles.
- **Testing Credentials:**
  - Medical Reg No: `MCI-DEL-48291` (or Doctor ID: `DOC-2026-101`)
  - Password: `Healthcare@123`
  - 2FA PIN: `246810`

### 3. Pathology Laboratory Authentication (`POST /auth/lab/login` & Supabase Facility Auth)
- **Login Mechanism:** Diagnostic Facility Accreditation License (e.g. `NABL-DL-MED-0941`) + Pathologist Staff Email + Password.
- **Testing Credentials:**
  - License Number: `NABL-DL-MED-0941` (or Lab ID: `LAB-2026-201`)
  - Email: `lead.pathologist@metropolis.com`
  - Password: `Healthcare@123`

### 4. Pharmacy Authentication (`POST /auth/pharmacy/login` & Supabase Drug License Auth)
- **Login Mechanism:** Retail Drug License Number (Form 20B/21B, e.g. `DL-20B-DEL-98214`) + Pharmacist Email + Password.
- **Testing Credentials:**
  - Drug License: `DL-20B-DEL-98214` (or Pharmacy ID: `PHM-2026-301`)
  - Email: `dispensing@medplus.com`
  - Password: `Healthcare@123`

### 5. Super Admin / Governance Authentication (`POST /auth/admin/login` & Supabase Master MFA)
- **Login Mechanism:** Regulator Master Email + Password + Multi-Factor Authenticator (MFA) Security Token (`999888`).
- **Testing Credentials:**
  - Email: `admin@healthcare.gov` (or Admin ID: `ADMIN-GOV-001`)
  - Password: `Healthcare@123`
  - MFA Token: `999888`

---

## 3. Supabase Auth Triggers & Row Level Security (RLS) Policies

The platform includes [`E:\EHR\supabase\auth_setup.sql`](file:///E:/EHR/supabase/auth_setup.sql) which configures:

1. **Automatic User Provisioning (`handle_new_auth_user`)**:
   - Listens to `auth.users` on insert.
   - Inspects `raw_user_meta_data->>'role'`.
   - Automatically provisions public `"User"` and linked profiles (`PatientProfile`, `DoctorProfile`, `LaboratoryProfile`, `PharmacyProfile`).

2. **Role Verification Functions**:
   - `public.get_current_user_role()`: Resolves user role from JWT claims or user table.
   - `public.is_patient()`, `public.is_doctor()`, `public.is_lab()`, `public.is_pharmacy()`, `public.is_admin()`.

3. **Differentiated RLS Policies**:
   - **Patients**: Can view/edit only their own profile, appointments, prescriptions, and medicine orders.
   - **Doctors**: Can access patient consultations and prescriptions ONLY if active patient consent exists.
   - **Diagnostic Labs**: Access limited strictly to requisitions assigned to their facility.
   - **Pharmacies**: Access limited to assigned medicine deliveries and verified e-prescriptions.
   - **Super Admin**: Network-wide audit and accreditation authority.
