# AegisHealth: Commercial Blockchain Healthcare Record & AI Assistant Platform

A commercial, production-ready healthcare data exchange ecosystem connecting **Patients**, **Doctors**, **Pathology Diagnostic Laboratories**, and **Pharmacies** with zero-trust consent management, **Hyperledger Fabric v2.5** blockchain integrity verification, **AES-256-GCM** encrypted storage, and an **AI Clinical Assistant** powered by Retrieval-Augmented Generation (RAG).

---

## 1. System Architecture

```
                  ┌────────────────────────────────────────────────────────┐
                  │                 FRONTEND DASHBOARDS                    │
                  ├────────────┬─────────────┬─────────────┬───────────────┤
                  │  Patients  │   Doctors   │  Pathology  │  Pharmacies   │
                  │   (Expo/   │  (Next.js   │ (Next.js    │   (Next.js    │
                  │  Android)  │  Workspace) │ Diagnostic) │  Dispensing)  │
                  └─────┬──────┴──────┬──────┴──────┬──────┴───────┬───────┘
                        │             │             │              │
                        ▼             ▼             ▼              ▼
           ┌──────────────────────────────────────────────────────────────────────┐
           │                   BACKEND CORE REST API (NestJS)                     │
           │  • Zero-Trust Patient Consent Engine   • Electronic Prescriptions     │
           │  • Lab Order & Diagnostic Engine       • Pharmacy Batch Dispensing   │
           │  • Access Audit Logging               • AES-256-GCM Encryption      │
           └──────────┬───────────────────┬───────────────────┬───────────────────┘
                      │                   │                   │
                      ▼                   ▼                   ▼
           ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
           │ HYPERLEDGER      │  │ AI ASSISTANT     │  │ POSTGRESQL &     │
           │ FABRIC v2.5      │  │ (FastAPI + RAG)  │  │ ENCRYPTED S3     │
           │ • HospitalMSP    │  │ • Zero-Trust RAG │  │ • Prisma ORM     │
           │ • LabMSP         │  │ • Emergency Red  │  │ • pgvector       │
           │ • PharmacyMSP    │  │   Flag Detection │  │ • MinIO / AES    │
           │ • 12 Go Functions│  │ • Clinical Rules │  │   Encrypted Docs │
           └──────────────────┘  └──────────────────┘  └──────────────────┘
```

---

## 2. Core Stakeholder Capabilities

### Module 1: Patient Sovereign Application (Android / Web)
- **Identity & Demographics:** Full profile with ABHA ID (`91-4402-9812-7721`), Blood Group, Emergency Contact, and mock OTP phone verification.
- **Digital Health Timeline:** Prescriptions, pathology reports, consultations, and allergies.
- **Zero-Trust Consent Management:**
  - Grant consent to doctors with specific scopes (`ALL`, `PRESCRIPTIONS_ONLY`, `LABS_ONLY`, `CONSULTATIONS_ONLY`).
  - Time-bounded validity with automatic expiry.
  - 1-click immediate revocation updating the blockchain.
  - Access history log: see who accessed records and when.
- **AI Medical Assistant:** Grounded strictly in authorized patient records with emergency escalation warnings and clinical disclaimers.

### Module 2: Doctor Clinical Workspace (Web)
- **Patient Directory & Consent Gate:** Search patients; zero-trust gate blocks unauthorized access if no active consent exists.
- **Consultation Recording:** Chief symptoms, vitals, diagnosis text, treatment plan, and follow-up.
- **Cryptographic E-Prescriptions:** Generate electronic prescriptions with medicines, dosage, frequency, QR code, and SHA-256 registration on Hyperledger Fabric.
- **Diagnostic Orders:** Order pathology tests (CBC, LFT, Lipid, HbA1c, etc.) assigned to accredited laboratories.
- **Verification Tool:** Verify any prescription or report code against the blockchain ledger.

