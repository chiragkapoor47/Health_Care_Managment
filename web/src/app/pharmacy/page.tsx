'use client';

import React, { useState, useEffect } from 'react';
import {
  Pill,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Package,
  History,
  AlertTriangle,
  Receipt,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function PharmacyDashboard() {
  const [activeTab, setActiveTab] = useState<'verifyAndDispense' | 'inventory' | 'history'>('verifyAndDispense');
  const [prescriptionCode, setPrescriptionCode] = useState('RX-2026-904128');
  const [rxDetails, setRxDetails] = useState<any>(null);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [dispenseQuantities, setDispenseQuantities] = useState<Record<string, number>>({});
  const [dispensing, setDispensing] = useState(false);
  const [dispenseSuccess, setDispenseSuccess] = useState<any>(null);

  // Inventory & History
  const [inventory, setInventory] = useState<any[]>([]);
  const [dispensingHistory, setDispensingHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchInventory();
    fetchHistory();
  }, []);

  const fetchInventory = async () => {
    try {
      const res = await api.get('/pharmacy/inventory');
      setInventory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/pharmacy/dispensing-history');
      setDispensingHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleVerifyPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingVerify(true);
    setRxDetails(null);
    setDispenseSuccess(null);

    try {
      const res = await api.get(`/pharmacy/prescriptions/verify/${prescriptionCode}`);
      setRxDetails(res.data);
      // Pre-fill quantities
      const initialQtys: Record<string, number> = {};
      res.data.prescription.items.forEach((item: any) => {
        const remaining = item.totalQuantity - item.dispensedQuantity;
        initialQtys[item.id] = remaining > 0 ? remaining : 0;
      });
      setDispenseQuantities(initialQtys);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Prescription not found or invalid');
    } finally {
      setLoadingVerify(false);
    }
  };

  const handleDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxDetails) return;
    setDispensing(true);

    try {
      // Find matching batches from inventory for each item
      const itemsToDispense = rxDetails.prescription.items
        .map((item: any) => {
          const qty = dispenseQuantities[item.id] || 0;
          if (qty <= 0) return null;

          // Find medicine in inventory
          const med = inventory.find((m) => m.name.toLowerCase().includes(item.medicineName.toLowerCase().split(' ')[0]));
          const batch = med?.batches?.[0];

          return {
            prescriptionItemId: item.id,
            batchId: batch?.id || 'batch-default',
            quantityToDispense: qty,
            unitPrice: med?.unitPrice || 15.0,
          };
        })
        .filter(Boolean);

      const res = await api.post('/pharmacy/dispense', {
        prescriptionCode: rxDetails.prescription.prescriptionCode,
        items: itemsToDispense,
      });

      setDispenseSuccess(res.data);
      alert('Prescription successfully dispensed & anchored to Hyperledger Fabric!');
      fetchInventory();
      fetchHistory();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Dispensing failed. Check batch stock.');
    } finally {
      setDispensing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
            <Pill className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Pharmacy Dispensing Workspace</h1>
            <p className="text-xs text-slate-400">
              MedPlus Health Central Pharmacy • License: DL-20B-DEL-98214 • Pharmacist: Kunal Singhania
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-amber-300 bg-amber-950/60 border border-amber-800 px-3 py-1.5 rounded-xl font-mono">
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          <span>Hyperledger Fabric Org3 (PharmacyMSP)</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6">
        {[
          { key: 'verifyAndDispense', label: 'Verify & Dispense Rx', icon: QrCode },
          { key: 'inventory', label: 'Medicine Inventory & Batches', icon: Package },
          { key: 'history', label: 'Dispensing Audit History', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
                isActive
                  ? 'border-amber-400 text-amber-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      <div className="mt-6">
        {activeTab === 'verifyAndDispense' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Search / Scan Box */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-white mb-2">Scan or Enter Prescription Code</h2>
              <p className="text-xs text-slate-400 mb-4">
                Validates the cryptographically anchored SHA-256 hash against Hyperledger Fabric before dispensing.
              </p>

              <form onSubmit={handleVerifyPrescription} className="space-y-3">
                <input
                  type="text"
                  required
                  value={prescriptionCode}
                  onChange={(e) => setPrescriptionCode(e.target.value)}
                  placeholder="e.g. RX-2026-904128"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={loadingVerify}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-amber-500/20"
                >
                  {loadingVerify ? 'Checking Ledger...' : 'Verify on Blockchain'}
                </button>
              </form>

              <div className="mt-4 p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Security Rule:</span>
                <p className="text-[11px] text-slate-400">
                  Pharmacies cannot edit or alter clinical dosages. Only dispensing quantities from authorized stock batches are recorded.
                </p>
              </div>
            </div>

            {/* Verification Result & Dispensing Form */}
            <div className="lg:col-span-2">
              {rxDetails ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                  {/* Status Banner */}
                  <div
                    className={`p-4 rounded-xl border flex items-center justify-between ${
                      rxDetails.isAuthentic
                        ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-800 text-rose-200'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      {rxDetails.isAuthentic ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-rose-400" />
                      )}
                      <div>
                        <div className="font-bold text-sm">
                          {rxDetails.isAuthentic ? 'Prescription Integrity Verified on Blockchain' : 'Blockchain Verification Failed'}
                        </div>
                        <div className="text-xs font-mono opacity-80">
                          {rxDetails.prescription.prescriptionCode} • Fabric Status: {rxDetails.verificationStatus}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800">
                      {rxDetails.prescription.status}
                    </span>
                  </div>

                  {/* Prescription Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <div>
                      <div className="text-slate-400">Prescribing Doctor:</div>
                      <div className="font-bold text-white">{rxDetails.prescription.doctor?.user?.fullName}</div>
                      <div className="text-[10px] text-slate-400">{rxDetails.prescription.doctor?.hospitalClinicName}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Patient:</div>
                      <div className="font-bold text-white">{rxDetails.prescription.patient?.user?.fullName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {rxDetails.prescription.patient?.patientIdCode}</div>
                    </div>
                  </div>

                  {/* Items to Dispense */}
                  <form onSubmit={handleDispense} className="space-y-4 text-xs">
                    <div className="font-bold text-white">Prescribed Medicines:</div>
                    <div className="space-y-2">
                      {rxDetails.prescription.items.map((item: any) => {
                        const remaining = item.totalQuantity - item.dispensedQuantity;
                        return (
                          <div
                            key={item.id}
                            className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                          >
                            <div>
                              <div className="font-bold text-white">{item.medicineName}</div>
                              <div className="text-[11px] text-slate-400">
                                {item.dosage} • {item.frequency} for {item.durationDays} days
                              </div>
                              <div className="text-[10px] text-amber-400 mt-0.5">
                                Total: {item.totalQuantity} | Dispensed: {item.dispensedQuantity} | Remaining: {remaining}
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <label className="text-[10px] text-slate-400">Dispense Qty:</label>
                              <input
                                type="number"
                                min={0}
                                max={remaining}
                                value={dispenseQuantities[item.id] || 0}
                                onChange={(e) =>
                                  setDispenseQuantities({
                                    ...dispenseQuantities,
                                    [item.id]: parseInt(e.target.value) || 0,
                                  })
                                }
                                disabled={remaining <= 0}
                                className="w-16 bg-slate-900 border border-slate-800 rounded-lg p-1 text-center font-bold text-white"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {dispenseSuccess && (
                      <div className="p-4 bg-emerald-950/40 border border-emerald-800 rounded-xl text-xs space-y-1">
                        <div className="font-bold text-emerald-400 flex items-center space-x-1">
                          <Receipt className="w-4 h-4" />
                          <span>Dispensing Receipt: {dispenseSuccess.dispensingCode}</span>
                        </div>
                        <div className="text-[10px] font-mono break-all text-slate-300">
                          Transaction Hash: {dispenseSuccess.blockchainTxId}
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={dispensing || !rxDetails.canDispense}
                      className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-amber-500/20"
                    >
                      {dispensing ? 'Recording on Ledger...' : 'Dispense Medicines & Record on Blockchain'}
                    </button>
                    {!rxDetails.canDispense && (
                      <span className="text-xs text-rose-400 ml-3">Prescription is already fully dispensed.</span>
                    )}
                  </form>
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-900 border border-dashed border-slate-800 rounded-2xl text-xs text-slate-400">
                  Enter or scan a prescription code on the left to verify on-chain authenticity.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inventory Tab */}
        {activeTab === 'inventory' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Pharmacy Stock & Batch Expiry Tracker</h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-semibold">Medicine Name</th>
                    <th className="pb-3 font-semibold">Generic & Strength</th>
                    <th className="pb-3 font-semibold">Batch Number</th>
                    <th className="pb-3 font-semibold">Stock Qty</th>
                    <th className="pb-3 font-semibold">Expiry Date</th>
                    <th className="pb-3 font-semibold">MRP (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {inventory.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-800/30">
                      <td className="py-3 font-bold text-white">{m.name}</td>
                      <td className="py-3 text-slate-300">
                        {m.genericName} <span className="text-amber-400">({m.strength})</span>
                      </td>
                      <td className="py-3 font-mono text-slate-400">{m.batches?.[0]?.batchNumber || 'N/A'}</td>
                      <td className="py-3 font-bold text-white">
                        {m.stockQuantity} {m.dosageForm}s
                      </td>
                      <td className="py-3 text-slate-300">
                        {m.batches?.[0]?.expiryDate ? new Date(m.batches[0].expiryDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 font-bold text-amber-400">₹{m.unitPrice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Dispensing Transaction History</h2>
            <div className="space-y-3">
              {dispensingHistory.map((d) => (
                <div key={d.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-white">
                      Receipt #{d.dispensingCode} • Rx: {d.prescription?.prescriptionCode}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Patient: {d.prescription?.patient?.user?.fullName} • Dispensed by: {d.pharmacistName}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-400 break-all">Tx: {d.blockchainTxId}</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs px-2 py-0.5 bg-emerald-950 text-emerald-400 rounded border border-emerald-800">
                      Committed
                    </span>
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
