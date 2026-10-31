import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { ConsentScopeType, ConsentStatus, UserRole } from '@prisma/client';

@Injectable()
export class ConsentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
  ) {}

  /**
   * Grants consent from a patient to a doctor
   */
  async grantConsent(
    patientUserId: string,
    dto: {
      doctorId: string; // DoctorProfile ID
      scope: ConsentScopeType;
      durationDays: number;
    },
  ) {
    const patientProfile = await this.prisma.patientProfile.findUnique({
      where: { userId: patientUserId },
    });
    if (!patientProfile) {
      throw new NotFoundException('Patient profile not found');
    }

    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { id: dto.doctorId },
      include: { user: true },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }

    const validFrom = new Date();
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + (dto.durationDays || 30));

    const consent = await this.prisma.consent.create({
      data: {
        patientId: patientProfile.id,
        doctorId: doctor.id,
        scope: dto.scope,
        validFrom,
        validUntil,
        status: ConsentStatus.ACTIVE,
      },
    });

    // Record on Hyperledger Fabric
    const patientHash = this.blockchain.getPatientHash(patientProfile.id);
    const { txHash } = await this.blockchain.recordConsentEvent(
      consent.id,
      patientHash,
      doctor.id,
      dto.scope,
      validUntil.toISOString(),
    );

    // Update with blockchain tx
    const updated = await this.prisma.consent.update({
      where: { id: consent.id },
      data: { blockchainTxId: txHash },
      include: { doctor: { include: { user: true } } },
    });

    // Audit log
    await this.prisma.accessAuditLog.create({
      data: {
        userId: patientUserId,
        userRole: UserRole.PATIENT,
        patientId: patientProfile.id,
        resourceType: 'CONSENT',
        resourceId: consent.id,
        action: 'CONSENT_GRANT',
        blockchainTxId: txHash,
      },
    });

    return updated;
  }

  /**
   * Revokes an existing consent
   */
  async revokeConsent(patientUserId: string, consentId: string) {
    const patientProfile = await this.prisma.patientProfile.findUnique({
      where: { userId: patientUserId },
    });

    const consent = await this.prisma.consent.findUnique({
      where: { id: consentId },
    });
    if (!consent || consent.patientId !== patientProfile?.id) {
      throw new NotFoundException('Consent record not found or unauthorized');
    }

    const { txHash } = await this.blockchain.revokeConsent(consentId);

    const updated = await this.prisma.consent.update({
      where: { id: consentId },
      data: {
        status: ConsentStatus.REVOKED,
        revokedAt: new Date(),
        blockchainTxId: txHash,
      },
    });

    await this.prisma.accessAuditLog.create({
      data: {
        userId: patientUserId,
        userRole: UserRole.PATIENT,
        patientId: patientProfile.id,
        resourceType: 'CONSENT',
        resourceId: consent.id,
        action: 'CONSENT_REVOKE',
        blockchainTxId: txHash,
      },
    });

    return updated;
  }

  /**
   * Verifies if a doctor has active consent to access a patient's records
   */
  async checkDoctorAccess(
    doctorId: string,
    patientId: string,
    requestedScope: 'PRESCRIPTIONS' | 'LABS' | 'CONSULTATIONS' | 'ALL',
  ): Promise<boolean> {
    const now = new Date();
    const consent = await this.prisma.consent.findFirst({
      where: {
        doctorId,
        patientId,
        status: ConsentStatus.ACTIVE,
        validUntil: { gte: now },
      },
    });

    if (!consent) {
      return false;
    }

    if (consent.scope === ConsentScopeType.ALL) {
      return true;
    }

    if (requestedScope === 'PRESCRIPTIONS' && consent.scope === ConsentScopeType.PRESCRIPTIONS_ONLY) {
      return true;
    }
    if (requestedScope === 'LABS' && consent.scope === ConsentScopeType.LABS_ONLY) {
      return true;
    }
    if (requestedScope === 'CONSULTATIONS' && consent.scope === ConsentScopeType.CONSULTATIONS_ONLY) {
      return true;
    }

    return false;
  }

  /**
   * Enforces doctor access or throws 403 Forbidden
   */
  async enforceDoctorAccess(
    doctorId: string,
    patientId: string,
    requestedScope: 'PRESCRIPTIONS' | 'LABS' | 'CONSULTATIONS' | 'ALL',
    doctorIdUserId: string,
  ) {
    const isPermitted = await this.checkDoctorAccess(doctorId, patientId, requestedScope);
    if (!isPermitted) {
      throw new ForbiddenException(
        `Access Denied: Patient has not granted active consent for ${requestedScope} to this doctor`,
      );
    }

    // Log the authorized access event to database and blockchain
    const patientHash = this.blockchain.getPatientHash(patientId);
    const { txHash } = await this.blockchain.recordAccessEvent(
      patientId,
      doctorId,
      patientHash,
      `Clinical Record Access (${requestedScope})`,
    );

    await this.prisma.accessAuditLog.create({
      data: {
        userId: doctorIdUserId,
        userRole: UserRole.DOCTOR,
        patientId,
        resourceType: requestedScope,
        resourceId: patientId,
        action: 'VIEW',
        blockchainTxId: txHash,
      },
    });
  }

  /**
   * Retrieves all consents for a patient (Active, Expired, Revoked)
   */
  async getPatientConsents(patientUserId: string) {
    const patientProfile = await this.prisma.patientProfile.findUnique({
      where: { userId: patientUserId },
    });
    if (!patientProfile) {
      throw new NotFoundException('Patient profile not found');
    }

    return this.prisma.consent.findMany({
      where: { patientId: patientProfile.id },
      include: {
        doctor: {
          include: {
            user: { select: { fullName: true, email: true, mobileNumber: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Retrieves access audit trail for a patient's records
   */
  async getPatientAccessAudit(patientUserId: string) {
    const patientProfile = await this.prisma.patientProfile.findUnique({
      where: { userId: patientUserId },
    });
    if (!patientProfile) {
      throw new NotFoundException('Patient profile not found');
    }

    return this.prisma.accessAuditLog.findMany({
      where: { patientId: patientProfile.id },
      include: {
        user: { select: { fullName: true, role: true, email: true } },
      },
      orderBy: { timestamp: 'desc' },
      take: 100,
    });
  }
}
