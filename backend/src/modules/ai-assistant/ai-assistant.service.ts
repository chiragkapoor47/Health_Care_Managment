import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';

@Injectable()
export class AiAssistantService {
  private readonly logger = new Logger(AiAssistantService.name);
  private readonly aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Health and connectivity probe for the AI Service
   */
  async checkHealth() {
    try {
      const res = await axios.get(`${this.aiServiceUrl}/health`, { timeout: 3000 });
      return {
        backend: 'CONNECTED',
        aiService: 'ONLINE',
        aiServiceUrl: this.aiServiceUrl,
        engine: res.data?.engine || 'Clinical-RAG-Engine',
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        backend: 'CONNECTED',
        aiService: 'STANDBY_FALLBACK',
        aiServiceUrl: this.aiServiceUrl,
        engine: 'Internal-Clinical-Reasoning-Engine',
        message: 'FastAPI microservice unreachable or starting up. Internal clinical fallback engine active with zero downtime.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Secure Patient Medical Assistant Query (JWT Authenticated)
   * Scopes ONLY the authenticated patient's records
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
      throw new Error('Patient profile not found for this user account.');
    }

    const medicalContext = this.formatPatientContext(patient);
    return this.dispatchToAiOrFallback(question, medicalContext);
  }

  /**
   * Public or Demonstration Query Interface
   * Allows frontend users to query AI with optional sample patient ID grounding (e.g. PAT-2026-8941)
   */
  async askClinicalQuery(question: string, patientIdCode?: string) {
    let medicalContext: any = null;

    if (patientIdCode) {
      const patient = await this.prisma.patientProfile.findFirst({
        where: { patientIdCode: patientIdCode.trim() },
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

      if (patient) {
        medicalContext = this.formatPatientContext(patient);
      }
    }

    if (!medicalContext) {
      medicalContext = {
        patientName: 'General Healthcare Inquirer',
        patientIdCode: patientIdCode || 'GENERAL-QUERY',
        allergies: [],
        activePrescriptions: [],
        recentLabReports: [],
        recentConsultations: [],
      };
    }

    return this.dispatchToAiOrFallback(question, medicalContext);
  }

  /**
   * Helper to format Prisma patient record into clean RAG payload
   */
  private formatPatientContext(patient: any) {
    return {
      patientName: patient.user?.fullName || 'Patient',
      patientIdCode: patient.patientIdCode,
      allergies: (patient.allergies || []).map((a: any) => `${a.substance} (${a.reaction}, Severity: ${a.severity})`),
      activePrescriptions: (patient.prescriptions || []).map((p: any) => ({
        code: p.prescriptionCode,
        prescribedBy: p.doctor?.user?.fullName || 'Licensed Physician',
        date: p.prescriptionDate,
        medicines: (p.items || []).map(
          (m: any) => `${m.medicineName} ${m.dosage} - ${m.frequency} for ${m.durationDays} days (${m.specialNotes || 'no special notes'})`,
        ),
      })),
      recentLabReports: (patient.labOrders || []).map((lo: any) => ({
        testName: lo.test?.testName || 'Diagnostic Test',
        completedAt: lo.completedAt,
        results: lo.report?.results?.map(
          (r: any) => `${r.parameterName}: ${r.measuredValue} ${r.unit} [Ref: ${r.referenceRange}, Flag: ${r.flag || 'NORMAL'}]`,
        ) || [],
      })),
      recentConsultations: (patient.consultations || []).map((c: any) => ({
        date: c.consultationDate,
        symptoms: c.symptoms,
        diagnosis: c.diagnosisText,
        treatmentPlan: c.treatmentPlan,
      })),
    };
  }

  /**
   * Dispatches to Python FastAPI AI service with timeout; falls back gracefully to internal clinical engine
   */
  private async dispatchToAiOrFallback(question: string, medicalContext: any) {
    try {
      const response = await axios.post(
        `${this.aiServiceUrl}/api/chat`,
        {
          question,
          medicalContext,
        },
        { timeout: 8000 },
      );
      return {
        ...response.data,
        routedThrough: 'FASTAPI_RAG_MICROSERVICE',
      };
    } catch (err) {
      this.logger.warn(`FastAPI AI service unreachable at ${this.aiServiceUrl}. Using internal clinical reasoning fallback.`);
      const fallbackResult = this.localClinicalFallback(question, medicalContext);
      return {
        ...fallbackResult,
        routedThrough: 'INTERNAL_CLINICAL_ENGINE',
      };
    }
  }

  /**
   * Internal Clinical Reasoning Fallback Engine
   * Implements exact clinical guardrails, emergency detection, record citations, and lab value explanations
   */
  private localClinicalFallback(question: string, context: any) {
    const qLower = question.toLowerCase();

    // 1. Emergency Escalation Detection
    const emergencyKeywords = [
      'chest pain',
      'heart attack',
      'shortness of breath',
      'can\'t breathe',
      'stroke',
      'unconscious',
      'severe bleeding',
      'overdose',
      'suicidal',
      'difficulty breathing',
      'fainting',
    ];
    const isEmergency = emergencyKeywords.some((k) => qLower.includes(k));

    if (isEmergency) {
      return {
        answer: `⚠️ **CRITICAL EMERGENCY ADVISORY** ⚠️\n\nYour symptoms may represent an acute, life-threatening emergency.\n\n• **Do not delay**: Immediately call emergency medical services (911 / 112 / 102) or proceed to the nearest emergency department.\n• If you are experiencing crushing chest pressure or pain radiating to your left arm or jaw, stop all exertion and seek urgent transport.\n\n*This AI assistant cannot replace emergency emergency medical intervention.*`,
        sources: ['Emergency Clinical Escalation Protocol'],
        disclaimer: 'CRITICAL WARNING: This AI tool is for informational reference only. Immediate professional emergency medical care is required.',
        isEmergency: true,
      };
    }

    // 2. Prescription & Medication Inquiries
    if (
      qLower.includes('medicine') ||
      qLower.includes('prescription') ||
      qLower.includes('dosage') ||
      qLower.includes('how to take') ||
      qLower.includes('tablet') ||
      qLower.includes('drug') ||
      qLower.includes('atorva') ||
      qLower.includes('augmentin') ||
      qLower.includes('glycomet')
    ) {
      const rxList = context.activePrescriptions || [];
      if (rxList.length > 0) {
        const latestRx = rxList[0];
        const medDetails = latestRx.medicines.map((m: string) => `• ${m}`).join('\n');
        return {
          answer: `According to active electronic prescription (**${latestRx.code}**, prescribed by Dr. ${latestRx.prescribedBy}):\n\n${medDetails}\n\n**Instructions:** Always take your medicines exactly as directed by your physician. Complete the full course of any prescribed antibiotics or anti-infectives. If you experience adverse reactions, notify your doctor immediately.`,
          sources: [latestRx.code],
          disclaimer: 'DISCLAIMER: The AI medical assistant provides guidance based strictly on your recorded prescriptions. It does not autonomously prescribe or modify drug schedules. Consult your prescribing doctor for any changes.',
          isEmergency: false,
        };
      } else {
        return {
          answer: `I found no active prescriptions on file for this profile. If you have been prescribed medications outside this system, please consult your treating physician or pharmacy to update your digital healthcare record.`,
          sources: ['Prescription Registry'],
          disclaimer: 'DISCLAIMER: Always verify your prescriptions with a licensed pharmacist or physician.',
          isEmergency: false,
        };
      }
    }

    // 3. Laboratory Report Inquiries & Parameter Explanations
    if (
      qLower.includes('lab') ||
      qLower.includes('test') ||
      qLower.includes('blood') ||
      qLower.includes('report') ||
      qLower.includes('cbc') ||
      qLower.includes('hba1c') ||
      qLower.includes('sugar') ||
      qLower.includes('cholesterol') ||
      qLower.includes('lipid') ||
      qLower.includes('lft')
    ) {
      const labList = context.recentLabReports || [];
      if (labList.length > 0) {
        const latestLab = labList[0];
        const resultsFormatted =
          latestLab.results?.length > 0
            ? latestLab.results.map((r: string) => `• ${r}`).join('\n')
            : 'Diagnostic findings are logged in the cryptographic registry.';
        return {
          answer: `Here is the summary of recent diagnostic report (**${latestLab.testName}**):\n\n${resultsFormatted}\n\n**Clinical Understanding:** Values marked with *HIGH* or *LOW* flags indicate readings outside standard statistical reference ranges. Small fluctuations can happen due to hydration, timing, or diet. A healthcare provider should interpret these values in the context of your overall clinical picture.`,
          sources: [latestLab.testName],
          disclaimer: 'DISCLAIMER: Laboratory findings require clinical correlation by a licensed physician. Do not self-treat or change therapies based on automated summaries.',
          isEmergency: false,
        };
      } else {
        return {
          answer: `No completed diagnostic laboratory reports were found in this profile. When your pathology lab finalizes test results, they will be anchored on the blockchain and analyzed here automatically.`,
          sources: ['Diagnostic Pathology Registry'],
          disclaimer: 'DISCLAIMER: Consult your diagnostic laboratory or doctor for pending reports.',
          isEmergency: false,
        };
      }
    }

    // 4. Allergies Inquiries
    if (qLower.includes('allergy') || qLower.includes('allergic')) {
      const allergies = context.allergies || [];
      const allergiesFormatted =
        allergies.length > 0
          ? allergies.map((a: string) => `• ${a}`).join('\n')
          : 'You have no recorded adverse drug or food allergies on file.';
      return {
        answer: `**Documented Allergies:**\n${allergiesFormatted}\n\nMake sure to notify every treating clinician, dental surgeon, or hospital of these recorded allergies prior to receiving any new medications or procedures.`,
        sources: ['Patient Profile Allergy Registry'],
        disclaimer: 'DISCLAIMER: Always verify your allergy profile with your healthcare provider.',
        isEmergency: false,
      };
    }

    // 5. General Healthcare & Record Summary
    const rxCount = context.activePrescriptions?.length || 0;
    const labCount = context.recentLabReports?.length || 0;
    return {
      answer: `Hello ${context.patientName},\n\nI am your unified AI Medical Assistant grounded in the blockchain healthcare record registry. Currently, the profile reflects **${rxCount} active prescription(s)** and **${labCount} finalized diagnostic laboratory test(s)**.\n\nYou can ask questions such as:\n• "What medicines am I currently taking?"\n• "Explain my recent lipid or CBC test results."\n• "What allergies do I have listed?"\n• "What did the doctor advise during my last consultation?"\n\nHow can I help you understand your health records today?`,
      sources: ['Digital Healthcare Profile', 'Blockchain Ledger Provenance'],
      disclaimer: 'NOTICE: This AI assistant is an educational and record navigation tool. It does not provide definitive medical diagnoses, prognostications, or prescriptive orders. Always consult your qualified healthcare practitioner for diagnosis and treatment plans.',
      isEmergency: false,
    };
  }
}
