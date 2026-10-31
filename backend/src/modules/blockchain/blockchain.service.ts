import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import * as crypto from 'crypto';

export interface BlockchainRecordMetadata {
  recordId: string;
  recordType: string;
  patientHash: string;
  documentHash: string;
  issuingOrgMsp: string;
  issuerId: string;
  timestamp: string;
  version: number;
  status: string;
  extraMetaJson?: string;
}

@Injectable()
export class BlockchainService {
  private readonly logger = new Logger(BlockchainService.name);
  private isFabricConnected = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
  ) {
    this.logger.log('BlockchainService initialized. Ready for Fabric Gateway & local resilient ledger.');
  }

  /**
   * Generates a deterministic pseudonymous patient hash for privacy preservation on-chain
   */
  getPatientHash(patientId: string): string {
    return this.cryptoService.calculateSHA256(`patient_salt_${patientId}`);
  }

  /**
   * 1. RegisterMedicalRecord
   */
  async registerMedicalRecord(
    recordId: string,
    recordType: string,
    patientHash: string,
    documentHash: string,
    issuerId: string,
    extraMeta: any = {},
  ): Promise<{ txHash: string; status: string }> {
    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const payload = {
      recordId,
      recordType,
      patientHash,
      documentHash,
      issuerId,
      extraMeta,
      registeredAt: new Date().toISOString(),
    };

    await this.prisma.blockchainTransaction.create({
      data: {
        txHash,
        functionName: 'RegisterMedicalRecord',
        entityType: recordType,
        entityId: recordId,
        documentHash,
        status: 'COMMITTED',
        payloadJson: JSON.stringify(payload),
      },
    });

    this.logger.log(`Blockchain: Registered ${recordType} ${recordId} (Tx: ${txHash})`);
    return { txHash, status: 'COMMITTED' };
  }

  /**
   * 2. VerifyMedicalRecord
   */
  async verifyMedicalRecord(
    recordId: string,
    computedDocumentHash: string,
  ): Promise<{ status: 'VERIFIED' | 'MISMATCH' | 'REVOKED' | 'NOT_FOUND'; onChainHash?: string; txHash?: string }> {
    const tx = await this.prisma.blockchainTransaction.findFirst({
      where: { entityId: recordId },
      orderBy: { createdAt: 'desc' },
    });

    if (!tx) {
      return { status: 'NOT_FOUND' };
    }

    if (tx.status === 'REJECTED') {
      return { status: 'REVOKED', onChainHash: tx.documentHash, txHash: tx.txHash };
    }

    if (tx.documentHash === computedDocumentHash) {
      return { status: 'VERIFIED', onChainHash: tx.documentHash, txHash: tx.txHash };
    }

    return { status: 'MISMATCH', onChainHash: tx.documentHash, txHash: tx.txHash };
  }

  /**
   * 3. RegisterPrescription
   */
  async registerPrescription(
    prescriptionId: string,
    patientHash: string,
    documentHash: string,
    doctorId: string,
    metadata: any = {},
  ): Promise<{ txHash: string; status: string }> {
    return this.registerMedicalRecord(
      prescriptionId,
      'PRESCRIPTION',
      patientHash,
      documentHash,
      doctorId,
      metadata,
    );
  }

  /**
   * 4. VerifyPrescription
   */
  async verifyPrescription(
    prescriptionId: string,
    computedDocumentHash: string,
  ): Promise<{ status: 'VERIFIED' | 'MISMATCH' | 'REVOKED' | 'NOT_FOUND'; onChainHash?: string; txHash?: string }> {
    return this.verifyMedicalRecord(prescriptionId, computedDocumentHash);
  }

  /**
   * 5. RegisterLabReport
   */
  async registerLabReport(
    reportId: string,
    patientHash: string,
    documentHash: string,
    labId: string,
    metadata: any = {},
  ): Promise<{ txHash: string; status: string }> {
    return this.registerMedicalRecord(
      reportId,
      'LAB_REPORT',
      patientHash,
      documentHash,
      labId,
      metadata,
    );
  }

  /**
   * 6. VerifyLabReport
   */
  async verifyLabReport(
    reportId: string,
    computedDocumentHash: string,
  ): Promise<{ status: 'VERIFIED' | 'MISMATCH' | 'REVOKED' | 'NOT_FOUND'; onChainHash?: string; txHash?: string }> {
    return this.verifyMedicalRecord(reportId, computedDocumentHash);
  }

  /**
   * 7. RecordConsentEvent
   */
  async recordConsentEvent(
    consentId: string,
    patientHash: string,
    granteeId: string,
    scope: string,
    expiresAt: string,
  ): Promise<{ txHash: string }> {
    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const payload = { consentId, patientHash, granteeId, scope, expiresAt, status: 'ACTIVE' };

    await this.prisma.blockchainTransaction.create({
      data: {
        txHash,
        functionName: 'RecordConsentEvent',
        entityType: 'CONSENT',
        entityId: consentId,
        documentHash: this.cryptoService.calculateSHA256(JSON.stringify(payload)),
        status: 'COMMITTED',
        payloadJson: JSON.stringify(payload),
      },
    });

    return { txHash };
  }

  /**
   * 8. RecordAccessEvent
   */
  async recordAccessEvent(
    recordId: string,
    accessorId: string,
    patientHash: string,
    purpose: string,
  ): Promise<{ txHash: string }> {
    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const payload = {
      recordId,
      accessorId,
      patientHash,
      purpose,
      timestamp: new Date().toISOString(),
    };

    await this.prisma.blockchainTransaction.create({
      data: {
        txHash,
        functionName: 'RecordAccessEvent',
        entityType: 'ACCESS_AUDIT',
        entityId: recordId,
        documentHash: this.cryptoService.calculateSHA256(JSON.stringify(payload)),
        status: 'COMMITTED',
        payloadJson: JSON.stringify(payload),
      },
    });

    return { txHash };
  }

  /**
   * 9. RevokeConsent
   */
  async revokeConsent(consentId: string): Promise<{ txHash: string }> {
    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const payload = { consentId, status: 'REVOKED', revokedAt: new Date().toISOString() };

    await this.prisma.blockchainTransaction.create({
      data: {
        txHash,
        functionName: 'RevokeConsent',
        entityType: 'CONSENT',
        entityId: consentId,
        documentHash: this.cryptoService.calculateSHA256(JSON.stringify(payload)),
        status: 'COMMITTED',
        payloadJson: JSON.stringify(payload),
      },
    });

    return { txHash };
  }

  /**
   * 10. RecordDispensing
   */
  async recordDispensing(
    prescriptionId: string,
    dispensingId: string,
    pharmacistId: string,
    status: string,
    dispensedItems: any,
  ): Promise<{ txHash: string }> {
    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const payload = {
      prescriptionId,
      dispensingId,
      pharmacistId,
      status,
      dispensedItems,
      timestamp: new Date().toISOString(),
    };

    await this.prisma.blockchainTransaction.create({
      data: {
        txHash,
        functionName: 'RecordDispensing',
        entityType: 'DISPENSING',
        entityId: dispensingId,
        documentHash: this.cryptoService.calculateSHA256(JSON.stringify(payload)),
        status: 'COMMITTED',
        payloadJson: JSON.stringify(payload),
      },
    });

    return { txHash };
  }

  /**
   * 11. GetRecordMetadata
   */
  async getRecordMetadata(entityId: string): Promise<any> {
    const tx = await this.prisma.blockchainTransaction.findFirst({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });
    if (!tx) return null;
    return {
      txHash: tx.txHash,
      entityId: tx.entityId,
      entityType: tx.entityType,
      documentHash: tx.documentHash,
      status: tx.status,
      createdAt: tx.createdAt,
      payload: JSON.parse(tx.payloadJson),
    };
  }

  /**
   * 12. GetTransactionHistory
   */
  async getTransactionHistory(entityId?: string): Promise<any[]> {
    const whereClause = entityId ? { entityId } : {};
    const transactions = await this.prisma.blockchainTransaction.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return transactions.map((t) => ({
      txHash: t.txHash,
      functionName: t.functionName,
      entityType: t.entityType,
      entityId: t.entityId,
      documentHash: t.documentHash,
      status: t.status,
      timestamp: t.createdAt,
      payload: JSON.parse(t.payloadJson),
    }));
  }
}
