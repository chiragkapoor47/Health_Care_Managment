'use client';

import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Users,
  FilePlus,
  FlaskConical,
  CheckCircle2,
  AlertCircle,
  Search,
  QrCode,
  ShieldCheck,
  Plus,
  Trash2,
  Clock,
  FileText,
  Calendar,
  Video,
  MapPin,
  Settings,
  DollarSign,
  PhoneCall,
  Check,
  X,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function DoctorDashboard() {
  const [activeTab, setActiveTab] = useState<'appointments' | 'consultations' | 'prescriptions' | 'labOrders' | 'practiceSettings' | 'verify'>('appointments');
  const [stats, setStats] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientHistory, setPatientHistory] = useState<any>(null);
  const [consentError, setConsentError] = useState<string | null>(null);

  // Practice & Emergency Settings State
  const [settings, setSettings] = useState({
    consultationFee: 800,
    isOnlineAvailable: true,
    isOfflineAvailable: true,
    isEmergencyAvailable: true,
    availableDays: 'Mon, Tue, Wed, Thu, Fri, Sat',
    availableTimeSlots: '09:00 AM - 01:00 PM, 05:00 PM - 09:00 PM',
    city: 'New Delhi',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Consultation form state
  const [symptoms, setSymptoms] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosisText, setDiagnosisText] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [savingConsultation, setSavingConsultation] = useState(false);

  // Prescription form state
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxInstructions, setRxInstructions] = useState('');
  const [rxItems, setRxItems] = useState<any[]>([
    { medicineName: 'Atorva 20mg Tablet', dosage: '20 mg', frequency: '0-0-1 (Night)', durationDays: 30, totalQuantity: 30, route: 'Oral' },
  ]);
  const [createdRx, setCreatedRx] = useState<any>(null);
  const [creatingRx, setCreatingRx] = useState(false);

  // Lab order form state
  const [labTests, setLabTests] = useState<any[]>([]);
  const [selectedTestId, setSelectedTestId] = useState('');
  const [labOrderNotes, setLabOrderNotes] = useState('');
  const [createdLabOrder, setCreatedLabOrder] = useState<any>(null);

  // Verification state
  const [verifyCode, setVerifyCode] = useState('RX-2026-904128');
  const [verificationResult, setVerificationResult] = useState<any>(null);

  useEffect(() => {
    fetchStats();
    fetchAppointments();
    fetchLabTests();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/doctors/dashboard-stats');
      setStats(res.data);
      if (res.data.settings) {
        setSettings((prev) => ({
          ...prev,
          consultationFee: res.data.settings.consultationFee ? Number(res.data.settings.consultationFee) : prev.consultationFee,
          isOnlineAvailable: res.data.settings.isOnlineAvailable ?? prev.isOnlineAvailable,
          isOfflineAvailable: res.data.settings.isOfflineAvailable ?? prev.isOfflineAvailable,
          isEmergencyAvailable: res.data.settings.isEmergencyAvailable ?? prev.isEmergencyAvailable,
          availableDays: res.data.settings.availableDays || prev.availableDays,
          availableTimeSlots: res.data.settings.availableTimeSlots || prev.availableTimeSlots,
          city: res.data.settings.city || prev.city,
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAppointments = async () => {
    setLoadingAppointments(true);
    try {
      const res = await api.get('/doctors/appointments');
      setAppointments(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const fetchLabTests = async () => {
    try {
      const res = await api.get('/lab/tests');
      setLabTests(res.data);
      if (res.data.length > 0) setSelectedTestId(res.data[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateAppointment = async (id: string, status: 'CONFIRMED' | 'REJECTED' | 'COMPLETED', notes?: string) => {
    try {
      await api.patch(`/doctors/appointments/${id}`, { status, doctorNotes: notes });
      alert(`Appointment marked as ${status}! Patient has been notified.`);
      fetchAppointments();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update appointment status');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.patch('/doctors/settings', settings);
      alert('Practice and Emergency Settings saved successfully!');
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleEmergency = async () => {
    const updated = !settings.isEmergencyAvailable;
    setSettings((prev) => ({ ...prev, isEmergencyAvailable: updated }));
    try {
      await api.patch('/doctors/settings', { isEmergencyAvailable: updated });
      fetchStats();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.get(`/doctors/search-patients?q=${searchQuery}`);
      setSearchResults(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectPatient = async (patient: any) => {
    setSelectedPatient(patient);
    setConsentError(null);
    setPatientHistory(null);

    try {
      const res = await api.get(`/doctors/patients/${patient.id}/medical-history`);
      setPatientHistory(res.data);
    } catch (err: any) {
      setConsentError(err.response?.data?.message || 'Access Denied: Patient has not granted active consent.');
    }
  };

  const handleSaveConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return alert('Please select a patient first.');
    setSavingConsultation(true);
    try {
      await api.post('/doctors/consultations', {
        patientId: selectedPatient.id,
        symptoms,
        clinicalNotes,
        diagnosisText,
        treatmentPlan,
      });
      alert('Consultation recorded and anchored to Hyperledger Fabric!');
      setSymptoms('');
      setClinicalNotes('');
      setDiagnosisText('');
      setTreatmentPlan('');
      handleSelectPatient(selectedPatient);
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error recording consultation');
    } finally {
      setSavingConsultation(false);
    }
  };

  const handleAddRxItem = () => {
    setRxItems([...rxItems, { medicineName: '', dosage: '', frequency: '1-0-1', durationDays: 5, totalQuantity: 10, route: 'Oral' }]);
  };

  const handleRemoveRxItem = (index: number) => {
    setRxItems(rxItems.filter((_, i) => i !== index));
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return alert('Please select a patient first.');
    setCreatingRx(true);
    try {
      const res = await api.post('/prescriptions', {
        patientId: selectedPatient.id,
        diagnosis: rxDiagnosis || 'General Clinical Consultation',
        instructions: rxInstructions,
        items: rxItems,
      });
      setCreatedRx(res.data);
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create prescription');
    } finally {
      setCreatingRx(false);
    }
  };

  const handleCreateLabOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return alert('Please select a patient first.');
    const test = labTests.find((t) => t.id === selectedTestId);
    if (!test) return alert('Select a lab test');

    try {
      const res = await api.post('/lab/orders', {
        patientId: selectedPatient.id,
        laboratoryId: test.laboratoryId,
        testId: test.id,
        clinicalNotes: labOrderNotes,
      });
      setCreatedLabOrder(res.data);
      alert('Lab Test Order placed successfully!');
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to order test');
    }
  };

  const handleVerifyDoc = async () => {
    try {
      const isRx = verifyCode.startsWith('RX');
      const endpoint = isRx ? `/prescriptions/verify/${verifyCode}` : `/lab/reports/verify/${verifyCode}`;
      const res = await api.get(endpoint);
      setVerificationResult(res.data);
    } catch (err: any) {
      setVerificationResult({ isAuthentic: false, message: 'Record not found' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400 flex items-center justify-center">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Doctor Clinical Workspace</h1>
              <p className="text-xs text-slate-400">Dr. Ananya Sharma, MD • Apollo Hospitals (MCI-DEL-48291)</p>
            </div>
          </div>
        </div>

        {/* Emergency Indicator & Toggle */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleToggleEmergency}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              settings.isEmergencyAvailable
                ? 'bg-rose-950/70 border-rose-600 text-rose-300 shadow-md shadow-rose-900/40 animate-pulse'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Zap className={`w-4 h-4 ${settings.isEmergencyAvailable ? 'text-rose-400' : 'text-slate-500'}`} />
            <span>
              {settings.isEmergencyAvailable ? 'Emergency Ready: Active' : 'Emergency Mode: Off'}
            </span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Earnings</div>
            <div className="text-sm font-bold text-emerald-400">₹{stats?.totalEarnings || 0}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Pending Appts</div>
            <div className="text-sm font-bold text-amber-400">{stats?.pendingAppointmentsCount || 0}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Consultations</div>
            <div className="text-sm font-bold text-teal-400">{stats?.totalConsultations || 1}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Prescriptions</div>
            <div className="text-sm font-bold text-sky-400">{stats?.totalPrescriptions || 1}</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6 overflow-x-auto pb-1">
        {[
          { key: 'appointments', label: 'Appointments & Consults', icon: Calendar },
          { key: 'consultations', label: 'Patient EMR & Notes', icon: Users },
          { key: 'prescriptions', label: 'Electronic Prescription (Rx)', icon: FilePlus },
          { key: 'labOrders', label: 'Order Diagnostic Tests', icon: FlaskConical },
          { key: 'practiceSettings', label: 'Practice & Emergency Settings', icon: Settings },
          { key: 'verify', label: 'Verify Documents', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-teal-400 text-teal-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace Body */}
      <div className="mt-6">
        {/* Tab 1: Appointments Management */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-800 gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">Patient Appointment Schedule</h2>
                  <p className="text-xs text-slate-400">
                    Review incoming appointment requests, accept/reject consultations, or launch live telehealth video rooms.
                  </p>
                </div>
                <button
                  onClick={fetchAppointments}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Refresh
                </button>
              </div>

              {loadingAppointments ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading appointments schedule...</div>
              ) : appointments.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No appointments scheduled yet. Patients booking online or offline consultations will appear here.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 mt-2">
                  {appointments.map((appt) => (
                    <div key={appt.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center space-x-3">
                          <span className="font-bold text-white text-sm">
                            {appt.patient?.user?.fullName || 'Rahul Sharma'}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {appt.patient?.patientIdCode || 'PAT-2026-8941'}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                              appt.status === 'CONFIRMED'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : appt.status === 'SCHEDULED'
                                ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                : appt.status === 'COMPLETED'
                                ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                : 'bg-rose-950 text-rose-400 border border-rose-800'
                            }`}
                          >
                            {appt.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5 text-teal-400" />
                            <span>
                              {new Date(appt.scheduledDate).toLocaleDateString('en-IN', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}{' '}
                              • {appt.scheduledTimeSlot}
                            </span>
                          </span>

                          <span className="flex items-center space-x-1">
                            {appt.consultationType === 'ONLINE' ? (
                              <span className="text-sky-400 flex items-center space-x-1">
                                <Video className="w-3.5 h-3.5" />
                                <span>Online Video Tele-Consult</span>
                              </span>
                            ) : (
                              <span className="text-teal-400 flex items-center space-x-1">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>In-Clinic Consultation</span>
                              </span>
                            )}
                          </span>

                          <span className="text-emerald-400 font-semibold">
                            Fee: ₹{Number(appt.consultationFee || 0)} ({appt.paymentStatus || 'PAID'})
                          </span>
                        </div>

                        {appt.reason && (
                          <div className="text-xs text-slate-300 bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                            <strong>Reason:</strong> {appt.reason}
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {appt.consultationType === 'ONLINE' && appt.meetingLink && (
                          <a
                            href={appt.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold shadow-md"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Launch Telehealth Video</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}

                        {appt.status === 'SCHEDULED' && (
                          <>
                            <button
                              onClick={() => handleUpdateAppointment(appt.id, 'CONFIRMED')}
                              className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept</span>
                            </button>
                            <button
                              onClick={() => handleUpdateAppointment(appt.id, 'REJECTED', 'Schedule conflict')}
                              className="flex items-center space-x-1 px-3 py-1.5 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded-xl text-xs font-semibold"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}

                        {appt.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleUpdateAppointment(appt.id, 'COMPLETED')}
                            className="flex items-center space-x-1 px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete Consultation</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Consultations & EMR */}
        {activeTab === 'consultations' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Patient Search & List */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-white mb-3">Search Patient Directory</h2>
              <form onSubmit={handleSearch} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="Patient ID (e.g. PAT-2026-8941) or Mobile"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                />
                <button type="submit" className="px-3.5 py-2 bg-teal-500 hover:bg-teal-400 text-white rounded-xl text-xs font-semibold">
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Quick demo patient launcher */}
              <div className="mb-4 p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                <div className="text-[11px] text-slate-400 font-semibold mb-1">Demo Patient:</div>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectPatient({
                      id: stats?.recentConsultations?.[0]?.patientId || 'patient-demo-id',
                      patientIdCode: 'PAT-2026-8941',
                      user: { fullName: 'Rahul Sharma', mobileNumber: '+91-9988776655' },
                    })
                  }
                  className="w-full text-left p-2 bg-slate-900 hover:bg-slate-800 rounded-lg text-teal-300 font-medium flex justify-between items-center"
                >
                  <span>Rahul Sharma (PAT-2026-8941)</span>
                  <span className="text-[10px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-800">Consent Granted</span>
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-semibold">Search Results:</div>
                  {searchResults.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => handleSelectPatient(p)}
                      className="cursor-pointer p-2.5 bg-slate-950 hover:bg-slate-800 rounded-xl border border-slate-800 text-xs transition-colors"
                    >
                      <div className="font-bold text-white">{p.user?.fullName}</div>
                      <div className="text-[10px] text-slate-400">ID: {p.patientIdCode} • {p.user?.mobileNumber}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Middle & Right: Medical History & Consultation Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Selected Patient Banner & Consent Gate */}
              {selectedPatient ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-base font-bold text-white">{selectedPatient.user?.fullName}</h2>
                      <div className="text-xs text-slate-400 font-mono">
                        Patient ID: {selectedPatient.patientIdCode} • ABHA: 91-4402-9812-7721
                      </div>
                    </div>
                    {consentError ? (
                      <span className="px-2.5 py-1 bg-rose-950 border border-rose-800 text-rose-400 text-xs rounded-full font-medium flex items-center space-x-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Consent Missing</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 bg-emerald-950 border border-emerald-800 text-emerald-400 text-xs rounded-full font-medium flex items-center space-x-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Active Patient Consent (ALL)</span>
                      </span>
                    )}
                  </div>

                  {consentError ? (
                    <div className="mt-4 p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-xs text-rose-300">
                      <strong>Zero-Trust Gatekeeping Active:</strong> {consentError}
                      <p className="mt-1 text-[11px] text-rose-400">
                        In accordance with the platform privacy framework, patient clinical records cannot be accessed without explicit patient authorization. The patient can grant access from their mobile application.
                      </p>
                    </div>
                  ) : patientHistory ? (
                    <div className="mt-4 space-y-4">
                      {/* Allergies Alert */}
                      {patientHistory.allergies?.length > 0 && (
                        <div className="p-3 bg-rose-950/30 border border-rose-800/60 rounded-xl text-xs text-rose-200">
                          <strong className="text-rose-400">⚠️ Known Allergies:</strong>{' '}
                          {patientHistory.allergies.map((a: any) => `${a.substance} (${a.reaction})`).join('; ')}
                        </div>
                      )}

                      {/* Timeline Preview */}
                      <div className="text-xs text-slate-400">
                        Past Prescriptions: <strong className="text-slate-200">{patientHistory.prescriptions?.length || 0}</strong> •
                        Lab Reports: <strong className="text-slate-200">{patientHistory.labOrders?.length || 0}</strong> •
                        Consultations: <strong className="text-slate-200">{patientHistory.consultations?.length || 0}</strong>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-900 border border-dashed border-slate-800 rounded-2xl text-xs text-slate-400">
                  Select a patient from the left panel to review authorized records or start a consultation.
                </div>
              )}

              {/* Consultation Note Editor */}
              {selectedPatient && !consentError && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-3">Record Clinical Consultation</h3>
                  <form onSubmit={handleSaveConsultation} className="space-y-4 text-xs">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Chief Symptoms & Complaints</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dyspnea, elevated evening blood pressure, fatigue"
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Clinical Observations & Vitals</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BP 142/90 mmHg, Pulse 76 bpm, BMI 26.2"
                        value={clinicalNotes}
                        onChange={(e) => setClinicalNotes(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">Diagnosis</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Essential Hypertension (Stage 1)"
                          value={diagnosisText}
                          onChange={(e) => setDiagnosisText(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">Treatment Plan & Follow-Up</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Statin therapy, diet modification, review in 30 days"
                          value={treatmentPlan}
                          onChange={(e) => setTreatmentPlan(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingConsultation}
                      className="px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl transition-all shadow-md"
                    >
                      {savingConsultation ? 'Recording on Ledger...' : 'Commit Consultation to Blockchain'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Electronic Prescription */}
        {activeTab === 'prescriptions' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-white mb-2">Create Cryptographically Anchored E-Prescription</h2>
            <p className="text-xs text-slate-400 mb-6">
              Prescription contents will be signed, assigned a tamper-evident SHA-256 hash, and registered on Hyperledger Fabric.
            </p>

            {createdRx ? (
              <div className="p-6 bg-slate-950 border border-emerald-800/80 rounded-2xl">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {createdRx.qrCodeUrl && (
                    <img src={createdRx.qrCodeUrl} alt="Prescription QR" className="w-40 h-40 bg-white p-2 rounded-xl" />
                  )}
                  <div className="text-xs space-y-1.5 flex-1">
                    <div className="text-sm font-bold text-emerald-400">Prescription Registered on Blockchain!</div>
                    <div>Prescription Code: <strong className="font-mono text-white">{createdRx.prescriptionCode}</strong></div>
                    <div>Patient: {createdRx.patient?.user?.fullName} ({createdRx.patient?.patientIdCode})</div>
                    <div>Prescribing Doctor: {createdRx.doctor?.user?.fullName}</div>
                    <div className="text-[10px] font-mono break-all text-slate-400">Document Hash: {createdRx.documentHash}</div>
                    <div className="text-[10px] font-mono text-emerald-400">Fabric Tx: {createdRx.blockchainTxId}</div>
                    <div className="pt-2">
                      <button
                        onClick={() => setCreatedRx(null)}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs"
                      >
                        Create Another Prescription
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreatePrescription} className="space-y-5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Clinical Diagnosis</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Essential Hypertension & Dyslipidemia"
                      value={rxDiagnosis}
                      onChange={(e) => setRxDiagnosis(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">General Patient Instructions</label>
                    <input
                      type="text"
                      placeholder="e.g. Take medicines after food. Low sodium diet."
                      value={rxInstructions}
                      onChange={(e) => setRxInstructions(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                {/* Medicine Items */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white text-xs">Prescribed Medicines:</span>
                    <button
                      type="button"
                      onClick={handleAddRxItem}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-teal-400 rounded-lg flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  {rxItems.map((item, idx) => (
                    <div key={idx} className="p-3 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-slate-400">Medicine Name</label>
                        <input
                          type="text"
                          required
                          value={item.medicineName}
                          onChange={(e) => {
                            const copy = [...rxItems];
                            copy[idx].medicineName = e.target.value;
                            setRxItems(copy);
                          }}
                          placeholder="e.g. Atorva 20mg"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Dosage</label>
                        <input
                          type="text"
                          required
                          value={item.dosage}
                          onChange={(e) => {
                            const copy = [...rxItems];
                            copy[idx].dosage = e.target.value;
                            setRxItems(copy);
                          }}
                          placeholder="20 mg"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Frequency</label>
                        <input
                          type="text"
                          required
                          value={item.frequency}
                          onChange={(e) => {
                            const copy = [...rxItems];
                            copy[idx].frequency = e.target.value;
                            setRxItems(copy);
                          }}
                          placeholder="1-0-1"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Total Qty</label>
                        <input
                          type="number"
                          required
                          value={item.totalQuantity}
                          onChange={(e) => {
                            const copy = [...rxItems];
                            copy[idx].totalQuantity = parseInt(e.target.value) || 1;
                            setRxItems(copy);
                          }}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>
                      <div className="flex justify-end pt-3">
                        {rxItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRxItem(idx)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={creatingRx || !selectedPatient}
                  className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-teal-500/20"
                >
                  {creatingRx ? 'Signing & Anchoring to Ledger...' : 'Generate & Anchor E-Prescription'}
                </button>
                {!selectedPatient && <span className="text-rose-400 ml-3 text-xs">* Select a patient first</span>}
              </form>
            )}
          </div>
        )}

        {/* Tab 4: Order Lab Tests */}
        {activeTab === 'labOrders' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-white mb-2">Order Diagnostic Pathology Test</h2>
            <p className="text-xs text-slate-400 mb-6">
              Create an authorized laboratory test order assigned to an accredited pathology facility.
            </p>

            <form onSubmit={handleCreateLabOrder} className="space-y-4 max-w-xl text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Select Diagnostic Test</label>
                <select
                  value={selectedTestId}
                  onChange={(e) => setSelectedTestId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-teal-500"
                >
                  {labTests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.testName} ({t.testCode}) — ₹{t.price} [{t.laboratory?.labName}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Clinical Indication / Notes for Pathologist</label>
                <textarea
                  rows={3}
                  value={labOrderNotes}
                  onChange={(e) => setLabOrderNotes(e.target.value)}
                  placeholder="e.g. Patient presents with borderline hypertension. Evaluate baseline lipid profile prior to pharmacotherapy."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedPatient}
                className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
              >
                Send Test Requisition to Lab
              </button>
              {!selectedPatient && <span className="text-rose-400 ml-3 text-xs">* Select a patient first</span>}
            </form>
          </div>
        )}

        {/* Tab 5: Practice & Emergency Settings */}
        {activeTab === 'practiceSettings' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-3xl">
            <div className="flex items-center space-x-3 pb-4 border-b border-slate-800 mb-6">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400 flex items-center justify-center">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Consultation Fees & Availability Configuration</h2>
                <p className="text-xs text-slate-400">
                  Configure your consultation pricing, online/clinic modes, available time slots, and emergency status.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
              {/* Emergency Availability Toggle */}
              <div className="p-4 bg-slate-950 border border-rose-900/60 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-rose-300 flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-rose-400" />
                    <span>Immediate Emergency Consultations</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    When enabled, patients searching for urgent medical assistance can discover you under Emergency Doctors for immediate tele-triage.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-4">
                  <input
                    type="checkbox"
                    checked={settings.isEmergencyAvailable}
                    onChange={(e) => setSettings({ ...settings, isEmergencyAvailable: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                </label>
              </div>

              {/* Consultation Charges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-medium mb-1 flex items-center space-x-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Consultation Fee (₹ INR)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={settings.consultationFee}
                    onChange={(e) => setSettings({ ...settings, consultationFee: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-teal-400" />
                    <span>Practice City</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.city}
                    onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Consultation Modes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.isOnlineAvailable}
                    onChange={(e) => setSettings({ ...settings, isOnlineAvailable: e.target.checked })}
                    className="w-4 h-4 text-teal-500 rounded bg-slate-900 border-slate-700"
                  />
                  <div>
                    <span className="font-bold text-white block">Enable Online Video Consults</span>
                    <span className="text-[11px] text-slate-400">Patients can book video appointments with automated links.</span>
                  </div>
                </label>

                <label className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.isOfflineAvailable}
                    onChange={(e) => setSettings({ ...settings, isOfflineAvailable: e.target.checked })}
                    className="w-4 h-4 text-teal-500 rounded bg-slate-900 border-slate-700"
                  />
                  <div>
                    <span className="font-bold text-white block">Enable In-Clinic Visits</span>
                    <span className="text-[11px] text-slate-400">Patients can book physical consultations at your clinic.</span>
                  </div>
                </label>
              </div>

              {/* Working Days & Hours */}
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Available Consultation Days</label>
                  <input
                    type="text"
                    value={settings.availableDays}
                    onChange={(e) => setSettings({ ...settings, availableDays: e.target.value })}
                    placeholder="e.g. Mon, Tue, Wed, Thu, Fri, Sat"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Available Consultation Time Slots</label>
                  <input
                    type="text"
                    value={settings.availableTimeSlots}
                    onChange={(e) => setSettings({ ...settings, availableTimeSlots: e.target.value })}
                    placeholder="e.g. 09:00 AM - 01:00 PM, 05:00 PM - 09:00 PM"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
              >
                {savingSettings ? 'Saving Settings...' : 'Save Practice & Availability Settings'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 6: Document Verification */}
        {activeTab === 'verify' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl">
            <h2 className="text-base font-bold text-white mb-2">Verify Medical Document Integrity</h2>
            <p className="text-xs text-slate-400 mb-6">
              Verify any prescription or lab report against Hyperledger Fabric ledger to detect unauthorized tampering.
            </p>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="RX-2026-904128 or LBR-2026-339102"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
              />
              <button
                onClick={handleVerifyDoc}
                className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl text-xs shadow-md"
              >
                Verify
              </button>
            </div>

            {verificationResult && (
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1.5">
                <div className="flex items-center space-x-2">
                  {verificationResult.isAuthentic ? (
                    <span className="text-emerald-400 font-bold flex items-center space-x-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ledger Verified Authentic</span>
                    </span>
                  ) : (
                    <span className="text-rose-400 font-bold flex items-center space-x-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>Document Tampered or Not Found</span>
                    </span>
                  )}
                </div>
                <div>Status: <strong className="text-white">{verificationResult.status || verificationResult.verificationResult}</strong></div>
                {verificationResult.documentHash && (
                  <div className="text-[10px] font-mono break-all text-slate-400">Hash: {verificationResult.documentHash}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
