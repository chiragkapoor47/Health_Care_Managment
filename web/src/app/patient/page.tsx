'use client';

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  FileText,
  ShieldCheck,
  Bot,
  Calendar,
  AlertCircle,
  Clock,
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  QrCode,
  AlertTriangle,
  Stethoscope,
  FlaskConical,
  Pill,
  Search,
  Bell,
  MapPin,
  Video,
  CreditCard,
  Truck,
  Sparkles,
  PhoneCall,
  Check,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function PatientDashboard() {
  const [activeTab, setActiveTab] = useState<
    'records' | 'doctors' | 'emergency' | 'diagnostics' | 'pharmacyOrders' | 'insurance' | 'consent' | 'aiAssistant'
  >('records');

  const [dashboard, setDashboard] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [labTests, setLabTests] = useState<any[]>([]);
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Doctor Search & Booking State
  const [doctorSearch, setDoctorSearch] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('ALL');
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState<any>(null);
  const [bookingDate, setBookingDate] = useState('2026-11-03');
  const [bookingSlot, setBookingSlot] = useState('10:30 AM');
  const [consultationType, setConsultationType] = useState<'IN_PERSON' | 'ONLINE'>('IN_PERSON');
  const [bookingReason, setBookingReason] = useState('Routine review and prescription refill');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Lab Booking State
  const [selectedLabTest, setSelectedLabTest] = useState<any>(null);
  const [labOrderType, setLabOrderType] = useState<'LAB_VISIT' | 'HOME_COLLECTION'>('HOME_COLLECTION');
  const [collectionSlot, setCollectionSlot] = useState('08:00 AM - 10:00 AM');
  const [collectionAddress, setCollectionAddress] = useState('');
  const [bookingLabLoading, setBookingLabLoading] = useState(false);

  // Medicine Ordering State
  const [selectedPrescriptionForOrder, setSelectedPrescriptionForOrder] = useState<any>(null);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState('');
  const [deliveryType, setDeliveryType] = useState<'HOME_DELIVERY' | 'STORE_PICKUP'>('HOME_DELIVERY');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [useGenericSubstitutes, setUseGenericSubstitutes] = useState(true);
  const [orderingMedicineLoading, setOrderingMedicineLoading] = useState(false);

  // Consent Grant State
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [consentScope, setConsentScope] = useState('ALL');
  const [consentDays, setConsentDays] = useState(30);
  const [grantingConsent, setGrantingConsent] = useState(false);

  // AI Chat State
  const [chatMessages, setChatMessages] = useState<Array<{
    role: 'user' | 'assistant';
    text: string;
    sources?: string[];
    disclaimer?: string;
    isEmergency?: boolean;
  }>>([
    {
      role: 'assistant',
      text: 'Hello Rahul! I am your AI Medical Assistant grounded in your verified health records. You can ask me to explain your recent lipid test, check your active medications, or review your documented allergies.',
      disclaimer: 'DISCLAIMER: This assistant is for educational and record navigation purposes only. It does not provide diagnoses or prescribe medications.',
    },
  ]);
  const [userInput, setUserInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchDashboard();
    fetchDoctors();
    fetchLabTests();
    fetchPharmacies();
    fetchNotifications();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/patients/dashboard');
      setDashboard(res.data);
      if (res.data?.address && !collectionAddress) {
        setCollectionAddress(res.data.address);
        setDeliveryAddress(res.data.address);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/patients/doctors');
      setDoctors(res.data);
      if (res.data.length > 0) setSelectedDoctorId(res.data[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLabTests = async () => {
    try {
      const res = await api.get('/lab/tests');
      setLabTests(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPharmacies = async () => {
    try {
      const res = await api.get('/pharmacy/list');
      setPharmacies(res.data);
      if (res.data.length > 0) setSelectedPharmacyId(res.data[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/patients/notifications');
      setNotifications(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorForBooking) return alert('Select a doctor first');
    setBookingLoading(true);
    try {
      await api.post('/patients/appointments', {
        doctorId: selectedDoctorForBooking.id,
        scheduledDate: bookingDate,
        slotTime: bookingSlot,
        consultationType,
        reason: bookingReason,
      });
      alert(`Appointment successfully confirmed with Dr. ${selectedDoctorForBooking.user?.fullName}!`);
      setSelectedDoctorForBooking(null);
      fetchDashboard();
      fetchNotifications();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to book appointment');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleBookLabTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLabTest) return alert('Select a lab test first');
    setBookingLabLoading(true);
    try {
      await api.post('/patients/lab-orders', {
        testId: selectedLabTest.id,
        laboratoryId: selectedLabTest.laboratoryId,
        orderType: labOrderType,
        collectionSlot,
        collectionAddress,
        clinicalNotes: `Patient booking via portal (${labOrderType})`,
      });
      alert(`Test booking confirmed! Code generated.`);
      setSelectedLabTest(null);
      fetchDashboard();
      fetchNotifications();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to book test');
    } finally {
      setBookingLabLoading(false);
    }
  };

  const handleOrderMedicines = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPrescriptionForOrder || !selectedPharmacyId) return alert('Select prescription and pharmacy');
    setOrderingMedicineLoading(true);
    try {
      await api.post('/patients/medicine-orders', {
        prescriptionId: selectedPrescriptionForOrder.id,
        pharmacyId: selectedPharmacyId,
        orderType: deliveryType,
        deliveryAddress,
        useGenericSubstitutes,
      });
      alert('Medicine order placed successfully with pharmacy! Generic savings applied.');
      setSelectedPrescriptionForOrder(null);
      fetchDashboard();
      fetchNotifications();
      setActiveTab('pharmacyOrders');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to place medicine order');
    } finally {
      setOrderingMedicineLoading(false);
    }
  };

  const handleGrantConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId) return alert('Please select a doctor');
    setGrantingConsent(true);
    try {
      await api.post('/consent/grant', {
        doctorId: selectedDoctorId,
        scope: consentScope,
        durationDays: consentDays,
      });
      alert('Consent granted and anchored on Hyperledger Fabric!');
      fetchDashboard();
      fetchNotifications();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to grant consent');
    } finally {
      setGrantingConsent(false);
    }
  };

  const handleRevokeConsent = async (consentId: string) => {
    if (!confirm('Are you sure you want to revoke this consent immediately? The doctor will lose all access.')) return;
    try {
      await api.put(`/consent/revoke/${consentId}`);
      alert('Consent revoked and updated on blockchain ledger!');
      fetchDashboard();
      fetchNotifications();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to revoke consent');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || aiLoading) return;

    const q = userInput;
    setUserInput('');
    setChatMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAiLoading(true);

    try {
      const res = await api.post('/ai-assistant/chat', { question: q });
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources,
          disclaimer: res.data.disclaimer,
          isEmergency: res.data.isEmergency,
        },
      ]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Unable to connect to the medical assistant service at the moment.',
          disclaimer: 'Please consult your doctor directly.',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const filteredDoctors = doctors.filter((doc) => {
    if (activeTab === 'emergency' && !doc.isEmergencyAvailable) return false;
    if (selectedSpecialization !== 'ALL' && !doc.specialization?.toLowerCase().includes(selectedSpecialization.toLowerCase()))
      return false;
    if (
      doctorSearch &&
      !doc.user?.fullName?.toLowerCase().includes(doctorSearch.toLowerCase()) &&
      !doc.specialization?.toLowerCase().includes(doctorSearch.toLowerCase()) &&
      !doc.hospitalClinicName?.toLowerCase().includes(doctorSearch.toLowerCase())
    )
      return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Profile Header & Emergency Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 shadow-xl relative overflow-hidden">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-sky-500/20">
            {dashboard?.user?.fullName?.charAt(0) || 'R'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white">{dashboard?.user?.fullName || 'Rahul Sharma'}</h1>
              <span className="text-xs bg-sky-950 border border-sky-800 text-sky-400 px-2.5 py-0.5 rounded-full font-mono">
                {dashboard?.patientIdCode || 'PAT-2026-8941'}
              </span>
              <span className="text-[10px] bg-emerald-950 border border-emerald-800 text-emerald-400 px-2 py-0.5 rounded-full font-semibold">
                PM-JAY Eligible
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
              <span>ABHA: <strong className="text-slate-200 font-mono">{dashboard?.abhaId || '91-4402-9812-7721'}</strong></span>
              <span>Blood Group: <strong className="text-slate-200">B+</strong></span>
              <span>Aadhaar: <strong className="text-slate-200 font-mono">{dashboard?.aadhaarMasked || 'XXXX-XXXX-8941'}</strong></span>
              <span>City: <strong className="text-slate-200">{dashboard?.city || 'New Delhi'}</strong></span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Conditions: <span className="text-amber-300 font-medium">{dashboard?.existingConditions || 'Primary Hypertension, Dyslipidemia'}</span>
            </div>
          </div>
        </div>

        {/* Right Action Icons: Notification Bell & Zero-Trust Badge */}
        <div className="flex items-center space-x-3">
          {/* Notification Button */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-2xl transition-all relative"
            >
              <Bell className="w-5 h-5 text-sky-400" />
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
                  {notifications.filter((n) => !n.isRead).length}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 p-4 max-h-96 overflow-y-auto">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800 mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live System Notifications</h3>
                  <span className="text-[10px] text-slate-500 font-mono">{notifications.length} alerts</span>
                </div>
                {notifications.length === 0 ? (
                  <div className="text-xs text-slate-400 text-center py-4">No notifications yet.</div>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-xs">
                        <div className="font-semibold text-sky-300 text-[11px] flex justify-between">
                          <span>{n.title}</span>
                          <span className="text-[9px] text-slate-500">{new Date(n.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div className="text-xs">
              <div className="font-bold text-emerald-400">Zero-Trust Protected</div>
              <div className="text-[10px] text-slate-400">Patient-Sovereign Access</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-8 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { key: 'records', label: 'My Health Records', icon: FileText },
          { key: 'doctors', label: 'Doctor Discovery & Booking', icon: Stethoscope },
          { key: 'emergency', label: '🚨 Emergency Doctors', icon: AlertCircle },
          { key: 'diagnostics', label: 'Book Diagnostic Tests', icon: FlaskConical },
          { key: 'pharmacyOrders', label: 'Medicine Orders & Generics', icon: Pill, count: dashboard?.medicineOrders?.length },
          { key: 'insurance', label: 'Insurance & PM-JAY', icon: CreditCard },
          { key: 'consent', label: 'Consent Control', icon: ShieldCheck, count: dashboard?.consents?.filter((c: any) => c.status === 'ACTIVE').length },
          { key: 'aiAssistant', label: 'AI Health Assistant', icon: Bot },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-1.5 px-3.5 py-2.5 rounded-t-xl transition-all whitespace-nowrap border-b-2 ${
                isActive
                  ? tab.key === 'emergency'
                    ? 'border-rose-500 text-rose-400 bg-rose-950/20'
                    : 'border-sky-400 text-sky-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="px-1.5 py-0.2 bg-sky-500 text-white rounded-full text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: RECORDS */}
      {activeTab === 'records' && (
        <div className="mt-6 space-y-6">
          {/* Active Prescriptions */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                <FileText className="w-4 h-4 text-sky-400" />
                <span>Verifiable Electronic Prescriptions</span>
              </h2>
              <span className="text-xs text-slate-400">Click &quot;Order Medicines&quot; to purchase with generic options</span>
            </div>

            {dashboard?.prescriptions?.map((rx: any) => (
              <div key={rx.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <span className="font-mono font-bold text-sky-400 text-sm">{rx.prescriptionCode}</span>
                    <span className="ml-2 text-slate-400">Prescribed by Dr. {rx.doctor?.user?.fullName}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                      {rx.status}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(rx.prescriptionDate).toLocaleDateString()}</span>
                    <button
                      onClick={() => {
                        setSelectedPrescriptionForOrder(rx);
                        setActiveTab('pharmacyOrders');
                      }}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition-all flex items-center space-x-1"
                    >
                      <Pill className="w-3.5 h-3.5" />
                      <span>Order Medicines</span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div className="sm:col-span-2 space-y-2">
                    <div className="font-semibold text-slate-300">Diagnosis: {rx.diagnosis}</div>
                    <div className="space-y-1">
                      {rx.items?.map((item: any) => (
                        <div key={item.id} className="p-2 bg-slate-900 rounded-lg text-slate-200">
                          <strong>{item.medicineName}</strong> {item.dosage} — {item.frequency} ({item.durationDays} days)
                          <div className="text-[10px] text-slate-400">Notes: {item.specialNotes || 'Take as instructed'}</div>
                        </div>
                      ))}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 break-all">Blockchain Hash: {rx.documentHash}</div>
                  </div>

                  {rx.qrCodeUrl && (
                    <div className="flex flex-col items-center">
                      <img src={rx.qrCodeUrl} alt="Prescription QR" className="w-24 h-24 bg-white p-1 rounded-xl" />
                      <span className="text-[9px] text-slate-400 mt-1 font-mono">Pharmacist Verification QR</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pathology Reports */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
              <FlaskConical className="w-4 h-4 text-indigo-400" />
              <span>Finalized Diagnostic Pathology Reports</span>
            </h2>

            {dashboard?.labOrders?.map((order: any) => (
              <div key={order.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <span className="font-bold text-white text-sm">{order.test?.testName}</span>
                    <span className="ml-2 text-slate-400">({order.laboratory?.labName})</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                      {order.status}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(order.orderedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {order.report && (
                  <div className="mt-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                      {order.report.results?.map((res: any) => (
                        <div key={res.id} className="p-2 bg-slate-900 rounded-lg">
                          <div className="text-[11px] text-slate-400">{res.parameterName}</div>
                          <div className="text-sm font-bold text-white flex items-center justify-between">
                            <span>{res.measuredValue} <span className="text-xs font-normal text-slate-400">{res.unit}</span></span>
                            {res.flag && res.flag !== 'NORMAL' ? (
                              <span className="text-[9px] bg-rose-950 text-rose-400 px-1.5 py-0.5 rounded border border-rose-800 font-bold">
                                {res.flag}
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded">NORMAL</span>
                            )}
                          </div>
                          <div className="text-[9px] text-slate-500">Ref: {res.referenceRange}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2 & 3: DOCTOR DISCOVERY & EMERGENCY CONSULTATION */}
      {(activeTab === 'doctors' || activeTab === 'emergency') && (
        <div className="mt-6 space-y-6">
          {activeTab === 'emergency' && (
            <div className="p-4 bg-rose-950/70 border border-rose-700/80 rounded-2xl text-rose-200 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Emergency Medical Assistance Notice</h3>
                  <p className="text-[11px] text-rose-300">
                    If this is a life-threatening emergency, immediately call India Emergency Services <strong>112</strong> or Ambulance <strong>102</strong>.
                  </p>
                </div>
              </div>
              <div className="text-[11px] font-mono bg-rose-900/60 px-3 py-1.5 rounded-xl border border-rose-700 font-bold whitespace-nowrap">
                Live Emergency Roster Active
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={doctorSearch}
                onChange={(e) => setDoctorSearch(e.target.value)}
                placeholder="Search by doctor name, specialty (Cardiology, Ortho), or hospital..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <select
                value={selectedSpecialization}
                onChange={(e) => setSelectedSpecialization(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none"
              >
                <option value="ALL">All Specialties</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Internal Medicine">Internal Medicine / Diabetology</option>
                <option value="Orthopedics">Orthopedics</option>
              </select>
            </div>
          </div>

          {/* Doctor Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-sky-500/50 transition-all flex flex-col justify-between text-xs"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-white text-sm">{doc.user?.fullName}</h3>
                      <div className="text-sky-400 font-medium text-[11px]">{doc.specialization}</div>
                    </div>
                    {doc.isEmergencyAvailable && (
                      <span className="bg-rose-950 text-rose-400 border border-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <span className="w-1.5 h-1.5 bg-rose-400 rounded-full" /> Emergency Ready
                      </span>
                    )}
                  </div>

                  <div className="text-slate-400 space-y-1 mt-2 text-[11px]">
                    <div>🏥 {doc.hospitalClinicName}</div>
                    <div>📍 {doc.city || 'New Delhi'} • {doc.experienceYears} Years Experience</div>
                    <div>💰 Consultation Fee: <strong className="text-emerald-400 font-mono">₹{Number(doc.consultationFee).toFixed(2)}</strong></div>
                    <div>★ {doc.rating || 4.8} / 5.0 Rating</div>
                  </div>

                  <div className="mt-3 flex gap-2 text-[10px]">
                    {doc.isOnlineAvailable && (
                      <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded flex items-center gap-1">
                        <Video className="w-3 h-3 text-sky-400" /> Video Tele-Consult
                      </span>
                    )}
                    {doc.isOfflineAvailable && (
                      <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" /> Clinic Visit
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedDoctorForBooking(doc);
                      setConsultationType('IN_PERSON');
                    }}
                    className="flex-1 py-2 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-xs transition-all shadow-md shadow-sky-500/20"
                  >
                    Book Appointment
                  </button>
                  {doc.isOnlineAvailable && (
                    <button
                      onClick={() => {
                        setSelectedDoctorForBooking(doc);
                        setConsultationType('ONLINE');
                      }}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold rounded-xl text-xs transition-all border border-slate-700"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Booking Modal */}
          {selectedDoctorForBooking && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-xs">
                <h3 className="text-sm font-bold text-white mb-2">
                  Confirm Consultation with Dr. {selectedDoctorForBooking.user?.fullName}
                </h3>
                <p className="text-slate-400 mb-4">
                  {selectedDoctorForBooking.specialization} • Fee: ₹{Number(selectedDoctorForBooking.consultationFee).toFixed(2)}
                </p>

                <form onSubmit={handleBookAppointment} className="space-y-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Consultation Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConsultationType('IN_PERSON')}
                        className={`py-2 rounded-xl font-medium border text-center ${
                          consultationType === 'IN_PERSON'
                            ? 'bg-sky-500 text-white border-sky-400'
                            : 'bg-slate-950 text-slate-300 border-slate-800'
                        }`}
                      >
                        Clinic Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConsultationType('ONLINE')}
                        className={`py-2 rounded-xl font-medium border text-center ${
                          consultationType === 'ONLINE'
                            ? 'bg-sky-500 text-white border-sky-400'
                            : 'bg-slate-950 text-slate-300 border-slate-800'
                        }`}
                      >
                        Online Video Call
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Date</label>
                    <input
                      type="date"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Time Slot</label>
                    <select
                      value={bookingSlot}
                      onChange={(e) => setBookingSlot(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="09:30 AM">09:30 AM</option>
                      <option value="10:30 AM">10:30 AM</option>
                      <option value="11:30 AM">11:30 AM</option>
                      <option value="05:30 PM">05:30 PM</option>
                      <option value="06:30 PM">06:30 PM</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Reason for Visit</label>
                    <input
                      type="text"
                      value={bookingReason}
                      onChange={(e) => setBookingReason(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                    <span>Total Consultation Fee:</span>
                    <strong className="text-emerald-400 font-mono text-sm">₹{Number(selectedDoctorForBooking.consultationFee).toFixed(2)}</strong>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDoctorForBooking(null)}
                      className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-semibold rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bookingLoading}
                      className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/20"
                    >
                      {bookingLoading ? 'Confirming...' : 'Pay & Confirm'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DIAGNOSTIC LAB TEST BOOKING */}
      {activeTab === 'diagnostics' && (
        <div className="mt-6 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-indigo-400" />
              <span>Diagnostic Test Catalogue & Direct Booking</span>
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Search tests across NABL accredited labs. Compare prices, preparation guidelines, and book with Home Sample Collection.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {labTests.map((t) => (
                <div key={t.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between text-xs">
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-white text-sm">{t.testName}</span>
                      <span className="font-mono text-indigo-400 font-bold">₹{Number(t.price).toFixed(2)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mb-2">Category: {t.category} • Turnaround: {t.turnaroundHours} hrs</div>
                    <p className="text-[11px] text-slate-300">{t.description}</p>
                    <div className="mt-2 text-[10px] text-amber-300">⚠️ Prep: {t.preparationNotes || 'No special fasting required'}</div>
                  </div>

                  <button
                    onClick={() => setSelectedLabTest(t)}
                    className="mt-4 w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-all shadow-md shadow-indigo-600/20"
                  >
                    Book Diagnostic Test
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Lab Booking Modal */}
          {selectedLabTest && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-xs">
                <h3 className="text-sm font-bold text-white mb-1">Book {selectedLabTest.testName}</h3>
                <p className="text-slate-400 mb-4">Sample Type: {selectedLabTest.sampleType}</p>

                <form onSubmit={handleBookLabTest} className="space-y-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Sample Collection Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setLabOrderType('HOME_COLLECTION')}
                        className={`py-2 rounded-xl font-medium border text-center ${
                          labOrderType === 'HOME_COLLECTION'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-300 border-slate-800'
                        }`}
                      >
                        Home Collection (+₹150)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLabOrderType('LAB_VISIT')}
                        className={`py-2 rounded-xl font-medium border text-center ${
                          labOrderType === 'LAB_VISIT'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-300 border-slate-800'
                        }`}
                      >
                        Visit Diagnostic Lab
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Preferred Collection Slot</label>
                    <select
                      value={collectionSlot}
                      onChange={(e) => setCollectionSlot(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="07:00 AM - 08:30 AM">07:00 AM - 08:30 AM (Fasting)</option>
                      <option value="08:30 AM - 10:00 AM">08:30 AM - 10:00 AM</option>
                      <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                      <option value="04:00 PM - 06:00 PM">04:00 PM - 06:00 PM</option>
                    </select>
                  </div>

                  {labOrderType === 'HOME_COLLECTION' && (
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Sample Pickup Address</label>
                      <input
                        type="text"
                        value={collectionAddress}
                        onChange={(e) => setCollectionAddress(e.target.value)}
                        placeholder="House / Flat / Street address"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  )}

                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                    <span>Total Amount Payable:</span>
                    <strong className="text-emerald-400 font-mono text-sm">
                      ₹{(Number(selectedLabTest.price) + (labOrderType === 'HOME_COLLECTION' ? 150 : 0)).toFixed(2)}
                    </strong>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedLabTest(null)}
                      className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-semibold rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bookingLabLoading}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/20"
                    >
                      {bookingLabLoading ? 'Confirming...' : 'Book Diagnostic Order'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PHARMACY ORDERS & GENERIC RECOMMENDATIONS */}
      {activeTab === 'pharmacyOrders' && (
        <div className="mt-6 space-y-6">
          {/* Prescription Order Launcher */}
          {selectedPrescriptionForOrder && (
            <div className="bg-amber-950/40 border border-amber-800/80 rounded-2xl p-6 shadow-xl text-xs">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-white text-sm">
                    Order Medicines for Prescription {selectedPrescriptionForOrder.prescriptionCode}
                  </h3>
                  <p className="text-slate-400">Diagnosis: {selectedPrescriptionForOrder.diagnosis}</p>
                </div>
                <button
                  onClick={() => setSelectedPrescriptionForOrder(null)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 bg-slate-950/90 rounded-xl border border-slate-800 mb-4">
                <div className="font-semibold text-sky-400 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Generic Medicine Substitution Recommendation
                </div>
                <p className="text-[11px] text-slate-300">
                  Switching to certified Jan Aushadhi generic equivalents (identical active formulation & strength) reduces your medicine bill by <strong>up to 60-70%</strong>.
                </p>
                <label className="flex items-center space-x-2 mt-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useGenericSubstitutes}
                    onChange={(e) => setUseGenericSubstitutes(e.target.checked)}
                    className="rounded text-sky-500 focus:ring-0"
                  />
                  <span className="text-slate-200 font-semibold text-[11px]">
                    Opt-in for Affordable Generic Alternatives where available
                  </span>
                </label>
              </div>

              <form onSubmit={handleOrderMedicines} className="space-y-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Select Fulfilling Pharmacy</label>
                  <select
                    value={selectedPharmacyId}
                    onChange={(e) => setSelectedPharmacyId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    {pharmacies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.pharmacyName} — License: {p.drugLicenseNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Fulfillment Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryType('HOME_DELIVERY')}
                      className={`py-2 rounded-xl font-medium border text-center ${
                        deliveryType === 'HOME_DELIVERY'
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      Home Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType('STORE_PICKUP')}
                      className={`py-2 rounded-xl font-medium border text-center ${
                        deliveryType === 'STORE_PICKUP'
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      Store Pickup
                    </button>
                  </div>
                </div>

                {deliveryType === 'HOME_DELIVERY' && (
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Delivery Address</label>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Delivery address"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={orderingMedicineLoading}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-amber-500/20"
                >
                  {orderingMedicineLoading ? 'Placing Order...' : 'Confirm Medicine Order & Dispatch'}
                </button>
              </form>
            </div>
          )}

          {/* Active Orders List */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
              <Truck className="w-4 h-4 text-amber-400" />
              <span>Medicine Delivery & Order History</span>
            </h2>

            {(!dashboard?.medicineOrders || dashboard.medicineOrders.length === 0) ? (
              <div className="text-xs text-slate-400 text-center py-6">
                No medicine orders yet. Select an active prescription to order medicines directly.
              </div>
            ) : (
              <div className="space-y-4">
                {dashboard.medicineOrders.map((ord: any) => (
                  <div key={ord.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <span className="font-mono font-bold text-amber-400 text-sm">{ord.orderCode}</span>
                        <span className="ml-2 text-slate-300 font-medium">({ord.pharmacy?.pharmacyName})</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                          {ord.status}
                        </span>
                        <span className="text-[10px] text-slate-400">{new Date(ord.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <div className="font-semibold text-slate-300">Items:</div>
                        {ord.items?.map((it: any) => (
                          <div key={it.id} className="p-2 bg-slate-900 rounded-lg text-slate-200 flex justify-between">
                            <div>
                              <strong>{it.medicineName}</strong> (Qty: {it.quantity})
                              {it.isGenericSubstituted && (
                                <span className="ml-2 text-[9px] bg-emerald-950 text-emerald-400 px-1.5 py-0.2 rounded font-mono">
                                  Generic Alternative
                                </span>
                              )}
                            </div>
                            <span className="font-mono font-bold">₹{Number(it.totalPrice).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1 text-[11px]">
                        <div>Delivery Mode: <strong className="text-white">{ord.orderType}</strong></div>
                        <div>Total Paid: <strong className="text-emerald-400 font-mono">₹{Number(ord.totalAmount).toFixed(2)}</strong></div>
                        {Number(ord.savingsAmount) > 0 && (
                          <div className="text-emerald-400 font-bold">Generic Savings: ₹{Number(ord.savingsAmount).toFixed(2)}</div>
                        )}
                        {ord.deliveryPersonName && (
                          <div className="text-sky-300 mt-2">
                            Courier: {ord.deliveryPersonName} ({ord.deliveryPersonContact})
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: INSURANCE & AYUSHMAN BHARAT */}
      {activeTab === 'insurance' && (
        <div className="mt-6 space-y-6 text-xs">
          {/* PM-JAY Ayushman Bharat Card */}
          <div className="bg-gradient-to-r from-amber-950/60 to-emerald-950/60 border border-amber-700/60 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  Government of India • National Health Authority
                </span>
                <h2 className="text-lg font-extrabold text-white mt-1">Ayushman Bharat (PM-JAY) Golden Card</h2>
                <div className="mt-2 text-sm font-mono text-emerald-400 font-bold">
                  ID: {dashboard?.pmjayId || 'PMJAY-DEL-2024-99881'}
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-lg">
                ₹5L
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-[11px]">
              <div>
                <div className="text-slate-400">Beneficiary Name</div>
                <div className="font-bold text-white">{dashboard?.user?.fullName}</div>
              </div>
              <div>
                <div className="text-slate-400">Gender / DOB</div>
                <div className="font-bold text-white">{dashboard?.gender} • {new Date(dashboard?.dateOfBirth).toLocaleDateString()}</div>
              </div>
              <div>
                <div className="text-slate-400">Coverage Limit</div>
                <div className="font-bold text-emerald-400">₹5,00,000 / Year</div>
              </div>
              <div>
                <div className="text-slate-400">Network Hospitals</div>
                <div className="font-bold text-white">Empanelled Pan-India</div>
              </div>
            </div>
          </div>

          {/* Private Health Insurance Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <h3 className="font-bold text-white text-sm mb-3">Private Comprehensive Health Insurance</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px]">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">Insurance Provider</div>
                <div className="font-bold text-white mt-0.5">{dashboard?.insuranceProvider || 'HDFC ERGO Health Optima Restore'}</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">Policy Number</div>
                <div className="font-mono font-bold text-sky-400 mt-0.5">{dashboard?.insurancePolicyNo || 'HDFC-ERGO-MED-881924'}</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">Policy Validity</div>
                <div className="font-bold text-emerald-400 mt-0.5">
                  {dashboard?.insuranceValidTill ? new Date(dashboard.insuranceValidTill).toLocaleDateString() : 'Valid until Dec 2028'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: CONSENT CONTROL */}
      {activeTab === 'consent' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Grant Doctor Access</span>
            </h2>
            <form onSubmit={handleGrantConsent} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Select Registered Doctor</label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.user?.fullName} ({doc.specialization})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Record Scope</label>
                <select
                  value={consentScope}
                  onChange={(e) => setConsentScope(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="ALL">ALL (Prescriptions, Labs, Consultations)</option>
                  <option value="PRESCRIPTIONS_ONLY">Prescriptions Only</option>
                  <option value="LABS_ONLY">Pathology Labs Only</option>
                  <option value="CONSULTATIONS_ONLY">Consultations Only</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Duration (Days)</label>
                <input
                  type="number"
                  value={consentDays}
                  onChange={(e) => setConsentDays(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <button
                type="submit"
                disabled={grantingConsent}
                className="w-full py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-sky-500/20"
              >
                {grantingConsent ? 'Recording on Ledger...' : 'Grant Consent & Anchor on Chain'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Active & Historical Permissions</h2>
            <div className="space-y-3">
              {dashboard?.consents?.map((c: any) => (
                <div key={c.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <div className="font-bold text-white text-sm">{c.doctor?.user?.fullName}</div>
                    <div className="text-slate-400">
                      Scope: <strong className="text-sky-400">{c.scope}</strong> • Valid until: {new Date(c.validUntil).toLocaleDateString()}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 break-all mt-0.5">
                      Fabric Tx: {c.blockchainTxId || 'Committed'}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.status === 'ACTIVE'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleRevokeConsent(c.id)}
                        className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-lg text-xs font-semibold"
                      >
                        Revoke Access
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: AI ASSISTANT CHAT */}
      {activeTab === 'aiAssistant' && (
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col h-[600px]">
          <div className="flex justify-between items-center pb-4 border-b border-slate-800 mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">AI Clinical Assistant & RAG Explainer</h2>
                <p className="text-[11px] text-slate-400">Retrieves only authorized records from your profile</p>
              </div>
            </div>
            <div className="text-xs text-slate-400 font-mono hidden sm:block">Model: Clinical-RAG v1</div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl p-4 rounded-2xl text-xs ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-none'
                      : msg.isEmergency
                      ? 'bg-rose-950/80 border border-rose-800 text-rose-200 rounded-bl-none'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex flex-wrap gap-1 items-center">
                      <span className="text-[10px] text-slate-400">Sources:</span>
                      {msg.sources.map((src, i) => (
                        <span key={i} className="text-[10px] bg-slate-900 text-sky-300 px-2 py-0.5 rounded border border-slate-800">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.disclaimer && (
                    <div className="mt-2 text-[10px] text-slate-500 italic">
                      {msg.disclaimer}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="text-xs text-sky-400 animate-pulse">
                Assistant is retrieving your clinical records and synthesizing an answer...
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="Ask about your cholesterol test, medication schedule, or allergies..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="px-5 py-3 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-xl text-xs flex items-center space-x-1 transition-all shadow-lg shadow-sky-500/20"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