### Module 3: Pathology Diagnostic Laboratory (Web)
- **Order Pipeline:** Status transitions: `PENDING` ➔ `ACCEPTED` ➔ `SAMPLE_COLLECTED` ➔ `PROCESSING` ➔ `COMPLETED`.
- **Structured Test Reporting:** Result entry with parameters, measured values, units, reference ranges, and abnormal indicators (`HIGH`, `LOW`, `NORMAL`).
- **Cryptographic Anchoring:** SHA-256 hash calculation and Hyperledger Fabric registration (`RegisterLabReport`).
- **Catalogue Management:** Manage available diagnostic tests, specimen requirements, and turnaround times.

### Module 4: Pharmacy & Medical Store (Web)
- **Prescription Verification:** Scan QR code or enter prescription ID to verify authenticity against the blockchain ledger before dispensing.
- **Batch Inventory Control:** Track medicines by batch number, expiry date, and quantity.
- **Medicine Dispensing:** Partial or full dispensing, atomic stock deduction, receipt generation, and transaction anchoring (`RecordDispensing`).
- **Integrity Rule:** Pharmacies cannot alter doctor clinical instructions.

### Module 5: Super Admin & Ledger Explorer (Web)
- **Accreditation Queue:** Approve or reject doctors, laboratories, and pharmacies.
- **Blockchain Explorer:** Live stream of committed transactions with transaction hashes, functions called, and document hashes.
- **Audit Logging:** System-wide access events.

---

## 3. Hyperledger Fabric Smart Contracts (12 Functions)

Implemented in Go (`blockchain/chaincode/healthcare/chaincode.go`):
1. `RegisterMedicalRecord`: Anchors general medical document metadata.
2. `VerifyMedicalRecord`: Verifies document SHA-256 hash against ledger state.
3. `RegisterPrescription`: Anchors doctor's electronic prescription.
4. `VerifyPrescription`: Validates prescription authenticity and dispensing status.
5. `RegisterLabReport`: Anchors finalized pathology diagnostic report.
6. `VerifyLabReport`: Verifies lab report authenticity.
7. `RecordConsentEvent`: Logs patient consent grant event.
8. `RecordAccessEvent`: Records clinician record access transaction.
9. `RevokeConsent`: Revokes active patient consent.
10. `RecordDispensing`: Records pharmacy dispensing transaction.
11. `GetRecordMetadata`: Retrieves on-chain verification metadata.
12. `GetTransactionHistory`: Returns complete modification history for a given record.

---

## 4. Quick Demonstration Logins

| Stakeholder Role | Email | Password | Pre-loaded Data |
|---|---|---|---|
| **Patient** | `rahul.sharma@example.com` | `Healthcare@123` | Active Rx, Lipid Test, Penicillin allergy |
| **Doctor** | `doctor.ananya@apollo.com` | `Healthcare@123` | Apollo Cardiologist, active consultations |
| **Lab Staff** | `lead.pathologist@metropolis.com` | `Healthcare@123` | Metropolis Diagnostics, NABL accredited |
| **Pharmacist** | `dispensing@medplus.com` | `Healthcare@123` | MedPlus Pharmacy, batch inventory |
| **Super Admin** | `admin@healthcare.gov` | `Healthcare@123` | Regulator console, live ledger explorer |

---

## 5. Running the Platform

### Option A: Using Docker Compose (Full Stack)
```bash
docker compose up -d
```
Services started:
- PostgreSQL + pgvector: `localhost:5432`
- Redis: `localhost:6379`
- MinIO: `localhost:9000` (Console: `localhost:9001`)
- NestJS Backend: `localhost:4000` (Swagger docs: `localhost:4000/api/docs`)
- AI Medical Assistant: `localhost:8000` (API docs: `localhost:8000/docs`)
- Web Dashboards: `localhost:3000`

### Option B: Running Locally

**1. Start Backend:**
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```

**2. Start AI Service:**
```bash
cd ai-service
pip install -r requirements.txt
python main.py
```

**3. Start Web Dashboards:**
```bash
cd web
npm install
npm run dev
```

**4. Start Mobile App (Patient Android):**
```bash
cd mobile
npm install
npx expo start
```
