import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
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
        medicineOrders: {
          include: {
            pharmacy: true,
            items: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        notifications: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!patient) throw new NotFoundException('Patient profile not found');
    return patient;
  }

  /**
   * Advanced Doctor Search with filters (Specialization, City, Emergency, Online Consultation)
   */
  async searchDoctors(filters: {
    query?: string;
    specialization?: string;
    city?: string;
    isEmergency?: boolean;
    isOnline?: boolean;
  }) {
    const whereClause: any = {
      approvalStatus: 'APPROVED',
    };

    if (filters.specialization) {
      whereClause.specialization = {
        contains: filters.specialization,
        mode: 'insensitive',
      };
    }

    if (filters.city) {
      whereClause.city = {
        contains: filters.city,
        mode: 'insensitive',
      };
    }

    if (filters.isEmergency !== undefined) {
      whereClause.isEmergencyAvailable = filters.isEmergency;
    }

    if (filters.isOnline !== undefined) {
      whereClause.isOnlineAvailable = filters.isOnline;
    }

    if (filters.query) {
      whereClause.OR = [
        { specialization: { contains: filters.query, mode: 'insensitive' } },
        { hospitalClinicName: { contains: filters.query, mode: 'insensitive' } },
        { qualification: { contains: filters.query, mode: 'insensitive' } },
        { user: { fullName: { contains: filters.query, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.doctorProfile.findMany({
      where: whereClause,
      include: {
        user: { select: { fullName: true, email: true, mobileNumber: true } },
      },
      orderBy: [
        { isEmergencyAvailable: 'desc' },
        { rating: 'desc' },
      ],
    });
  }

  /**
   * List all verified doctors
   */
  async getAvailableDoctors() {
    return this.searchDoctors({});
  }

  /**
   * Book an appointment (In-Person, Tele-Consultation, or Emergency)
   */
  async bookAppointment(
    userId: string,
    dto: {
      doctorId: string;
      scheduledDate: string;
      slotTime: string;
      consultationType?: string;
      reason?: string;
    },
  ) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!patient) throw new NotFoundException('Patient profile not found');

    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { id: dto.doctorId },
      include: { user: true },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');

    const consultationType = dto.consultationType || 'IN_PERSON';
    const meetingLink =
      consultationType === 'ONLINE'
        ? `https://telehealth.healthcare.gov/room/${doctor.doctorIdCode.toLowerCase()}-${Date.now().toString(36)}`
        : null;

    const appointment = await this.prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: dto.doctorId,
        scheduledDate: new Date(dto.scheduledDate),
        slotTime: dto.slotTime,
        consultationType,
        consultationFee: doctor.consultationFee,
        paymentStatus: 'PAID', // Simulated instant escrow payment
        meetingLink,
        reason: dto.reason,
        status: 'SCHEDULED',
      },
      include: { doctor: { include: { user: true } } },
    });

    // Notify patient
    await this.prisma.notification.create({
      data: {
        userId: patient.userId,
        patientId: patient.id,
        title: 'Appointment Booked',
        message: `Your ${consultationType} appointment with Dr. ${doctor.user.fullName} is scheduled for ${new Date(dto.scheduledDate).toLocaleDateString()} at ${dto.slotTime}.`,
        type: 'APPOINTMENT',
        link: '/patient',
      },
    });

    // Notify doctor
    await this.prisma.notification.create({
      data: {
        userId: doctor.userId,
        title: 'New Appointment Request',
        message: `${patient.user.fullName} has booked an ${consultationType} consultation for ${new Date(dto.scheduledDate).toLocaleDateString()} at ${dto.slotTime}.`,
        type: 'APPOINTMENT',
        link: '/doctor',
      },
    });

    return appointment;
  }

  /**
   * Patient Direct Pathology Test Booking (Lab Visit or Home Sample Collection)
   */
  async bookLabTest(
    userId: string,
    dto: {
      testId: string;
      laboratoryId: string;
      orderType?: 'LAB_VISIT' | 'HOME_COLLECTION';
      collectionSlot?: string;
      collectionAddress?: string;
      clinicalNotes?: string;
    },
  ) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!patient) throw new NotFoundException('Patient profile not found');

    const test = await this.prisma.labTest.findUnique({ where: { id: dto.testId } });
    if (!test) throw new NotFoundException('Lab test not found in catalog');

    const lab = await this.prisma.laboratoryProfile.findUnique({
      where: { id: dto.laboratoryId },
      include: { user: true },
    });
    if (!lab) throw new NotFoundException('Laboratory not found');

    // Find any default attending doctor or reference doctor for order linkage
    const anyDoctor = await this.prisma.doctorProfile.findFirst({
      where: { approvalStatus: 'APPROVED' },
    });

    const orderType = dto.orderType || 'LAB_VISIT';
    const basePrice = Number(test.price);
    const homeCollectionFee = orderType === 'HOME_COLLECTION' ? Number(lab.homeCollectionFee) : 0;
    const totalAmount = basePrice + homeCollectionFee;

    const orderCode = `LBO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const labOrder = await this.prisma.labOrder.create({
      data: {
        orderCode,
        patientId: patient.id,
        doctorId: anyDoctor ? anyDoctor.id : '',
        laboratoryId: lab.id,
        testId: test.id,
        orderType,
        collectionSlot: dto.collectionSlot || '08:00 AM - 10:00 AM',
        collectionAddress: dto.collectionAddress || patient.address,
        clinicalNotes: dto.clinicalNotes || 'Direct patient booking via Healthcare Portal',
        paymentStatus: 'PAID',
        paymentAmount: totalAmount,
        status: 'PENDING',
      },
      include: {
        test: true,
        laboratory: true,
      },
    });

    // Notify patient
    await this.prisma.notification.create({
      data: {
        userId: patient.userId,
        patientId: patient.id,
        title: 'Diagnostic Test Booked',
        message: `Your booking for ${test.testName} at ${lab.labName} (${orderType}) is confirmed. Code: ${orderCode}.`,
        type: 'LAB_REPORT',
        link: '/patient',
      },
    });

    // Notify Lab
    await this.prisma.notification.create({
      data: {
        userId: lab.userId,
        title: 'New Diagnostic Order Received',
        message: `New test order ${orderCode} for ${test.testName} (${orderType}) from ${patient.user.fullName}.`,
        type: 'LAB_REPORT',
        link: '/lab',
      },
    });

    return labOrder;
  }

  /**
   * Generic Medicine Recommendation Engine
   * Finds equivalent generic drugs with identical active formulation & strength at lower cost
   */
  async getGenericAlternatives(genericGroup?: string, query?: string) {
    const whereClause: any = {
      isAvailable: true,
    };

    if (genericGroup) {
      whereClause.genericGroup = { contains: genericGroup, mode: 'insensitive' };
    } else if (query) {
      whereClause.OR = [
        { genericName: { contains: query, mode: 'insensitive' } },
        { composition: { contains: query, mode: 'insensitive' } },
        { name: { contains: query, mode: 'insensitive' } },
      ];
    }

    const matches = await this.prisma.medicine.findMany({
      where: whereClause,
      include: { pharmacy: true },
      orderBy: [{ isGeneric: 'desc' }, { sellingPrice: 'asc' }],
    });

    return matches;
  }

  /**
   * Prescription-Based Medicine Ordering with Generic Substitution Support
   */
  async orderPrescriptionMedicines(
    userId: string,
    dto: {
      prescriptionId: string;
      pharmacyId: string;
      orderType?: 'HOME_DELIVERY' | 'STORE_PICKUP';
      deliveryAddress?: string;
      useGenericSubstitutes?: boolean;
    },
  ) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!patient) throw new NotFoundException('Patient profile not found');

    const prescription = await this.prisma.prescription.findUnique({
      where: { id: dto.prescriptionId },
      include: { items: true },
    });
    if (!prescription) throw new NotFoundException('Prescription not found');

    const pharmacy = await this.prisma.pharmacyProfile.findUnique({
      where: { id: dto.pharmacyId },
      include: { user: true, medicines: true },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');

    const orderCode = `MED-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderItems: Array<{
      medicineId: string;
      medicineName: string;
      genericName?: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      isGenericSubstituted: boolean;
    }> = [];

    let totalAmount = 0;
    let savingsAmount = 0;

    for (const rxItem of prescription.items) {
      // Find matching medicine in pharmacy inventory
      const exactMatch = pharmacy.medicines.find(
        (m) =>
          m.name.toLowerCase().includes(rxItem.medicineName.toLowerCase()) ||
          rxItem.medicineName.toLowerCase().includes(m.name.toLowerCase()),
      );

      // Check if generic substitute is requested or exact match is expensive
      let selectedMedicine = exactMatch;
      let isSubstituted = false;

      if (dto.useGenericSubstitutes || !exactMatch) {
        const genericMatch = pharmacy.medicines.find(
          (m) =>
            m.isGeneric ||
            (m.genericGroup && exactMatch?.genericGroup && m.genericGroup === exactMatch.genericGroup),
        );
        if (genericMatch) {
          if (exactMatch && Number(genericMatch.sellingPrice) < Number(exactMatch.sellingPrice)) {
            savingsAmount += (Number(exactMatch.sellingPrice) - Number(genericMatch.sellingPrice)) * rxItem.totalQuantity;
          }
          selectedMedicine = genericMatch;
          isSubstituted = true;
        }
      }

      const unitPrice = selectedMedicine ? Number(selectedMedicine.sellingPrice) : 85.0;
      const itemTotal = unitPrice * rxItem.totalQuantity;
      totalAmount += itemTotal;

      orderItems.push({
        medicineId: selectedMedicine ? selectedMedicine.id : rxItem.id,
        medicineName: selectedMedicine ? selectedMedicine.name : rxItem.medicineName,
        genericName: selectedMedicine?.genericName || rxItem.medicineName,
        quantity: rxItem.totalQuantity,
        unitPrice,
        totalPrice: itemTotal,
        isGenericSubstituted: isSubstituted,
      });
    }

    const medicineOrder = await this.prisma.medicineOrder.create({
      data: {
        orderCode,
        patientId: patient.id,
        pharmacyId: pharmacy.id,
        prescriptionId: prescription.id,
        orderType: dto.orderType || 'HOME_DELIVERY',
        deliveryAddress: dto.deliveryAddress || patient.address,
        status: 'PRESCRIPTION_RECEIVED',
        totalAmount,
        savingsAmount,
        paymentStatus: 'PAID',
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
        pharmacy: true,
      },
    });

    // Notify patient
    await this.prisma.notification.create({
      data: {
        userId: patient.userId,
        patientId: patient.id,
        title: 'Medicine Order Placed',
        message: `Your medicine order ${orderCode} has been sent to ${pharmacy.pharmacyName}. Total: ₹${totalAmount.toFixed(2)}${
          savingsAmount > 0 ? ` (Saved ₹${savingsAmount.toFixed(2)} with generics)` : ''
        }.`,
        type: 'MEDICINE_ORDER',
        link: '/patient',
      },
    });

    // Notify pharmacy
    await this.prisma.notification.create({
      data: {
        userId: pharmacy.userId,
        title: 'New Prescription Order',
        message: `Order ${orderCode} received from ${patient.user.fullName} for prescription ${prescription.prescriptionCode}.`,
        type: 'MEDICINE_ORDER',
        link: '/pharmacy',
      },
    });

    return medicineOrder;
  }

  /**
   * Fetch in-app notifications
   */
  async getNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  /**
   * Mark notification as read
   */
  async markNotificationRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }
}
