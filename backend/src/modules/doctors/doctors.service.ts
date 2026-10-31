import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConsentService } from '../consent/consent.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { CryptoService } from '../../common/crypto/crypto.service';

@Injectable()
export class DoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly consentService: ConsentService,
    private readonly blockchain: BlockchainService,
    private readonly crypto: CryptoService,
  ) {}

  /**
   * Search patients by patient ID code or mobile number
   */
  async searchPatients(query: string) {
    return this.prisma.patientProfile.findMany({
      where: {
        OR: [
          { patientIdCode: { contains: query, mode: 'insensitive' } },
          { user: { mobileNumber: { contains: query } } },
          { user: { fullName: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        user: { select: { fullName: true, mobileNumber: true, email: true } },
      },
      take: 10,
    });
  }

  /**
   * Retrieve patient medical profile (enforcing patient consent)
   */
  async getPatientMedicalHistory(doctorId: string, doctorUserId: string, patientId: string) {
    // Check consent
    await this.consentService.enforceDoctorAccess(doctorId, patientId, 'ALL', doctorUserId);

    const patient = await this.prisma.patientProfile.findUnique({
      where: { id: patientId },
      include: {
        user: { select: { fullName: true, email: true, mobileNumber: true } },
        allergies: true,
        consultations: {
          include: { doctor: { include: { user: true } } },
          orderBy: { consultationDate: 'desc' },
        },
        prescriptions: {
          include: {
            items: true,
            doctor: { include: { user: true } },
            dispensingRecords: true,
          },
          orderBy: { prescriptionDate: 'desc' },
        },
        labOrders: {
          include: {
            test: true,
            laboratory: true,
            report: { include: { results: true } },
          },
          orderBy: { orderedAt: 'desc' },
        },
      },
    });

    if (!patient) throw new NotFoundException('Patient record not found');
    return patient;
  }

  /**
   * Record a new consultation
   */
  async recordConsultation(
    doctorId: string,
    dto: {
      patientId: string;
      symptoms: string;
      clinicalNotes: string;
      diagnosisText: string;
      treatmentPlan: string;
      followUpDate?: string;
    },
  ) {
    const consultation = await this.prisma.consultation.create({
      data: {
        doctorId,
        patientId: dto.patientId,
        symptoms: dto.symptoms,
        clinicalNotes: dto.clinicalNotes,
        diagnosisText: dto.diagnosisText,
        treatmentPlan: dto.treatmentPlan,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        documentHash: this.crypto.calculateObjectHash(dto),
      },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
      },
    });

    // Anchor consultation metadata on blockchain
    const patientHash = this.blockchain.getPatientHash(dto.patientId);
    const { txHash } = await this.blockchain.registerMedicalRecord(
      consultation.id,
      'CONSULTATION',
      patientHash,
      consultation.documentHash,
      doctorId,
      { diagnosis: dto.diagnosisText },
    );

    return this.prisma.consultation.update({
      where: { id: consultation.id },
      data: { blockchainTxId: txHash },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
      },
    });
  }

  /**
   * Doctor Dashboard Statistics
   */
  async getDashboardStats(doctorId: string) {
    const [totalConsultations, totalPrescriptions, totalLabOrders, activePatients] = await Promise.all([
      this.prisma.consultation.count({ where: { doctorId } }),
      this.prisma.prescription.count({ where: { doctorId } }),
      this.prisma.labOrder.count({ where: { doctorId } }),
      this.prisma.consent.count({ where: { doctorId, status: 'ACTIVE' } }),
    ]);

    const recentConsultations = await this.prisma.consultation.findMany({
      where: { doctorId },
      include: { patient: { include: { user: true } } },
      orderBy: { consultationDate: 'desc' },
      take: 5,
    });

    return {
      totalConsultations,
      totalPrescriptions,
      totalLabOrders,
      activePatients,
      recentConsultations,
    };
  }
}
