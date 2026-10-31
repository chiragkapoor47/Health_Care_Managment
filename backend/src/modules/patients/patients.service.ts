import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves complete patient dashboard data & health record timeline
   */
  async getPatientDashboard(userId: string) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId },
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
        appointments: {
          include: { doctor: { include: { user: true } } },
          orderBy: { scheduledDate: 'desc' },
        },
        consents: {
          include: { doctor: { include: { user: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!patient) throw new NotFoundException('Patient profile not found');
    return patient;
  }

  /**
   * List verified doctors for patient appointment booking & consent granting
   */
  async getAvailableDoctors() {
    return this.prisma.doctorProfile.findMany({
      where: { approvalStatus: 'APPROVED' },
      include: {
        user: { select: { fullName: true, email: true, mobileNumber: true } },
      },
    });
  }

  /**
   * Book an appointment
   */
  async bookAppointment(
    userId: string,
    dto: { doctorId: string; scheduledDate: string; slotTime: string; reason?: string },
  ) {
    const patient = await this.prisma.patientProfile.findUnique({ where: { userId } });
    if (!patient) throw new NotFoundException('Patient profile not found');

    return this.prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: dto.doctorId,
        scheduledDate: new Date(dto.scheduledDate),
        slotTime: dto.slotTime,
        reason: dto.reason,
        status: 'SCHEDULED',
      },
      include: { doctor: { include: { user: true } } },
    });
  }
}
