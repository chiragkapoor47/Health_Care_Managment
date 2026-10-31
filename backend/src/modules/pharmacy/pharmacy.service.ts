import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrescriptionStatus } from '@prisma/client';

@Injectable()
export class PharmacyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly crypto: CryptoService,
  ) {}

  /**
   * Retrieves pharmacy inventory including batch details
   */
  async getInventory(pharmacyId: string) {
    return this.prisma.medicine.findMany({
      where: { pharmacyId },
      include: {
        batches: {
          orderBy: { expiryDate: 'asc' },
        },
      },
    });
  }

  /**
   * Adds or updates a medicine and stock batch in the pharmacy catalog
   */
  async addMedicine(pharmacyId: string, dto: any) {
    const medicine = await this.prisma.medicine.create({
      data: {
        pharmacyId,
        name: dto.name,
        genericName: dto.genericName,
        brand: dto.brand,
        manufacturer: dto.manufacturer,
        composition: dto.composition,
        strength: dto.strength,
        dosageForm: dto.dosageForm,
        unitPrice: dto.unitPrice,
        stockQuantity: dto.initialQuantity || 100,
        reorderLevel: dto.reorderLevel || 20,
        batches: {
          create: {
            batchNumber: dto.batchNumber || `BATCH-${Math.floor(1000 + Math.random() * 9000)}`,
            quantity: dto.initialQuantity || 100,
            expiryDate: new Date(dto.expiryDate || '2027-12-31'),
            mfgDate: new Date(dto.mfgDate || '2025-01-01'),
            mrp: dto.unitPrice,
          },
        },
      },
      include: { batches: true },
    });
    return medicine;
  }

  /**
   * Scans and verifies prescription against blockchain for pharmacy dispensing
   */
  async verifyPrescriptionForDispensing(prescriptionCode: string) {
    const rx = await this.prisma.prescription.findUnique({
      where: { prescriptionCode },
      include: {
        items: true,
        doctor: { include: { user: true } },
        patient: { include: { user: true } },
        dispensingRecords: true,
      },
    });

    if (!rx) {
      throw new NotFoundException('Prescription not found');
    }

    const verification = await this.blockchain.verifyPrescription(rx.id, rx.documentHash);

    return {
      prescription: rx,
      verificationStatus: verification.status,
      isAuthentic: verification.status === 'VERIFIED',
      canDispense: rx.status !== PrescriptionStatus.DISPENSED && rx.status !== PrescriptionStatus.CANCELLED,
    };
  }

  /**
   * Dispenses medicines against a verified prescription, deducting inventory and anchoring transaction
   */
  async dispensePrescription(
    pharmacyId: string,
    pharmacistName: string,
    dto: {
      prescriptionCode: string;
      items: Array<{
        prescriptionItemId: string;
        batchId: string;
        quantityToDispense: number;
        unitPrice: number;
      }>;
    },
  ) {
    const rx = await this.prisma.prescription.findUnique({
      where: { prescriptionCode: dto.prescriptionCode },
      include: { items: true },
    });

    if (!rx) throw new NotFoundException('Prescription not found');
    if (rx.status === PrescriptionStatus.DISPENSED) {
      throw new BadRequestException('Prescription has already been fully dispensed');
    }

    const dispensingCode = `DSP-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    // Calculate dispensing details
    let allItemsFullyDispensed = true;

    // Begin database transaction for atomic dispensing & stock deduction
    const dispensingRecord = await this.prisma.$transaction(async (tx) => {
      // 1. Process each item and adjust batch and prescription item quantities
      for (const itemDto of dto.items) {
        const batch = await tx.medicineBatch.findUnique({
          where: { id: itemDto.batchId },
        });
        if (!batch || batch.quantity < itemDto.quantityToDispense) {
          throw new BadRequestException(`Insufficient stock in selected batch for item`);
        }

        // Deduct from batch
        await tx.medicineBatch.update({
          where: { id: batch.id },
          data: { quantity: batch.quantity - itemDto.quantityToDispense },
        });

        // Deduct from overall medicine stock
        await tx.medicine.update({
          where: { id: batch.medicineId },
          data: { stockQuantity: { decrement: itemDto.quantityToDispense } },
        });

        // Update prescription item dispensed quantity
        const rxItem = await tx.prescriptionItem.findUnique({
          where: { id: itemDto.prescriptionItemId },
        });

        if (rxItem) {
          const newDispensed = rxItem.dispensedQuantity + itemDto.quantityToDispense;
          await tx.prescriptionItem.update({
            where: { id: rxItem.id },
            data: { dispensedQuantity: newDispensed },
          });

          if (newDispensed < rxItem.totalQuantity) {
            allItemsFullyDispensed = false;
          }
        }
      }

      // 2. Compute canonical dispensing metadata hash
      const canonicalDispensing = {
        dispensingCode,
        prescriptionCode: rx.prescriptionCode,
        pharmacyId,
        pharmacistName,
        items: dto.items,
        dispensedAt: new Date().toISOString(),
      };
      const documentHash = this.crypto.calculateObjectHash(canonicalDispensing);

      // 3. Create dispensing record
      const record = await tx.dispensingRecord.create({
        data: {
          dispensingCode,
          prescriptionId: rx.id,
          pharmacyId,
          pharmacistName,
          documentHash,
          items: {
            create: dto.items.map((i) => ({
              batchId: i.batchId,
              quantityDispensed: i.quantityToDispense,
              unitPrice: i.unitPrice,
              totalPrice: i.quantityToDispense * i.unitPrice,
            })),
          },
        },
        include: { items: true },
      });

      // 4. Update prescription status
      const newStatus = allItemsFullyDispensed
        ? PrescriptionStatus.DISPENSED
        : PrescriptionStatus.PARTIALLY_DISPENSED;

      await tx.prescription.update({
        where: { id: rx.id },
        data: { status: newStatus },
      });

      return { record, newStatus, documentHash };
    });

    // 5. Register dispensing transaction on Hyperledger Fabric
    const { txHash } = await this.blockchain.recordDispensing(
      rx.id,
      dispensingRecord.record.id,
      pharmacyId,
      dispensingRecord.newStatus,
      dto.items,
    );

    // Update dispensing record with blockchain transaction ID
    const finalized = await this.prisma.dispensingRecord.update({
      where: { id: dispensingRecord.record.id },
      data: {
        blockchainTxId: txHash,
        isBlockchainVerified: true,
      },
      include: {
        prescription: { include: { doctor: { include: { user: true } }, patient: { include: { user: true } } } },
        items: { include: { batch: { include: { medicine: true } } } },
      },
    });

    return finalized;
  }

  /**
   * Get dispensing history for a pharmacy
   */
  async getDispensingHistory(pharmacyId: string) {
    return this.prisma.dispensingRecord.findMany({
      where: { pharmacyId },
      include: {
        prescription: {
          include: {
            patient: { include: { user: true } },
            doctor: { include: { user: true } },
          },
        },
        items: {
          include: {
            batch: { include: { medicine: true } },
          },
        },
      },
      orderBy: { dispensedAt: 'desc' },
    });
  }
}
