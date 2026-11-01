'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Activity,
  UserCheck,
  Stethoscope,
  FlaskConical,
  Pill,
  Lock,
  Calendar,
  ShoppingBag,
  DollarSign,
  TrendingUp,
  MapPin,
  Video,
  Home,
  Building,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'coordination' | 'approvals' | 'blockchain' | 'audits'>('coordination');
  const [stats, setStats] = useState<any>(null);
  const [approvals, setApprovals] = useState<any>({ doctors: [], labs: [], pharmacies: [] });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);

  // Ecosystem coordination data
  const [appointments, setAppointments] = useState<any[]>([]);
  const [labOrders, setLabOrders] = useState<any[]>([]);
  const [medicineOrders, setMedicineOrders] = useState<any[]>([]);
  const [coordinationSubTab, setCoordinationSubTab] = useState<'appointments' | 'lab' | 'pharmacy'>('appointments');

  useEffect(() => {
    fetchStats();
    fetchApprovals();
    fetchTransactions();
    fetchAudits();
    fetchCoordinationData();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchApprovals = async () => {
    try {
      const res = await api.get('/admin/approvals');
      setApprovals(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/admin/blockchain/transactions');
      setTransactions(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAudits = async () => {
    try {
      const res = await api.get('/admin/audit-logs');
      setAudits(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCoordinationData = async () => {
    try {
      const [apptsRes, labRes, medRes] = await Promise.all([
        api.get('/admin/appointments'),
        api.get('/admin/lab-orders'),
        api.get('/admin/medicine-orders'),
      ]);
      setAppointments(apptsRes.data);
      setLabOrders(labRes.data);
      setMedicineOrders(medRes.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateApproval = async (type: 'DOCTOR' | 'LAB' | 'PHARMACY', id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.put(`/admin/approvals/${type}/${id}`, { status });
      alert(`Stakeholder ${type} status updated to ${status}!`);
      fetchApprovals();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update approval status');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Super Admin & Ecosystem Governance</h1>
            <p className="text-xs text-slate-400">Chief Healthcare Regulator & Consortium Network Administrator</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-purple-300 bg-purple-950/60 border border-purple-800 px-3 py-1.5 rounded-xl font-mono">
          <Activity className="w-4 h-4 text-purple-400 animate-pulse" />
          <span>Hyperledger Fabric Consortium Active</span>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5 mt-6">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Ecosystem Revenue</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">₹{Number(stats?.totalPlatformRevenue || 0)}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total Appointments</div>
          <div className="text-xl font-bold text-sky-400 mt-1">{stats?.totalAppointments || appointments.length}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Diagnostic Orders</div>
          <div className="text-xl font-bold text-indigo-400 mt-1">{stats?.totalLabOrders || labOrders.length}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Medicine Orders</div>
          <div className="text-xl font-bold text-amber-400 mt-1">{stats?.totalMedicineOrders || medicineOrders.length}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl col-span-2 sm:col-span-1">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Blockchain Txns</div>
          <div className="text-xl font-bold text-purple-400 mt-1">{stats?.totalBlockchainTx || transactions.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6 overflow-x-auto pb-1">
        {[
          { key: 'coordination', label: 'Ecosystem Cross-Coordination', icon: Activity },
          {
            key: 'approvals',
            label: 'Accreditation Queue',
            icon: UserCheck,
            count: (approvals.doctors?.length || 0) + (approvals.labs?.length || 0) + (approvals.pharmacies?.length || 0),
          },
          { key: 'blockchain', label: 'Hyperledger Fabric Explorer', icon: Layers },
          { key: 'audits', label: 'Access Audit Trail', icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-purple-400 text-purple-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="px-1.5 py-0.2 bg-purple-500 text-white rounded-full text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      <div className="mt-6">
        {/* Tab 1: Ecosystem Cross-Coordination */}
        {activeTab === 'coordination' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-800 gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">Live Healthcare Ecosystem Monitor</h2>
                  <p className="text-xs text-slate-400">
                    Real-time cross-stakeholder audit of appointments, laboratory diagnostic orders, and pharmacy medicine dispatches.
                  </p>
                </div>
                <div className="flex space-x-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setCoordinationSubTab('appointments')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      coordinationSubTab === 'appointments'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Appointments ({appointments.length})
                  </button>
                  <button
                    onClick={() => setCoordinationSubTab('lab')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      coordinationSubTab === 'lab'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Lab Orders ({labOrders.length})
                  </button>
                  <button
                    onClick={() => setCoordinationSubTab('pharmacy')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      coordinationSubTab === 'pharmacy'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pharmacy Orders ({medicineOrders.length})
                  </button>
                </div>
              </div>

              {/* Sub-View 1: Appointments */}
              {coordinationSubTab === 'appointments' && (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-3 font-semibold">Scheduled Date</th>
                        <th className="pb-3 font-semibold">Doctor & Facility</th>
                        <th className="pb-3 font-semibold">Patient</th>
                        <th className="pb-3 font-semibold">Mode & Fee</th>
                        <th className="pb-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {appointments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            No appointments recorded across the network.
                          </td>
                        </tr>
                      ) : (
                        appointments.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-800/30">
                            <td className="py-3 text-slate-300">
                              <div className="font-semibold text-white">
                                {new Date(a.scheduledDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </div>
                              <div className="text-[10px] text-slate-400">{a.scheduledTimeSlot}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-semibold text-teal-400">Dr. {a.doctor?.user?.fullName}</div>
                              <div className="text-[10px] text-slate-400">{a.doctor?.specialization} • {a.doctor?.hospitalClinicName}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-semibold text-white">{a.patient?.user?.fullName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{a.patient?.patientIdCode}</div>
                            </td>
                            <td className="py-3">
                              <div className="flex items-center space-x-1">
                                {a.consultationType === 'ONLINE' ? (
                                  <span className="text-sky-400 text-[10px] flex items-center space-x-1">
                                    <Video className="w-3 h-3" />
                                    <span>Online Video</span>
                                  </span>
                                ) : (
                                  <span className="text-teal-400 text-[10px] flex items-center space-x-1">
                                    <MapPin className="w-3 h-3" />
                                    <span>In-Clinic</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-bold text-emerald-400">₹{Number(a.consultationFee || 0)}</div>
                            </td>
                            <td className="py-3 text-right">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  a.status === 'CONFIRMED'
                                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                    : a.status === 'COMPLETED'
                                    ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                    : a.status === 'SCHEDULED'
                                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                    : 'bg-rose-950 text-rose-400 border border-rose-800'
                                }`}
                              >
                                {a.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Sub-View 2: Lab Orders */}
              {coordinationSubTab === 'lab' && (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-3 font-semibold">Order Code</th>
                        <th className="pb-3 font-semibold">Patient</th>
                        <th className="pb-3 font-semibold">Laboratory</th>
                        <th className="pb-3 font-semibold">Test & Collection Type</th>
                        <th className="pb-3 font-semibold">Amount</th>
                        <th className="pb-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {labOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No laboratory orders recorded.
                          </td>
                        </tr>
                      ) : (
                        labOrders.map((lo) => (
                          <tr key={lo.id} className="hover:bg-slate-800/30">
                            <td className="py-3 font-mono font-bold text-white">{lo.orderCode}</td>
                            <td className="py-3">
                              <div className="font-semibold text-white">{lo.patient?.user?.fullName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{lo.patient?.patientIdCode}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-semibold text-indigo-400">{lo.laboratory?.labName}</div>
                              <div className="text-[10px] text-slate-400">{lo.laboratory?.city}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-semibold text-white">{lo.test?.testName}</div>
                              {lo.orderType === 'HOME_COLLECTION' ? (
                                <span className="inline-flex items-center space-x-1 text-[10px] text-indigo-300">
                                  <Home className="w-3 h-3" />
                                  <span>Home Sample Collection</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 text-[10px] text-slate-400">
                                  <Building className="w-3 h-3" />
                                  <span>Lab Visit</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 font-bold text-white">₹{Number(lo.paymentAmount || lo.test?.price || 0)}</td>
                            <td className="py-3 text-right">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  lo.status === 'COMPLETED'
                                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                    : lo.status === 'PROCESSING'
                                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {lo.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Sub-View 3: Pharmacy Orders */}
              {coordinationSubTab === 'pharmacy' && (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-3 font-semibold">Order Code</th>
                        <th className="pb-3 font-semibold">Patient</th>
                        <th className="pb-3 font-semibold">Pharmacy</th>
                        <th className="pb-3 font-semibold">Total / Savings</th>
                        <th className="pb-3 font-semibold">Type</th>
                        <th className="pb-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {medicineOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No prescription medicine orders recorded.
                          </td>
                        </tr>
                      ) : (
                        medicineOrders.map((mo) => (
                          <tr key={mo.id} className="hover:bg-slate-800/30">
                            <td className="py-3 font-mono font-bold text-white">{mo.orderCode}</td>
                            <td className="py-3">
                              <div className="font-semibold text-white">{mo.patient?.user?.fullName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{mo.patient?.patientIdCode}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-semibold text-amber-400">{mo.pharmacy?.pharmacyName}</div>
                              <div className="text-[10px] text-slate-400">{mo.pharmacy?.city}</div>
                            </td>
                            <td className="py-3">
                              <div className="font-bold text-white">₹{Number(mo.totalAmount)}</div>
                              {Number(mo.genericSavingsAmount) > 0 && (
                                <div className="text-[10px] text-emerald-400 font-medium">Saved ₹{Number(mo.genericSavingsAmount)}</div>
                              )}
                            </td>
                            <td className="py-3 text-slate-300">
                              {mo.orderType === 'HOME_DELIVERY' ? 'Home Delivery' : 'Pickup'}
                            </td>
                            <td className="py-3 text-right">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  mo.status === 'DELIVERED'
                                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                    : mo.status === 'OUT_FOR_DELIVERY'
                                    ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                    : 'bg-amber-950 text-amber-400 border border-amber-800'
                                }`}
                              >
                                {mo.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Approvals Tab */}
        {activeTab === 'approvals' && (
          <div className="space-y-6">
            {/* Pending Doctors */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-teal-400 mb-3 flex items-center space-x-2">
                <Stethoscope className="w-4 h-4" />
                <span>Pending Doctor Registrations ({approvals.doctors?.length || 0})</span>
              </h3>

              {approvals.doctors?.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">No pending doctor registrations.</div>
              ) : (
                <div className="space-y-3">
                  {approvals.doctors?.map((doc: any) => (
                    <div key={doc.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="font-bold text-white text-sm">{doc.user?.fullName}</div>
                        <div className="text-slate-400">
                          {doc.qualification} • {doc.specialization} ({doc.experienceYears} yrs experience)
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Medical Reg No: {doc.medicalRegNo} • {doc.medicalCouncil}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleUpdateApproval('DOCTOR', doc.id, 'APPROVED')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve & Issue MSP</span>
                        </button>
                        <button
                          onClick={() => handleUpdateApproval('DOCTOR', doc.id, 'REJECTED')}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-xs flex items-center space-x-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pending Labs */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-indigo-400 mb-3 flex items-center space-x-2">
                <FlaskConical className="w-4 h-4" />
                <span>Pending Diagnostic Laboratories ({approvals.labs?.length || 0})</span>
              </h3>
              {approvals.labs?.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">No pending lab registrations.</div>
              ) : (
                <div className="space-y-3">
                  {approvals.labs?.map((lab: any) => (
                    <div key={lab.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="font-bold text-white text-sm">{lab.labName}</div>
                        <div className="text-slate-400">License: {lab.licenseNumber} • {lab.accreditation}</div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleUpdateApproval('LAB', lab.id, 'APPROVED')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleUpdateApproval('LAB', lab.id, 'REJECTED')}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-xs"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pending Pharmacies */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-amber-400 mb-3 flex items-center space-x-2">
                <Pill className="w-4 h-4" />
                <span>Pending Pharmacies ({approvals.pharmacies?.length || 0})</span>
              </h3>
              {approvals.pharmacies?.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">No pending pharmacy registrations.</div>
              ) : (
                <div className="space-y-3">
                  {approvals.pharmacies?.map((pharm: any) => (
                    <div key={pharm.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="font-bold text-white text-sm">{pharm.pharmacyName}</div>
                        <div className="text-slate-400">Owner: {pharm.ownerName} • Drug License: {pharm.drugLicenseNumber}</div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleUpdateApproval('PHARMACY', pharm.id, 'APPROVED')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleUpdateApproval('PHARMACY', pharm.id, 'REJECTED')}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-xs"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Blockchain Ledger Explorer */}
        {activeTab === 'blockchain' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-sm font-bold text-white">Live Hyperledger Fabric Transaction Ledger</h2>
                <p className="text-xs text-slate-400">
                  Tamper-evident verification anchors committed by HospitalMSP, LabMSP, and PharmacyMSP.
                </p>
              </div>
              <button
                onClick={fetchTransactions}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-lg text-xs"
              >
                Refresh Ledger
              </button>
            </div>

            <div className="space-y-2">
              {transactions.map((tx) => (
                <div
                  key={tx.txHash}
                  className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs hover:border-purple-500/40 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 mb-1">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-400 border border-purple-800">
                        {tx.functionName}
                      </span>
                      <span className="text-white font-bold">{tx.entityType} ({tx.entityId})</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                      STATUS: {tx.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 break-all">Tx Hash: {tx.txHash}</div>
                  <div className="text-[10px] text-slate-500 break-all">Doc SHA-256: {tx.documentHash}</div>
                  <div className="text-[9px] text-slate-600 mt-1">{new Date(tx.timestamp || tx.createdAt).toISOString()}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Access Audit Trail */}
        {activeTab === 'audits' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">System Security & Record Access Audit Trail</h2>
            <div className="space-y-2">
              {audits.map((a) => (
                <div key={a.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-white">
                      {a.user?.fullName} ({a.user?.role}) — Action: <span className="text-purple-400">{a.action}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Resource: {a.resourceType} ({a.resourceId}) • Time: {new Date(a.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {a.ipAddress || '127.0.0.1'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
