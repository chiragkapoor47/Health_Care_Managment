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
} from 'lucide-react';
import { api } from '../../lib/api';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'approvals' | 'blockchain' | 'audits' | 'stats'>('approvals');
  const [stats, setStats] = useState<any>(null);
  const [approvals, setApprovals] = useState<any>({ doctors: [], labs: [], pharmacies: [] });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchApprovals();
    fetchTransactions();
    fetchAudits();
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
            <h1 className="text-xl font-bold text-white">Super Admin & Blockchain Governance</h1>
            <p className="text-xs text-slate-400">Dr. Rajesh Nair (Chief Healthcare Regulator & Network Admin)</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-purple-300 bg-purple-950/60 border border-purple-800 px-3 py-1.5 rounded-xl font-mono">
          <Activity className="w-4 h-4 text-purple-400 animate-pulse" />
          <span>Hyperledger Fabric Consortium Active</span>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Verified Doctors</div>
          <div className="text-2xl font-bold text-teal-400 mt-1">{stats?.totalDoctors || 2}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Accredited Labs</div>
          <div className="text-2xl font-bold text-indigo-400 mt-1">{stats?.totalLabs || 1}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Licensed Pharmacies</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{stats?.totalPharmacies || 1}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Blockchain Transactions</div>
          <div className="text-2xl font-bold text-purple-400 mt-1">{stats?.totalBlockchainTx || transactions.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6">
        {[
          { key: 'approvals', label: 'Accreditation Queue', icon: UserCheck, count: (approvals.doctors?.length || 0) + (approvals.labs?.length || 0) + (approvals.pharmacies?.length || 0) },
          { key: 'blockchain', label: 'Hyperledger Fabric Ledger Explorer', icon: Layers },
          { key: 'audits', label: 'Access Audit Trail', icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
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

      {/* Approvals Tab */}
      {activeTab === 'approvals' && (
        <div className="mt-6 space-y-6">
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
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-5">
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
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-5">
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
  );
}
