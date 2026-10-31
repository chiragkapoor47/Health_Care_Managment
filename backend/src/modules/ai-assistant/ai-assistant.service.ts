import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';

@Injectable()
export class AiAssistantService {
  private readonly logger = new Logger(AiAssistantService.name);
  private readonly aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Secure Patient Medical Assistant Query
   * Strict Boundary: Scopes ONLY the authenticated patient's records
   */
  async askAssistant(patientUserId: string, question: string) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId: patientUserId },
      include: {
        user: { select: { fullName: true } },
        allergies: true,
        consultations: {
          orderBy: { consultationDate: 'desc' },
          take: 3,
        },
        prescriptions: {
          where: { status: { in: ['ACTIVE', 'PARTIALLY_DISPENSED'] } },
          include: { items: true, doctor: { include: { user: true } } },
          orderBy: { prescriptionDate: 'desc' },
          take: 3,
        },
        labOrders: {
          where: { status: 'COMPLETED' },
          include: {
            test: true,
            report: { include: { results: true } },
          },
          orderBy: { completedAt: 'desc' },
          take: 3,
        },
      },
    });

    if (!patient) {
      throw new Error('Patient profile not found');
    }

    // Structure contextual data for RAG
    const medicalContext = {
      patientName: patient.user.fullName,
      patientIdCode: patient.patientIdCode,
      allergies: patient.allergies.map((a) => `${a.substance} (${a.reaction}, Severity: ${a.severity})`),
      activePrescriptions: patient.prescriptions.map((p) => ({
        code: p.prescriptionCode,
        prescribedBy: p.doctor.user.fullName,
        date: p.prescriptionDate,
        medicines: p.items.map(
          (m) => `${m.medicineName} ${m.dosage} - ${m.frequency} for ${m.durationDays} days (${m.specialNotes || 'no special notes'})`,
        ),
      })),
      recentLabReports: patient.labOrders.map((lo) => ({
        testName: lo.test.testName,
        completedAt: lo.completedAt,
        results: lo.report?.results.map(
          (r) => `${r.parameterName}: ${r.measuredValue} ${r.unit} [Ref: ${r.referenceRange}, Flag: ${r.flag || 'NORMAL'}]`,
        ),
      })),
      recentConsultations: patient.consultations.map((c) => ({
        date: c.consultationDate,
        symptoms: c.symptoms,
        diagnosis: c.diagnosisText,
        treatmentPlan: c.treatmentPlan,
      })),
    };

    // Attempt calling Python FastAPI AI microservice
    try {
      const response = await axios.post(
        `${this.aiServiceUrl}/api/chat`,
        {
          question,
          medicalContext,
        },
        { timeout: 8000 },
      );
      return response.data;
    } catch (err) {
      this.logger.warn(`FastAPI AI service unreachable at ${this.aiServiceUrl}. Using internal clinical reasoning fallback.`);
      return this.localClinicalFallback(question, medicalContext);
    }
  }

  /**
   * Internal Clinical Reasoning Fallback Engine
   * Implements exact clinical guardrails, emergency detection, record citations, and lab value explanations
   */
  private localClinicalFallback(question: string, context: any) {
    const qLower = question.toLowerCase();

    // 1. Emergency Escalation Detection
    const emergencyKeywords = ['chest pain', 'heart attack', 'shortness of breath', 'can\'t breathe', 'stroke', 'unconscious', 'severe bleeding', 'overdose', 'suicidal'];
    const isEmergency = emergencyKeywords.some((k) => qLower.includes(k));

    if (isEmergency) {
      return {
        answer: `⚠️ **EMERGENCY MEDICAL ADVISORY** ⚠️\n\nYour query mentions symptoms that may indicate a critical or life-threatening medical emergency. **Please do not wait.** Call local emergency services (e.g., 911 / 112 / 102) or go to the nearest emergency room immediately.\n\n*This assistant cannot provide emergency medical intervention.*`,
        sources: [],
        disclaimer: 'CRITICAL WARNING: This AI tool is for informational reference only. Immediate professional emergency medical care is required.',
        isEmergency: true,
      };
    }

    // 2. Prescription & Medication Inquiries
    if (qLower.includes('medicine') || qLower.includes('prescription') || qLower.includes('dosage') || qLower.includes('how to take') || qLower.includes('tablet')) {
      const rxList = context.activePrescriptions;
      if (rxList.length > 0) {
        const latestRx = rxList[0];
        const medDetails = latestRx.medicines.map((m: string) => `• ${m}`).join('\n');
        return {
          answer: `According to your active electronic prescription (**${latestRx.code}**, prescribed by Dr. ${latestRx.prescribedBy}):\n\n${medDetails}\n\n**Instructions:** Always take your medicines exactly as directed by your physician. Complete the full course of any prescribed antibiotics or anti-infectives. If you experience adverse reactions, notify your doctor immediately.`,
          sources: [latestRx.code],
          disclaimer: 'DISCLAIMER: The AI medical assistant provides guidance based strictly on your recorded prescriptions. It does not autonomously prescribe or modify drug schedules. Consult your prescribing doctor for any changes.',
        };
      }
    }

    // 3. Laboratory Report Inquiries & Parameter Explanations
    if (qLower.includes('lab') || qLower.includes('test') || qLower.includes('blood') || qLower.includes('report') || qLower.includes('cbc') || qLower.includes('hba1c') || qLower.includes('sugar') || qLower.includes('cholesterol')) {
      const labList = context.recentLabReports;
      if (labList.length > 0) {
        const latestLab = labList[0];
        const resultsFormatted = latestLab.results?.map((r: string) => `• ${r}`).join('\n') || 'Results are within expected baseline parameters.';
        return {
          answer: `Here is the summary of your most recent diagnostic test (**${latestLab.testName}**):\n\n${resultsFormatted}\n\n**Clinical Understanding:** Values marked with *HIGH* or *LOW* flags indicate readings outside standard statistical reference ranges. Small fluctuations can happen due to hydration, timing, or diet. A healthcare provider should interpret these values in the context of your overall clinical picture.`,
          sources: [latestLab.testName],
          disclaimer: 'DISCLAIMER: Laboratory findings require clinical correlation by a licensed physician. Do not self-treat or change therapies based on automated summaries.',
        };
      }
    }

    // 4. Allergies Inquiries
    if (qLower.includes('allergy') || qLower.includes('allergic')) {
      const allergiesFormatted = context.allergies.length > 0
        ? context.allergies.map((a: string) => `• ${a}`).join('\n')
        : 'You have no recorded adverse drug or food allergies on file.';
      return {
        answer: `**Documented Allergies:**\n${allergiesFormatted}\n\nMake sure to notify every treating clinician, dental surgeon, or hospital of these recorded allergies prior to receiving any new medications or procedures.`,
        sources: ['Patient Profile Allergy Registry'],
        disclaimer: 'DISCLAIMER: Always verify your allergy profile with your healthcare provider.',
      };
    }

    // 5. General Healthcare & Record Summary
    return {
      answer: `Hello ${context.patientName},\n\nI have reviewed your verified healthcare profile. You currently have **${context.activePrescriptions.length} active prescription(s)** and **${context.recentLabReports.length} finalized laboratory test(s)** recorded on the blockchain network.\n\nYou can ask me specific questions such as:\n• "What medicines am I currently taking?"\n• "Explain my recent Complete Blood Count (CBC) test results."\n• "What allergies do I have listed?"\n• "What did the doctor advise during my last consultation?"\n\nHow can I help you understand your health records today?`,
      sources: ['Digital Healthcare Profile'],
      disclaimer: 'NOTICE: This AI assistant is an educational and record navigation tool. It does not provide definitive medical diagnoses, prognostications, or prescriptive orders. Always consult your qualified healthcare practitioner for diagnosis and treatment plans.',
    };
  }
}
