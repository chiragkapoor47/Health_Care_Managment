import { PrismaClient, UserRole, ApprovalStatus, Gender, BloodGroup, ConsentScopeType, ConsentStatus, PrescriptionStatus, LabOrderStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';

const prisma = new PrismaClient();

function calculateSHA256(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function main() {
  console.log('--- Starting Comprehensive Healthcare Platform Database Seeding ---');

  // Clear existing data in reverse order of dependencies
  await prisma.notification.deleteMany();
  await prisma.medicineOrderItem.deleteMany();
  await prisma.medicineOrder.deleteMany();
  await prisma.dispensingItem.deleteMany();
  await prisma.dispensingRecord.deleteMany();
  await prisma.medicineBatch.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.labResult.deleteMany();
  await prisma.labReport.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.labTest.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.diagnosis.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.allergy.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.accessAuditLog.deleteMany();
  await prisma.blockchainTransaction.deleteMany();
  await prisma.verificationDocument.deleteMany();
  await prisma.doctorProfile.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.laboratoryProfile.deleteMany();
  await prisma.pharmacyProfile.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('Healthcare@123', 10);

  // 1. SUPER ADMIN
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@healthcare.gov',
      passwordHash: defaultPassword,
      fullName: 'Dr. Rajesh Nair (Super Admin)',
      mobileNumber: '+91-9876543210',
      role: UserRole.SUPER_ADMIN,
      isVerified: true,
    },
  });
  console.log('✓ Super Admin created: admin@healthcare.gov');

  // 2. ORGANIZATIONS
  const hospitalOrg = await prisma.organization.create({
    data: {
      name: 'Apollo Multi-Speciality Hospital',
      orgType: 'HOSPITAL',
      registrationNo: 'HOSP-DEL-2024-001',
      address: 'Sarita Vihar, Mathura Road, New Delhi',
      contactEmail: 'contact@apollohospitals.com',
      contactPhone: '+91-11-26925858',
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const labOrg = await prisma.organization.create({
    data: {
      name: 'Metropolis Diagnostics Center',
      orgType: 'DIAGNOSTIC_LAB',
      registrationNo: 'LAB-DEL-2024-884',
      address: 'Connaught Place, New Delhi',
      contactEmail: 'support@metropolisindia.com',
      contactPhone: '+91-11-41517700',
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const pharmacyOrg = await prisma.organization.create({
    data: {
      name: 'MedPlus Health Pharmacy',
      orgType: 'PHARMACY',
      registrationNo: 'PHM-DEL-2024-551',
      address: 'South Extension Part II, New Delhi',
      contactEmail: 'care@medplusindia.com',
      contactPhone: '+91-11-24621188',
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  // 3. DOCTORS (2 Approved, 1 Pending)
  const doctor1User = await prisma.user.create({
    data: {
      email: 'doctor.ananya@apollo.com',
      passwordHash: defaultPassword,
      fullName: 'Dr. Ananya Sharma, MD (Cardiology)',
      mobileNumber: '+91-9811223344',
      role: UserRole.DOCTOR,
      isVerified: true,
      doctorProfile: {
        create: {
          doctorIdCode: 'DOC-2026-101',
          medicalRegNo: 'MCI-DEL-48291',
          medicalCouncil: 'Medical Council of India (Delhi Council)',
          qualification: 'MBBS, MD (Medicine), DM (Cardiology)',
          specialization: 'Cardiology & Preventive Medicine',
          experienceYears: 14,
          hospitalClinicName: hospitalOrg.name,
          organizationId: hospitalOrg.id,
          consultationFee: 900.00,
          isOnlineAvailable: true,
          isOfflineAvailable: true,
          isEmergencyAvailable: true,
          availableDays: 'Mon,Tue,Wed,Thu,Fri',
          availableTimeSlots: '09:00 AM - 01:00 PM, 05:00 PM - 08:30 PM',
          city: 'New Delhi',
          rating: 4.9,
          approvalStatus: ApprovalStatus.APPROVED,
          verifiedAt: new Date(),
        },
      },
    },
    include: { doctorProfile: true },
  });

  const doctor2User = await prisma.user.create({
    data: {
      email: 'doctor.vikram@fortis.com',
      passwordHash: defaultPassword,
      fullName: 'Dr. Vikram Verma, MBBS, MD',
      mobileNumber: '+91-9822334455',
      role: UserRole.DOCTOR,
      isVerified: true,
      doctorProfile: {
        create: {
          doctorIdCode: 'DOC-2026-102',
          medicalRegNo: 'MCI-DEL-55912',
          medicalCouncil: 'Delhi Medical Council',
          qualification: 'MBBS, MD (Internal Medicine)',
          specialization: 'Internal Medicine & Diabetology',
          experienceYears: 10,
          hospitalClinicName: 'Fortis Escorts Heart Institute',
          consultationFee: 750.00,
          isOnlineAvailable: true,
          isOfflineAvailable: true,
          isEmergencyAvailable: true,
          availableDays: 'Mon,Wed,Fri,Sat',
          availableTimeSlots: '10:00 AM - 02:00 PM, 06:00 PM - 09:00 PM',
          city: 'New Delhi',
          rating: 4.8,
          approvalStatus: ApprovalStatus.APPROVED,
          verifiedAt: new Date(),
        },
      },
    },
    include: { doctorProfile: true },
  });

  const doctorPendingUser = await prisma.user.create({
    data: {
      email: 'doctor.rohan@cityclinic.com',
      passwordHash: defaultPassword,
      fullName: 'Dr. Rohan Mehta, MS (Ortho)',
      mobileNumber: '+91-9833445566',
      role: UserRole.DOCTOR,
      isVerified: false,
      doctorProfile: {
        create: {
          doctorIdCode: 'DOC-2026-103',
          medicalRegNo: 'MCI-HAR-67123',
          medicalCouncil: 'Haryana Medical Council',
          qualification: 'MBBS, MS (Orthopedics)',
          specialization: 'Orthopedic Surgery & Joint Replacement',
          experienceYears: 6,
          hospitalClinicName: 'City Orthocare Clinic',
          approvalStatus: ApprovalStatus.PENDING,
        },
      },
    },
    include: { doctorProfile: true },
  });
  console.log('✓ Doctors created (2 Approved, 1 Pending)');

  // 4. PATHOLOGY LABS (1 Approved, 1 Pending)
  const labUser = await prisma.user.create({
    data: {
      email: 'lead.pathologist@metropolis.com',
      passwordHash: defaultPassword,
      fullName: 'Dr. Sunita Rao (Lead Pathologist)',
      mobileNumber: '+91-9844556677',
      role: UserRole.LAB_STAFF,
      isVerified: true,
      labProfile: {
        create: {
          labIdCode: 'LAB-2026-201',
          labName: 'Metropolis Diagnostic Center',
          licenseNumber: 'NABL-DL-MED-0941',
          accreditation: 'NABL ISO 15189:2022 Accredited',
          organizationId: labOrg.id,
          approvalStatus: ApprovalStatus.APPROVED,
          verifiedAt: new Date(),
        },
      },
    },
    include: { labProfile: true },
  });

  const labPendingUser = await prisma.user.create({
    data: {
      email: 'admin@starpathlabs.com',
      passwordHash: defaultPassword,
      fullName: 'Star Path Labs & Diagnostic Care',
      mobileNumber: '+91-9855667788',
      role: UserRole.LAB_STAFF,
      isVerified: false,
      labProfile: {
        create: {
          labIdCode: 'LAB-2026-202',
          labName: 'Star Path Labs Diagnostics',
          licenseNumber: 'REG-UP-LAB-3184',
          accreditation: 'State Healthcare Accreditation',
          approvalStatus: ApprovalStatus.PENDING,
        },
      },
    },
    include: { labProfile: true },
  });
  console.log('✓ Pathology Labs created (1 Approved, 1 Pending)');

  // 5. LAB TEST CATALOGUE
  const cbcTest = await prisma.labTest.create({
    data: {
      laboratoryId: labUser.labProfile!.id,
      testName: 'Complete Blood Count (CBC) with Differential',
      testCode: 'CBC-101',
      category: 'Hematology',
      description: 'Comprehensive analysis of Hemoglobin, RBC, WBC, Platelets, and Differential Leukocyte count.',
      price: 450.0,
      sampleType: 'Blood (EDTA Whole Blood)',
      preparationNotes: 'No special fasting required.',
      turnaroundHours: 12,
    },
  });

  const lftTest = await prisma.labTest.create({
    data: {
      laboratoryId: labUser.labProfile!.id,
      testName: 'Liver Function Test (LFT Profile)',
      testCode: 'LFT-202',
      category: 'Biochemistry',
      description: 'Measures Bilirubin, SGOT/AST, SGPT/ALT, Alkaline Phosphatase, and Total Protein.',
      price: 850.0,
      sampleType: 'Serum',
      preparationNotes: '8 to 10 hours overnight fasting recommended.',
      turnaroundHours: 24,
    },
  });

  const lipidTest = await prisma.labTest.create({
    data: {
      laboratoryId: labUser.labProfile!.id,
      testName: 'Lipid Profile Comprehensive',
      testCode: 'LIP-303',
      category: 'Biochemistry',
      description: 'Total Cholesterol, HDL, LDL, VLDL, and Triglycerides assessment for cardiovascular risk.',
      price: 750.0,
      sampleType: 'Serum',
      preparationNotes: 'Strict 12 hours overnight fasting required.',
      turnaroundHours: 18,
    },
  });

  const hba1cTest = await prisma.labTest.create({
    data: {
      laboratoryId: labUser.labProfile!.id,
      testName: 'Glycated Hemoglobin (HbA1c)',
      testCode: 'GLY-404',
      category: 'Endocrinology',
      description: '3-month average plasma glucose concentration indicator.',
      price: 600.0,
      sampleType: 'Blood (EDTA)',
      preparationNotes: 'Fasting not required.',
      turnaroundHours: 12,
    },
  });
  console.log('✓ Lab Test Catalogue populated (CBC, LFT, Lipid, HbA1c)');

  // 6. PHARMACIES (1 Approved, 1 Pending)
  const pharmacyUser = await prisma.user.create({
    data: {
      email: 'dispensing@medplus.com',
      passwordHash: defaultPassword,
      fullName: 'Kunal Singhania (Head Pharmacist)',
      mobileNumber: '+91-9866778899',
      role: UserRole.PHARMACIST,
      isVerified: true,
      pharmacyProfile: {
        create: {
          pharmacyIdCode: 'PHM-2026-301',
          pharmacyName: 'MedPlus Health Central Pharmacy',
          drugLicenseNumber: 'DL-20B-DEL-98214',
          ownerName: 'MedPlus Health Services Ltd.',
          organizationId: pharmacyOrg.id,
          approvalStatus: ApprovalStatus.APPROVED,
          verifiedAt: new Date(),
        },
      },
    },
    include: { pharmacyProfile: true },
  });

  const pharmacyPendingUser = await prisma.user.create({
    data: {
      email: 'lifecare@chemist.com',
      passwordHash: defaultPassword,
      fullName: 'Lifecare Chemist & Druggists',
      mobileNumber: '+91-9877889900',
      role: UserRole.PHARMACIST,
      isVerified: false,
      pharmacyProfile: {
        create: {
          pharmacyIdCode: 'PHM-2026-302',
          pharmacyName: 'Lifecare Chemist Store',
          drugLicenseNumber: 'DL-20B-HAR-10928',
          ownerName: 'Manish Chawla',
          approvalStatus: ApprovalStatus.PENDING,
        },
      },
    },
    include: { pharmacyProfile: true },
  });
  console.log('✓ Pharmacies created (1 Approved, 1 Pending)');

  // 7. MEDICINE INVENTORY & BATCHES
  const med1 = await prisma.medicine.create({
    data: {
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      name: 'Augmentin 625 Duo Tablet',
      genericName: 'Amoxicillin & Potassium Clavulanate',
      brand: 'Augmentin',
      manufacturer: 'GlaxoSmithKline Pharmaceuticals Ltd',
      composition: 'Amoxicillin 500mg + Clavulanic Acid 125mg',
      strength: '625 mg',
      dosageForm: 'Tablet',
      unitPrice: 204.5,
      stockQuantity: 150,
      reorderLevel: 25,
      batches: {
        create: [
          {
            batchNumber: 'AUG-2025-A1',
            quantity: 100,
            expiryDate: new Date('2027-08-31'),
            mfgDate: new Date('2025-01-10'),
            mrp: 204.5,
          },
          {
            batchNumber: 'AUG-2025-A2',
            quantity: 50,
            expiryDate: new Date('2027-11-30'),
            mfgDate: new Date('2025-03-01'),
            mrp: 204.5,
          },
        ],
      },
    },
    include: { batches: true },
  });

  const med2 = await prisma.medicine.create({
    data: {
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      name: 'Glycomet-GP 2 Forte Tablet',
      genericName: 'Glimepiride & Metformin Hydrochloride',
      brand: 'Glycomet',
      manufacturer: 'USV Private Limited',
      composition: 'Glimepiride 2mg + Metformin 1000mg ER',
      strength: '2mg / 1000mg',
      dosageForm: 'Tablet',
      unitPrice: 145.0,
      stockQuantity: 200,
      reorderLevel: 30,
      batches: {
        create: {
          batchNumber: 'GLY-2024-B9',
          quantity: 200,
          expiryDate: new Date('2026-10-31'),
          mfgDate: new Date('2024-05-15'),
          mrp: 145.0,
        },
      },
    },
    include: { batches: true },
  });

  const med3 = await prisma.medicine.create({
    data: {
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      name: 'Atorva 20mg Tablet',
      genericName: 'Atorvastatin Calcium',
      brand: 'Atorva',
      manufacturer: 'Zydus Cadila Healthcare',
      composition: 'Atorvastatin 20mg',
      strength: '20 mg',
      dosageForm: 'Tablet',
      unitPrice: 180.0,
      mrp: 180.0,
      sellingPrice: 175.0,
      genericGroup: 'Atorvastatin 20mg',
      isGeneric: false,
      stockQuantity: 120,
      reorderLevel: 20,
      batches: {
        create: {
          batchNumber: 'ATR-2025-C4',
          quantity: 120,
          expiryDate: new Date('2027-05-30'),
          mfgDate: new Date('2025-02-01'),
          mrp: 180.0,
        },
      },
    },
    include: { batches: true },
  });

  // Affordable Generic Medicines (Jan Aushadhi equivalents)
  const med4Generic = await prisma.medicine.create({
    data: {
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      name: 'Generic Amoxycillin & Pot. Clavulanate 625mg',
      genericName: 'Amoxicillin and Potassium Clavulanate',
      brand: 'Jan Aushadhi',
      manufacturer: 'Bureau of Pharma PSUs of India (BPPI)',
      composition: 'Amoxicillin 500mg + Clavulanic Acid 125mg',
      strength: '625 mg',
      dosageForm: 'Tablet',
      unitPrice: 62.0,
      mrp: 70.0,
      sellingPrice: 62.0,
      genericGroup: 'Amoxicillin+Clavulanate 625mg',
      isGeneric: true,
      stockQuantity: 300,
      reorderLevel: 40,
      batches: {
        create: {
          batchNumber: 'GEN-AUG-2025-01',
          quantity: 300,
          expiryDate: new Date('2027-10-31'),
          mfgDate: new Date('2025-02-15'),
          mrp: 70.0,
        },
      },
    },
  });

  const med5Generic = await prisma.medicine.create({
    data: {
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      name: 'Generic Atorvastatin 20mg Tablet',
      genericName: 'Atorvastatin Calcium',
      brand: 'Jan Aushadhi',
      manufacturer: 'Bureau of Pharma PSUs of India (BPPI)',
      composition: 'Atorvastatin 20mg',
      strength: '20 mg',
      dosageForm: 'Tablet',
      unitPrice: 38.0,
      mrp: 45.0,
      sellingPrice: 38.0,
      genericGroup: 'Atorvastatin 20mg',
      isGeneric: true,
      stockQuantity: 250,
      reorderLevel: 30,
      batches: {
        create: {
          batchNumber: 'GEN-ATR-2025-08',
          quantity: 250,
          expiryDate: new Date('2027-12-31'),
          mfgDate: new Date('2025-03-01'),
          mrp: 45.0,
        },
      },
    },
  });
  console.log('✓ Medicine catalogue & generic alternatives created');

  // 8. PATIENTS (3 Registered Patients)
  const patient1User = await prisma.user.create({
    data: {
      email: 'rahul.sharma@example.com',
      passwordHash: defaultPassword,
      fullName: 'Rahul Sharma',
      mobileNumber: '+91-9988776655',
      role: UserRole.PATIENT,
      isVerified: true,
      patientProfile: {
        create: {
          patientIdCode: 'PAT-2026-8941',
          abhaId: '91-4402-9812-7721',
          dateOfBirth: new Date('1988-06-14'),
          gender: Gender.MALE,
          address: 'B-402, Green Park Residency, Sector 62, Noida, UP',
          city: 'New Delhi',
          emergencyContact: '+91-9811002233 (Wife - Sunita Sharma)',
          bloodGroup: BloodGroup.B_POSITIVE,
          aadhaarMasked: 'XXXX-XXXX-8941',
          insurancePolicyNo: 'HDFC-ERGO-MED-881924',
          insuranceProvider: 'HDFC ERGO Health Optima Restore',
          insuranceValidTill: new Date('2028-12-31'),
          isAyushmanBharatEligible: true,
          pmjayId: 'PMJAY-DEL-2024-99881',
          existingConditions: 'Primary Hypertension, Dyslipidemia',
        },
      },
    },
    include: { patientProfile: true },
  });

  const patient2User = await prisma.user.create({
    data: {
      email: 'priya.patel@example.com',
      passwordHash: defaultPassword,
      fullName: 'Priya Patel',
      mobileNumber: '+91-9871122334',
      role: UserRole.PATIENT,
      isVerified: true,
      patientProfile: {
        create: {
          patientIdCode: 'PAT-2026-5520',
          abhaId: '91-1109-8433-2201',
          dateOfBirth: new Date('1994-11-22'),
          gender: Gender.FEMALE,
          address: 'Flat 12, Sunrise Apartments, Saket, New Delhi',
          emergencyContact: '+91-9812345678 (Brother - Rohit Patel)',
          bloodGroup: BloodGroup.O_POSITIVE,
        },
      },
    },
    include: { patientProfile: true },
  });

  // Allergies for Patient 1
  await prisma.allergy.createMany({
    data: [
      {
        patientId: patient1User.patientProfile!.id,
        substance: 'Penicillin & Beta-Lactam Antibiotics',
        reaction: 'Cutaneous urticaria, facial angioedema risk',
        severity: 'SEVERE',
      },
      {
        patientId: patient1User.patientProfile!.id,
        substance: 'Peanuts and Tree Nuts',
        reaction: 'Mild gastric upset, skin flushing',
        severity: 'MEDIUM',
      },
    ],
  });
  console.log('✓ Patients created with ABHA IDs and documented allergies');

  // 9. PATIENT CONSENT GRANT (Rahul grants ALL access to Dr. Ananya)
  const consent1 = await prisma.consent.create({
    data: {
      patientId: patient1User.patientProfile!.id,
      doctorId: doctor1User.doctorProfile!.id,
      scope: ConsentScopeType.ALL,
      validFrom: new Date(),
      validUntil: new Date('2026-12-31'),
      status: ConsentStatus.ACTIVE,
      blockchainTxId: '0x' + crypto.randomBytes(32).toString('hex'),
    },
  });

  await prisma.blockchainTransaction.create({
    data: {
      txHash: consent1.blockchainTxId!,
      functionName: 'RecordConsentEvent',
      entityType: 'CONSENT',
      entityId: consent1.id,
      documentHash: calculateSHA256(JSON.stringify(consent1)),
      status: 'COMMITTED',
      payloadJson: JSON.stringify({
        consentId: consent1.id,
        patientId: patient1User.patientProfile!.id,
        doctorId: doctor1User.doctorProfile!.id,
        scope: 'ALL',
      }),
    },
  });
  console.log('✓ Patient consent recorded and anchored to Hyperledger Fabric');

  // 10. CLINICAL CONSULTATION
  const consultation = await prisma.consultation.create({
    data: {
      patientId: patient1User.patientProfile!.id,
      doctorId: doctor1User.doctorProfile!.id,
      consultationDate: new Date('2026-10-25T10:30:00Z'),
      symptoms: 'Exertional dyspnea, intermittent retrosternal tightness, mild bilateral ankle swelling, fatigue.',
      clinicalNotes: 'BP: 144/92 mmHg, Pulse: 78 bpm regular. S1/S2 present, no murmurs. Mild trace pedal edema.',
      diagnosisText: 'Stage 1 Essential Hypertension with early borderline dyslipidemia.',
      treatmentPlan: 'Initiate statin therapy, dietary sodium restriction (<2g/day), aerobic exercise 30 min daily. Schedule follow-up lipid profile.',
      followUpDate: new Date('2026-11-25'),
      documentHash: calculateSHA256('consultation-summary-rahul-sharma-oct-2026'),
      blockchainTxId: '0x' + crypto.randomBytes(32).toString('hex'),
    },
  });

  // 11. ELECTRONIC PRESCRIPTION WITH BLOCKCHAIN HASH & QR CODE
  const rxCode = 'RX-2026-904128';
  const rxCanonical = {
    prescriptionCode: rxCode,
    doctor: doctor1User.fullName,
    patient: patient1User.fullName,
    date: '2026-10-25',
    diagnosis: 'Essential Hypertension & Dyslipidemia',
    items: [
      { medicineName: 'Atorva 20mg Tablet', dosage: '20 mg', frequency: '0-0-1 (Once daily at bedtime)', duration: 30, qty: 30 },
      { medicineName: 'Augmentin 625 Duo Tablet', dosage: '625 mg', frequency: '1-0-1 (Twice daily after food)', duration: 5, qty: 10 },
    ],
  };
  const rxDocHash = calculateSHA256(JSON.stringify(rxCanonical));
  const rxQrCode = await QRCode.toDataURL(JSON.stringify({ rx: rxCode, hash: rxDocHash, ver: 'https://healthcare.chain/verify?rx=' + rxCode }));

  const prescription = await prisma.prescription.create({
    data: {
      prescriptionCode: rxCode,
      patientId: patient1User.patientProfile!.id,
      doctorId: doctor1User.doctorProfile!.id,
      consultationId: consultation.id,
      prescriptionDate: new Date('2026-10-25T11:00:00Z'),
      diagnosis: 'Essential Hypertension & Dyslipidemia',
      instructions: 'Take Atorva 20mg strictly at night after meals. Take Augmentin for 5 consecutive days.',
      followUpDate: new Date('2026-11-25'),
      qrCodeUrl: rxQrCode,
      documentHash: rxDocHash,
      status: PrescriptionStatus.ACTIVE,
      blockchainTxId: '0x' + crypto.randomBytes(32).toString('hex'),
      isBlockchainVerified: true,
      items: {
        create: [
          {
            medicineName: 'Atorva 20mg Tablet',
            dosage: '20 mg',
            frequency: '0-0-1 (Once daily at bedtime)',
            durationDays: 30,
            route: 'Oral',
            specialNotes: 'Take after dinner',
            totalQuantity: 30,
            dispensedQuantity: 0,
          },
          {
            medicineName: 'Augmentin 625 Duo Tablet',
            dosage: '625 mg',
            frequency: '1-0-1 (Twice daily after food)',
            durationDays: 5,
            route: 'Oral',
            specialNotes: 'Complete the antibiotic course',
            totalQuantity: 10,
            dispensedQuantity: 0,
          },
        ],
      },
    },
    include: { items: true },
  });

  await prisma.blockchainTransaction.create({
    data: {
      txHash: prescription.blockchainTxId!,
      functionName: 'RegisterPrescription',
      entityType: 'PRESCRIPTION',
      entityId: prescription.id,
      documentHash: rxDocHash,
      status: 'COMMITTED',
      payloadJson: JSON.stringify(rxCanonical),
    },
  });
  console.log(`✓ Verifiable E-Prescription created: ${rxCode} [SHA256: ${rxDocHash}]`);

  // 12. LAB TEST ORDER & FINALIZED REPORT WITH BLOCKCHAIN ANCHORING
  const labOrderCode = 'LBO-2026-881902';
  const labOrder = await prisma.labOrder.create({
    data: {
      orderCode: labOrderCode,
      patientId: patient1User.patientProfile!.id,
      doctorId: doctor1User.doctorProfile!.id,
      laboratoryId: labUser.labProfile!.id,
      testId: lipidTest.id,
      clinicalNotes: 'Check lipid profile for baseline cardiovascular risk evaluation before statin titration.',
      status: LabOrderStatus.COMPLETED,
      orderedAt: new Date('2026-10-26T08:00:00Z'),
      sampleCollectedAt: new Date('2026-10-26T09:15:00Z'),
      completedAt: new Date('2026-10-26T16:30:00Z'),
    },
  });

  const reportCode = 'LBR-2026-339102';
  const reportCanonical = {
    reportCode,
    orderCode: labOrderCode,
    labName: 'Metropolis Diagnostic Center',
    patient: patient1User.fullName,
    test: 'Lipid Profile Comprehensive',
    results: [
      { parameter: 'Total Cholesterol', value: '238.4', unit: 'mg/dL', ref: '< 200.0', flag: 'HIGH' },
      { parameter: 'Triglycerides', value: '185.0', unit: 'mg/dL', ref: '< 150.0', flag: 'HIGH' },
      { parameter: 'HDL Cholesterol', value: '42.1', unit: 'mg/dL', ref: '> 40.0', flag: 'NORMAL' },
      { parameter: 'LDL Cholesterol', value: '159.3', unit: 'mg/dL', ref: '< 100.0', flag: 'HIGH' },
      { parameter: 'VLDL Cholesterol', value: '37.0', unit: 'mg/dL', ref: '< 30.0', flag: 'HIGH' },
    ],
    verifiedBy: 'Dr. Sunita Rao, MD (Pathology)',
  };
  const reportDocHash = calculateSHA256(JSON.stringify(reportCanonical));
  const reportQrCode = await QRCode.toDataURL(JSON.stringify({ report: reportCode, hash: reportDocHash, ver: 'https://healthcare.chain/verify?report=' + reportCode }));

  const labReport = await prisma.labReport.create({
    data: {
      reportCode,
      labOrderId: labOrder.id,
      laboratoryId: labUser.labProfile!.id,
      reportDate: new Date('2026-10-26T16:30:00Z'),
      overallRemark: 'Hypercholesterolemia with elevated LDL and moderate hypertriglyceridemia. Clinical correlation advised.',
      documentHash: reportDocHash,
      qrCodeUrl: reportQrCode,
      blockchainTxId: '0x' + crypto.randomBytes(32).toString('hex'),
      isBlockchainVerified: true,
      results: {
        create: [
          { parameterName: 'Total Cholesterol', measuredValue: '238.4', unit: 'mg/dL', referenceRange: '< 200.0', isAbnormal: true, flag: 'HIGH' },
          { parameterName: 'Triglycerides', measuredValue: '185.0', unit: 'mg/dL', referenceRange: '< 150.0', isAbnormal: true, flag: 'HIGH' },
          { parameterName: 'HDL Cholesterol', measuredValue: '42.1', unit: 'mg/dL', referenceRange: '> 40.0', isAbnormal: false, flag: 'NORMAL' },
          { parameterName: 'LDL Cholesterol', measuredValue: '159.3', unit: 'mg/dL', referenceRange: '< 100.0', isAbnormal: true, flag: 'HIGH' },
          { parameterName: 'VLDL Cholesterol', measuredValue: '37.0', unit: 'mg/dL', referenceRange: '< 30.0', isAbnormal: true, flag: 'HIGH' },
        ],
      },
    },
  });

  await prisma.blockchainTransaction.create({
    data: {
      txHash: labReport.blockchainTxId!,
      functionName: 'RegisterLabReport',
      entityType: 'LAB_REPORT',
      entityId: labReport.id,
      documentHash: reportDocHash,
      status: 'COMMITTED',
      payloadJson: JSON.stringify(reportCanonical),
    },
  });
  console.log(`✓ Verifiable Lab Report created: ${reportCode} [SHA256: ${reportDocHash}]`);

  // 13. AUDIT ACCESS LOG (Doctor viewed records)
  await prisma.accessAuditLog.create({
    data: {
      userId: doctor1User.id,
      userRole: UserRole.DOCTOR,
      patientId: patient1User.patientProfile!.id,
      resourceType: 'CONSULTATION',
      resourceId: consultation.id,
      action: 'VIEW',
      ipAddress: '192.168.1.104',
      userAgent: 'DoctorPortal/NextJS (Chrome 128)',
      blockchainTxId: '0x' + crypto.randomBytes(32).toString('hex'),
    },
  });

  // 14. SAMPLE MEDICINE ORDER WITH GENERIC SUBSTITUTION
  const sampleOrder = await prisma.medicineOrder.create({
    data: {
      orderCode: 'MED-2026-9041',
      patientId: patient1User.patientProfile!.id,
      pharmacyId: pharmacyUser.pharmacyProfile!.id,
      prescriptionId: prescription.id,
      orderType: 'HOME_DELIVERY',
      deliveryAddress: patient1User.patientProfile!.address,
      status: 'CONFIRMED',
      totalAmount: 1140.0,
      savingsAmount: 426.0,
      paymentStatus: 'PAID',
      deliveryPersonName: 'Vikram Rajput',
      deliveryPersonContact: '+91-9871092831',
      estimatedDeliveryTime: 'Today, 04:30 PM',
      items: {
        create: [
          {
            medicineId: med4Generic.id,
            medicineName: 'Generic Amoxycillin & Pot. Clavulanate 625mg',
            genericName: 'Amoxicillin and Potassium Clavulanate',
            quantity: 10,
            unitPrice: 62.0,
            totalPrice: 620.0,
            isGenericSubstituted: true,
          },
          {
            medicineId: med5Generic.id,
            medicineName: 'Generic Atorvastatin 20mg Tablet',
            genericName: 'Atorvastatin Calcium',
            quantity: 30,
            unitPrice: 38.0,
            totalPrice: 1140.0,
            isGenericSubstituted: true,
          },
        ],
      },
    },
  });
  console.log('✓ Prescription-linked medicine order created with generic savings (₹426 saved)');

  // 15. SAMPLE NOTIFICATIONS ACROSS ROLES
  await prisma.notification.createMany({
    data: [
      {
        userId: patient1User.id,
        patientId: patient1User.patientProfile!.id,
        title: 'Prescription Ready for Ordering',
        message: 'Dr. Ananya Sharma has issued prescription RX-2026-904128. Generic alternatives are available to save on medicine costs.',
        type: 'PRESCRIPTION',
        link: '/patient',
      },
      {
        userId: patient1User.id,
        patientId: patient1User.patientProfile!.id,
        title: 'Lab Report Finalized on Blockchain',
        message: 'Your Lipid Profile Comprehensive report is verified and ready to view. Blockchain Tx committed.',
        type: 'LAB_REPORT',
        link: '/patient',
      },
      {
        userId: doctor1User.id,
        title: 'New Consultation Request',
        message: 'Rahul Sharma booked a cardiology review consultation for tomorrow.',
        type: 'APPOINTMENT',
        link: '/doctor',
      },
      {
        userId: pharmacyUser.id,
        title: 'New Prescription Order',
        message: 'Medicine order MED-2026-9041 received from Rahul Sharma for home delivery.',
        type: 'MEDICINE_ORDER',
        link: '/pharmacy',
      },
    ],
  });
  console.log('✓ In-app notifications populated across stakeholders');

  console.log('--- Database Seeding Completed Successfully! ---');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
