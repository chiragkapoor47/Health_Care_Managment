import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import * as QRCode from 'qrcode';
import { LabOrderStatus } from '@prisma/client';

@Injectable()
export class LabService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly crypto: CryptoService,
  ) {}

  /**
   * Get all tests in catalog for a lab or all labs
   */
  async getTestCatalog(labId?: string) {
    const where = labId ? { laboratoryId: labId } : {};
    return this.prisma.labTest.findMany({
      where,
      include: { laboratory: true },
    });
  }

  /**
   * Add test to lab catalog
   */
  async addTestToCatalog(labId: string, dto: any) {
    return this.prisma.labTest.create({
      data: {
        laboratoryId: labId,
        testName: dto.testName,
        testCode: dto.testCode,
        category: dto.category,
        description: dto.description,
        price: dto.price,
        sampleType: dto.sampleType,
        preparationNotes: dto.preparationNotes,
        turnaroundHours: dto.turnaroundHours || 24,
      },
    });
  }

  /**
   * Doctor creates a new lab test order for a patient
   */
  async createOrder(
    doctorId: string,
    dto: {
      patientId: string;
      laboratoryId: string;
      testId: string;
      clinicalNotes?: string;
    },
  ) {
    const orderCode = `LBO-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    return this.prisma.labOrder.create({
      data: {
        orderCode,
        patientId: dto.patientId,
        doctorId,
        laboratoryId: dto.laboratoryId,
        testId: dto.testId,
        clinicalNotes: dto.clinicalNotes,
        status: LabOrderStatus.PENDING,
      },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        test: true,
        laboratory: true,
      },
    });
  }

  /**
   * Lab updates order status (e.g. ACCEPTED, SAMPLE_COLLECTED, PROCESSING, CANCELLED)
   */
  async updateOrderStatus(
    orderId: string,
    status: LabOrderStatus,
    rejectionReason?: string,
  ) {
    const data: any = { status };
    if (rejectionReason) data.rejectionReason = rejectionReason;
    if (status === LabOrderStatus.SAMPLE_COLLECTED) {
      data.sampleCollectedAt = new Date();
    }
    if (status === LabOrderStatus.COMPLETED) {
      data.completedAt = new Date();
    }

    return this.prisma.labOrder.update({
      where: { id: orderId },
      data,
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        test: true,
      },
    });
  }

  /**
   * Finalizes a lab report, computes canonical SHA-256, generates QR code, and registers on Hyperledger Fabric
   */
  async finalizeLabReport(
    orderId: string,
    labId: string,
    dto: {
      overallRemark?: string;
      results: Array<{
        parameterName: string;
        measuredValue: string;
        unit: string;
        referenceRange: string;
        isAbnormal?: boolean;
        flag?: string;
      }>;
    },
  ) {
    const order = await this.prisma.labOrder.findUnique({
      where: { id: orderId },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        test: true,
        laboratory: { include: { user: true } },
      },
    });

    if (!order) throw new NotFoundException('Lab order not found');

    const reportCode = `LBR-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    // Prepare canonical document for deterministic SHA-256 calculation
    const canonicalReport = {
      reportCode,
      orderCode: order.orderCode,
      labName: order.laboratory.labName,
      labLicense: order.laboratory.licenseNumber,
      patientIdCode: order.patient.patientIdCode,
      patientName: order.patient.user.fullName,
      doctorName: order.doctor.user.fullName,
      testName: order.test.testName,
      sampleType: order.test.sampleType,
      results: dto.results.map((r) => ({
        parameterName: r.parameterName,
        measuredValue: r.measuredValue,
        unit: r.unit,
        referenceRange: r.referenceRange,
        isAbnormal: r.isAbnormal || false,
        flag: r.flag || 'NORMAL',
      })),
      overallRemark: dto.overallRemark || 'Clinically verified',
      reportDate: new Date().toISOString(),
    };

    const documentHash = this.crypto.calculateObjectHash(canonicalReport);

    // Generate verification QR code
    const qrPayload = JSON.stringify({
      reportCode,
      hash: documentHash,
      lab: order.laboratory.labName,
      pat: order.patient.patientIdCode,
      status: 'FINALIZED',
    });
    const qrCodeUrl = await QRCode.toDataURL(qrPayload);

    // Save report and results in PostgreSQL
    const report = await this.prisma.labReport.create({
      data: {
        reportCode,
        labOrderId: order.id,
        laboratoryId: labId,
        overallRemark: dto.overallRemark,
        documentHash,
        qrCodeUrl,
        results: {
          create: dto.results.map((r) => ({
            parameterName: r.parameterName,
            measuredValue: r.measuredValue,
            unit: r.unit,
            referenceRange: r.referenceRange,
            isAbnormal: r.isAbnormal || false,
            flag: r.flag || 'NORMAL',
          })),
        },
      },
      include: { results: true },
    });

    // Mark order as completed
    await this.prisma.labOrder.update({
      where: { id: order.id },
      data: { status: LabOrderStatus.COMPLETED, completedAt: new Date() },
    });

    // Anchor on Hyperledger Fabric
    const patientHash = this.blockchain.getPatientHash(order.patient.id);
    const { txHash } = await this.blockchain.registerLabReport(
      report.id,
      patientHash,
      documentHash,
      labId,
      { reportCode, testName: order.test.testName },
    );

    const updated = await this.prisma.labReport.update({
      where: { id: report.id },
      data: {
        blockchainTxId: txHash,
        isBlockchainVerified: true,
      },
      include: {
        results: true,
        laboratory: true,
        labOrder: {
          include: {
            patient: { include: { user: true } },
            doctor: { include: { user: true } },
            test: true,
          },
        },
      },
    });

    // Notify patient
    await this.prisma.notification.create({
      data: {
        userId: order.patient.userId,
        patientId: order.patient.id,
        title: 'Diagnostic Report Ready',
        message: `Your verified report for ${order.test.testName} from ${order.laboratory.labName} is finalized and anchored on blockchain (Code: ${reportCode}).`,
        type: 'LAB_REPORT',
        link: '/patient',
      },
    });

    return updated;
  }

  /**
   * Verifies authenticity of a laboratory report against blockchain
   */
  async verifyLabReport(reportCode: string, testTamperedHash?: string) {
    const report = await this.prisma.labReport.findUnique({
      where: { reportCode },
      include: {
        results: true,
        laboratory: true,
        labOrder: {
          include: {
            patient: { include: { user: true } },
            doctor: { include: { user: true } },
            test: true,
          },
        },
      },
    });

    if (!report) {
      return {
        isVerified: false,
        status: 'NOT_FOUND',
        message: 'Laboratory report not found in registry',
      };
    }

    const hashToVerify = testTamperedHash || report.documentHash;
    const blockchainVerification = await this.blockchain.verifyLabReport(report.id, hashToVerify);

    return {
      reportCode: report.reportCode,
      reportId: report.id,
      labName: report.laboratory.labName,
      accreditation: report.laboratory.accreditation,
      patientName: report.labOrder.patient.user.fullName,
      patientIdCode: report.labOrder.patient.patientIdCode,
      doctorName: report.labOrder.doctor.user.fullName,
      testName: report.labOrder.test.testName,
      sampleType: report.labOrder.test.sampleType,
      reportDate: report.reportDate,
      results: report.results,
      overallRemark: report.overallRemark,
      documentHash: report.documentHash,
      onChainHash: blockchainVerification.onChainHash,
      blockchainTxId: report.blockchainTxId,
      verificationResult: blockchainVerification.status,
      isAuthentic: blockchainVerification.status === 'VERIFIED',
    };
  }

  /**
   * Get orders assigned to a specific laboratory
   */
  async getLabOrders(labId: string) {
    return this.prisma.labOrder.findMany({
      where: { laboratoryId: labId },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        test: true,
        report: { include: { results: true } },
      },
      orderBy: { orderedAt: 'desc' },
    });
  }

  /**
   * Update laboratory parameters (home collection availability, fee, operating hours)
   */
  async updateLabSettings(
    labId: string,
    dto: {
      homeCollectionAvailable?: boolean;
      homeCollectionFee?: number;
      operatingHours?: string;
      city?: string;
    },
  ) {
    return this.prisma.laboratoryProfile.update({
      where: { id: labId },
      data: {
        ...(dto.homeCollectionAvailable !== undefined && { homeCollectionAvailable: dto.homeCollectionAvailable }),
        ...(dto.homeCollectionFee !== undefined && { homeCollectionFee: dto.homeCollectionFee }),
        ...(dto.operatingHours && { operatingHours: dto.operatingHours }),
        ...(dto.city && { city: dto.city }),
      },
    });
  }
}
