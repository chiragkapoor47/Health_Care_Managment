import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import * as QRCode from 'qrcode';
import { PrescriptionStatus } from '@prisma/client';

export interface CreatePrescriptionDto {
  patientId: string; // PatientProfile ID
  diagnosis: string;
  instructions?: string;
  followUpDate?: string;
  items: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    route?: string;
    specialNotes?: string;
    totalQuantity: number;
  }>;
}

@Injectable()
export class PrescriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly crypto: CryptoService,
  ) {}

  /**
   * Generates a new cryptographically anchored electronic prescription
   */
  async createPrescription(doctorId: string, dto: CreatePrescriptionDto) {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: { user: true },
    });
    if (!doctor) throw new NotFoundException('Doctor profile not found');

    const patient = await this.prisma.patientProfile.findUnique({
      where: { id: dto.patientId },
      include: { user: true },
    });
    if (!patient) throw new NotFoundException('Patient profile not found');

    const prescriptionCode = `RX-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    // Prepare canonical representation for SHA-256 hashing
    const canonicalPayload = {
      prescriptionCode,
      doctorId: doctor.id,
      doctorName: doctor.user.fullName,
      medicalRegNo: doctor.medicalRegNo,
      patientId: patient.id,
      patientName: patient.user.fullName,
      patientIdCode: patient.patientIdCode,
      diagnosis: dto.diagnosis,
      instructions: dto.instructions || '',
      items: dto.items.map((i) => ({
        medicineName: i.medicineName,
        dosage: i.dosage,
        frequency: i.frequency,
        durationDays: i.durationDays,
        totalQuantity: i.totalQuantity,
      })),
      createdAt: new Date().toISOString(),
    };

    const documentHash = this.crypto.calculateObjectHash(canonicalPayload);

    // Generate QR code encoding prescription code and verification hash
    const qrPayload = JSON.stringify({
      rx: prescriptionCode,
      hash: documentHash,
      doc: doctor.user.fullName,
      pat: patient.patientIdCode,
      ver: 'https://healthcare.chain/verify?rx=' + prescriptionCode,
    });
    const qrCodeUrl = await QRCode.toDataURL(qrPayload);

    // Create prescription in database
    const prescription = await this.prisma.prescription.create({
      data: {
        prescriptionCode,
        patientId: patient.id,
        doctorId: doctor.id,
        diagnosis: dto.diagnosis,
        instructions: dto.instructions,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        qrCodeUrl,
        documentHash,
        status: PrescriptionStatus.ACTIVE,
        items: {
          create: dto.items.map((item) => ({
            medicineName: item.medicineName,
            dosage: item.dosage,
            frequency: item.frequency,
            durationDays: item.durationDays,
            route: item.route || 'Oral',
            specialNotes: item.specialNotes,
            totalQuantity: item.totalQuantity,
            dispensedQuantity: 0,
          })),
        },
      },
      include: {
        items: true,
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
      },
    });

    // Anchor on Hyperledger Fabric
    const patientHash = this.blockchain.getPatientHash(patient.id);
    const { txHash } = await this.blockchain.registerPrescription(
      prescription.id,
      patientHash,
      documentHash,
      doctor.id,
      { prescriptionCode, doctorName: doctor.user.fullName },
    );

    // Update with confirmed transaction ID
    const updated = await this.prisma.prescription.update({
      where: { id: prescription.id },
      data: {
        blockchainTxId: txHash,
        isBlockchainVerified: true,
      },
      include: {
        items: true,
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
      },
    });

    return updated;
  }

  /**
   * Verifies prescription integrity against Hyperledger Fabric
   */
  async verifyPrescription(prescriptionCode: string, testTamperedHash?: string) {
    const rx = await this.prisma.prescription.findUnique({
      where: { prescriptionCode },
      include: {
        items: true,
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
        dispensingRecords: {
          include: { items: { include: { batch: { include: { medicine: true } } } } },
        },
      },
    });

    if (!rx) {
      return {
        isVerified: false,
        status: 'NOT_FOUND',
        message: 'Prescription does not exist in platform registry.',
      };
    }

    const hashToVerify = testTamperedHash || rx.documentHash;
    const blockchainVerification = await this.blockchain.verifyPrescription(rx.id, hashToVerify);

    return {
      prescriptionCode: rx.prescriptionCode,
      prescriptionId: rx.id,
      doctorName: rx.doctor.user.fullName,
      doctorRegNo: rx.doctor.medicalRegNo,
      hospital: rx.doctor.hospitalClinicName,
      patientName: rx.patient.user.fullName,
      patientIdCode: rx.patient.patientIdCode,
      prescribedDate: rx.prescriptionDate,
      diagnosis: rx.diagnosis,
      status: rx.status,
      items: rx.items,
      documentHash: rx.documentHash,
      onChainHash: blockchainVerification.onChainHash,
      blockchainTxId: rx.blockchainTxId,
      verificationResult: blockchainVerification.status, // VERIFIED, MISMATCH, REVOKED, NOT_FOUND
      isAuthentic: blockchainVerification.status === 'VERIFIED',
      dispensingRecords: rx.dispensingRecords,
    };
  }

  /**
   * Get prescription by ID
   */
  async getById(id: string) {
    return this.prisma.prescription.findUnique({
      where: { id },
      include: {
        items: true,
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
        dispensingRecords: true,
      },
    });
  }
}
