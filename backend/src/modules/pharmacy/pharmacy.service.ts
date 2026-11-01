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
   * List all verified pharmacies for patient ordering
   */
  async getVerifiedPharmacies() {
    return this.prisma.pharmacyProfile.findMany({
      where: { approvalStatus: 'APPROVED' },
      include: {
        user: { select: { fullName: true, email: true, mobileNumber: true } },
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
        mrp: dto.mrp || dto.unitPrice,
        sellingPrice: dto.sellingPrice || dto.unitPrice,
        genericGroup: dto.genericGroup,
        isGeneric: dto.isGeneric || false,
        isAvailable: true,
        stockQuantity: dto.initialQuantity || 100,
        reorderLevel: dto.reorderLevel || 20,
        batches: {
          create: {
            batchNumber: dto.batchNumber || `BATCH-${Math.floor(1000 + Math.random() * 9000)}`,
            quantity: dto.initialQuantity || 100,
            expiryDate: new Date(dto.expiryDate || '2027-12-31'),
            mfgDate: new Date(dto.mfgDate || '2025-01-01'),
            mrp: dto.mrp || dto.unitPrice,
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

    let allItemsFullyDispensed = true;

    const dispensingRecord = await this.prisma.$transaction(async (tx) => {
      for (const itemDto of dto.items) {
        const batch = await tx.medicineBatch.findUnique({
          where: { id: itemDto.batchId },
        });
        if (!batch || batch.quantity < itemDto.quantityToDispense) {
          throw new BadRequestException(`Insufficient stock in selected batch for item`);
        }

        await tx.medicineBatch.update({
          where: { id: batch.id },
          data: { quantity: batch.quantity - itemDto.quantityToDispense },
        });

        await tx.medicine.update({
          where: { id: batch.medicineId },
          data: { stockQuantity: { decrement: itemDto.quantityToDispense } },
        });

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

      const canonicalDispensing = {
        dispensingCode,
        prescriptionCode: rx.prescriptionCode,
        pharmacyId,
        pharmacistName,
        items: dto.items,
        dispensedAt: new Date().toISOString(),
      };
      const documentHash = this.crypto.calculateObjectHash(canonicalDispensing);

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

      const newStatus = allItemsFullyDispensed
        ? PrescriptionStatus.DISPENSED
        : PrescriptionStatus.PARTIALLY_DISPENSED;

      await tx.prescription.update({
        where: { id: rx.id },
        data: { status: newStatus },
      });

      return { record, newStatus, documentHash };
    });

    const { txHash } = await this.blockchain.recordDispensing(
      rx.id,
      dispensingRecord.record.id,
      pharmacyId,
      dispensingRecord.newStatus,
      dto.items,
    );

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

  /**
   * Get incoming medicine delivery & pickup orders from patients
   */
  async getIncomingOrders(pharmacyId: string) {
    return this.prisma.medicineOrder.findMany({
      where: { pharmacyId },
      include: {
        patient: {
          include: {
            user: { select: { fullName: true, mobileNumber: true, email: true } },
          },
        },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update status of a medicine order and dispatch delivery
   */
  async updateMedicineOrderStatus(
    pharmacyId: string,
    orderId: string,
    dto: {
      status: string;
      deliveryPersonName?: string;
      deliveryPersonContact?: string;
      estimatedDeliveryTime?: string;
    },
  ) {
    const order = await this.prisma.medicineOrder.findUnique({
      where: { id: orderId },
      include: {
        patient: { include: { user: true } },
        pharmacy: true,
      },
    });

    if (!order || order.pharmacyId !== pharmacyId) {
      throw new NotFoundException('Medicine order not found for this pharmacy.');
    }

    const updated = await this.prisma.medicineOrder.update({
      where: { id: orderId },
      data: {
        status: dto.status,
        ...(dto.deliveryPersonName && { deliveryPersonName: dto.deliveryPersonName }),
        ...(dto.deliveryPersonContact && { deliveryPersonContact: dto.deliveryPersonContact }),
        ...(dto.estimatedDeliveryTime && { estimatedDeliveryTime: dto.estimatedDeliveryTime }),
      },
      include: { items: true, pharmacy: true },
    });

    // Notify patient
    await this.prisma.notification.create({
      data: {
        userId: order.patient.userId,
        patientId: order.patient.id,
        title: `Medicine Order: ${dto.status}`,
        message: `Your medicine order ${order.orderCode} from ${order.pharmacy.pharmacyName} is now ${dto.status}.${
          dto.deliveryPersonName ? ` Delivery Partner: ${dto.deliveryPersonName} (${dto.deliveryPersonContact}).` : ''
        }`,
        type: 'MEDICINE_ORDER',
        link: '/patient',
      },
    });

    return updated;
  }
}
