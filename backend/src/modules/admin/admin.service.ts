import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { ApprovalStatus, UserRole } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
  ) {}

  /**
   * Platform Overview Statistics across all 5 Healthcare Stakeholders
   */
  async getPlatformStats() {
    const [
      totalUsers,
      totalPatients,
      totalDoctors,
      totalLabs,
      totalPharmacies,
      pendingDoctors,
      pendingLabs,
      pendingPharmacies,
      totalPrescriptions,
      totalLabOrders,
      totalAppointments,
      totalMedicineOrders,
      totalBlockchainTx,
      medicineOrders,
      appointments,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.patientProfile.count(),
      this.prisma.doctorProfile.count({ where: { approvalStatus: ApprovalStatus.APPROVED } }),
      this.prisma.laboratoryProfile.count({ where: { approvalStatus: ApprovalStatus.APPROVED } }),
      this.prisma.pharmacyProfile.count({ where: { approvalStatus: ApprovalStatus.APPROVED } }),
      this.prisma.doctorProfile.count({ where: { approvalStatus: ApprovalStatus.PENDING } }),
      this.prisma.laboratoryProfile.count({ where: { approvalStatus: ApprovalStatus.PENDING } }),
      this.prisma.pharmacyProfile.count({ where: { approvalStatus: ApprovalStatus.PENDING } }),
      this.prisma.prescription.count(),
      this.prisma.labOrder.count(),
      this.prisma.appointment.count(),
      this.prisma.medicineOrder.count(),
      this.prisma.blockchainTransaction.count(),
      this.prisma.medicineOrder.findMany({ select: { totalAmount: true } }),
      this.prisma.appointment.findMany({ select: { consultationFee: true } }),
    ]);

    const totalPharmacyRevenue = medicineOrders.reduce((acc, o) => acc + Number(o.totalAmount), 0);
    const totalConsultationRevenue = appointments.reduce((acc, a) => acc + Number(a.consultationFee), 0);
    const totalPlatformRevenue = totalPharmacyRevenue + totalConsultationRevenue;

    return {
      totalUsers,
      totalPatients,
      totalDoctors,
      totalLabs,
      totalPharmacies,
      pendingApprovals: {
        doctors: pendingDoctors,
        labs: pendingLabs,
        pharmacies: pendingPharmacies,
        total: pendingDoctors + pendingLabs + pendingPharmacies,
      },
      totalPrescriptions,
      totalLabOrders,
      totalAppointments,
      totalMedicineOrders,
      totalPlatformRevenue,
      totalBlockchainTx,
    };
  }

  /**
   * Pending verification requests across Doctors, Labs, and Pharmacies
   */
  async getPendingApprovals() {
    const [doctors, labs, pharmacies] = await Promise.all([
      this.prisma.doctorProfile.findMany({
        where: { approvalStatus: ApprovalStatus.PENDING },
        include: { user: true },
      }),
      this.prisma.laboratoryProfile.findMany({
        where: { approvalStatus: ApprovalStatus.PENDING },
        include: { user: true },
      }),
      this.prisma.pharmacyProfile.findMany({
        where: { approvalStatus: ApprovalStatus.PENDING },
        include: { user: true },
      }),
    ]);

    return { doctors, labs, pharmacies };
  }

  /**
   * Approve or reject a stakeholder profile
   */
  async updateApprovalStatus(
    stakeholderType: 'DOCTOR' | 'LAB' | 'PHARMACY',
    profileId: string,
    status: ApprovalStatus,
  ) {
    if (stakeholderType === 'DOCTOR') {
      const doc = await this.prisma.doctorProfile.update({
        where: { id: profileId },
        data: { approvalStatus: status, verifiedAt: status === 'APPROVED' ? new Date() : null },
        include: { user: true },
      });
      await this.prisma.user.update({
        where: { id: doc.userId },
        data: { isVerified: status === 'APPROVED' },
      });
      return doc;
    }

    if (stakeholderType === 'LAB') {
      const lab = await this.prisma.laboratoryProfile.update({
        where: { id: profileId },
        data: { approvalStatus: status, verifiedAt: status === 'APPROVED' ? new Date() : null },
        include: { user: true },
      });
      await this.prisma.user.update({
        where: { id: lab.userId },
        data: { isVerified: status === 'APPROVED' },
      });
      return lab;
    }

    if (stakeholderType === 'PHARMACY') {
      const pharm = await this.prisma.pharmacyProfile.update({
        where: { id: profileId },
        data: { approvalStatus: status, verifiedAt: status === 'APPROVED' ? new Date() : null },
        include: { user: true },
      });
      await this.prisma.user.update({
        where: { id: pharm.userId },
        data: { isVerified: status === 'APPROVED' },
      });
      return pharm;
    }

    throw new NotFoundException('Invalid stakeholder type');
  }

  /**
   * Centralized appointment monitoring across all clinicians
   */
  async getAllAppointments() {
    return this.prisma.appointment.findMany({
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
      orderBy: { scheduledDate: 'desc' },
      take: 50,
    });
  }

  /**
   * Centralized lab orders monitoring across all diagnostic facilities
   */
  async getAllLabOrders() {
    return this.prisma.labOrder.findMany({
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        laboratory: true,
        test: true,
      },
      orderBy: { orderedAt: 'desc' },
      take: 50,
    });
  }

  /**
   * Centralized medicine orders monitoring across all pharmacies
   */
  async getAllMedicineOrders() {
    return this.prisma.medicineOrder.findMany({
      include: {
        patient: { include: { user: true } },
        pharmacy: true,
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  /**
   * Explore on-chain transactions directly from the ledger
   */
  async getBlockchainTransactions() {
    return this.blockchain.getTransactionHistory();
  }

  /**
   * System-wide access audit logs
   */
  async getAuditLogs() {
    return this.prisma.accessAuditLog.findMany({
      include: {
        user: { select: { fullName: true, role: true, email: true } },
      },
      orderBy: { timestamp: 'desc' },
      take: 100,
    });
  }

  /**
   * All registered users with role-specific profile IDs
   */
  async getAllUsers() {
    return this.prisma.user.findMany({
      include: {
        patientProfile: true,
        doctorProfile: true,
        labProfile: true,
        pharmacyProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
