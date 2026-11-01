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

    await this.prisma.doctorProfile.update({
      where: { id: doctorId },
      data: { totalConsultationsCount: { increment: 1 } },
    });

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
   * Get all appointments for a doctor
   */
  async getDoctorAppointments(doctorId: string) {
    return this.prisma.appointment.findMany({
      where: { doctorId },
      include: {
        patient: {
          include: {
            user: { select: { fullName: true, mobileNumber: true, email: true } },
          },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  /**
   * Accept, reject, or complete appointment
   */
  async updateAppointmentStatus(
    doctorId: string,
    appointmentId: string,
    status: 'CONFIRMED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED',
    doctorNotes?: string,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
    });

    if (!appointment || appointment.doctorId !== doctorId) {
      throw new NotFoundException('Appointment not found for this clinician.');
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        doctorNotes: doctorNotes || appointment.doctorNotes,
      },
    });

    // Notify Patient
    await this.prisma.notification.create({
      data: {
        userId: appointment.patient.userId,
        patientId: appointment.patient.id,
        title: `Appointment ${status}`,
        message: `Dr. ${appointment.doctor.user.fullName} has marked your appointment as ${status}.${
          doctorNotes ? ` Notes: ${doctorNotes}` : ''
        }`,
        type: 'APPOINTMENT',
        link: '/patient',
      },
    });

    return updated;
  }

  /**
   * Update doctor practice settings, consultation fees, and emergency availability
   */
  async updateDoctorSettings(
    doctorId: string,
    dto: {
      consultationFee?: number;
      isOnlineAvailable?: boolean;
      isOfflineAvailable?: boolean;
      isEmergencyAvailable?: boolean;
      availableDays?: string;
      availableTimeSlots?: string;
      city?: string;
    },
  ) {
    return this.prisma.doctorProfile.update({
      where: { id: doctorId },
      data: {
        ...(dto.consultationFee !== undefined && { consultationFee: dto.consultationFee }),
        ...(dto.isOnlineAvailable !== undefined && { isOnlineAvailable: dto.isOnlineAvailable }),
        ...(dto.isOfflineAvailable !== undefined && { isOfflineAvailable: dto.isOfflineAvailable }),
        ...(dto.isEmergencyAvailable !== undefined && { isEmergencyAvailable: dto.isEmergencyAvailable }),
        ...(dto.availableDays && { availableDays: dto.availableDays }),
        ...(dto.availableTimeSlots && { availableTimeSlots: dto.availableTimeSlots }),
        ...(dto.city && { city: dto.city }),
      },
    });
  }

  /**
   * Doctor Dashboard Statistics
   */
  async getDashboardStats(doctorId: string) {
    const [
      totalConsultations,
      totalPrescriptions,
      totalLabOrders,
      activePatients,
      pendingAppointmentsCount,
      confirmedAppointments,
    ] = await Promise.all([
      this.prisma.consultation.count({ where: { doctorId } }),
      this.prisma.prescription.count({ where: { doctorId } }),
      this.prisma.labOrder.count({ where: { doctorId } }),
      this.prisma.consent.count({ where: { doctorId, status: 'ACTIVE' } }),
      this.prisma.appointment.count({ where: { doctorId, status: 'SCHEDULED' } }),
      this.prisma.appointment.findMany({
        where: { doctorId, status: 'CONFIRMED' },
        select: { consultationFee: true },
      }),
    ]);

    const totalEarnings = confirmedAppointments.reduce((sum, a) => sum + Number(a.consultationFee), 0);

    const recentConsultations = await this.prisma.consultation.findMany({
      where: { doctorId },
      include: { patient: { include: { user: true } } },
      orderBy: { consultationDate: 'desc' },
      take: 5,
    });

    const doctorProfile = await this.prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      select: {
        isEmergencyAvailable: true,
        isOnlineAvailable: true,
        isOfflineAvailable: true,
        consultationFee: true,
        availableDays: true,
        availableTimeSlots: true,
        city: true,
      },
    });

    return {
      totalConsultations,
      totalPrescriptions,
      totalLabOrders,
      activePatients,
      pendingAppointmentsCount,
      totalEarnings,
      recentConsultations,
      settings: doctorProfile,
    };
  }
}
