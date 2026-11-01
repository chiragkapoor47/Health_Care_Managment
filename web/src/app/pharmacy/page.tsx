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
  Truck,
  ShoppingBag,
  Clock,
  Sparkles,
  MapPin,
  Phone,
  User,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function PharmacyDashboard() {
  const [activeTab, setActiveTab] = useState<'orders' | 'verifyAndDispense' | 'inventory' | 'history'>('orders');
  const [prescriptionCode, setPrescriptionCode] = useState('RX-2026-904128');
  const [rxDetails, setRxDetails] = useState<any>(null);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [dispenseQuantities, setDispenseQuantities] = useState<Record<string, number>>({});
  const [dispensing, setDispensing] = useState(false);
  const [dispenseSuccess, setDispenseSuccess] = useState<any>(null);

  // Incoming Orders
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [deliveryInputs, setDeliveryInputs] = useState<Record<string, { name: string; phone: string }>>({});

  // Inventory & History
  const [inventory, setInventory] = useState<any[]>([]);
  const [dispensingHistory, setDispensingHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchOrders();
    fetchInventory();
    fetchHistory();
  }, []);

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await api.get('/pharmacy/orders');
      setOrders(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrders(false);
    }
  };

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

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: 'CONFIRMED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'DELIVERED',
  ) => {
    try {
      const courier = deliveryInputs[orderId];
      await api.patch(`/pharmacy/orders/${orderId}/status`, {
        status,
        deliveryPersonName: courier?.name,
        deliveryPersonPhone: courier?.phone,
      });
      alert(`Order updated to ${status}! Patient has received a dispatch notification.`);
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update order status');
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
      const itemsToDispense = rxDetails.prescription.items
        .map((item: any) => {
          const qty = dispenseQuantities[item.id] || 0;
          if (qty <= 0) return null;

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

  const pendingOrdersCount = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'PREPARING').length;
  const deliveryOrdersCount = orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length;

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

        {/* Quick KPI stats */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Active Orders</div>
            <div className="text-sm font-bold text-amber-400">{pendingOrdersCount}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Out for Delivery</div>
            <div className="text-sm font-bold text-sky-400">{deliveryOrdersCount}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">SKUs in Stock</div>
            <div className="text-sm font-bold text-emerald-400">{inventory.length}</div>
          </div>
          <div className="flex items-center space-x-2 text-xs text-amber-300 bg-amber-950/60 border border-amber-800 px-3 py-1.5 rounded-xl font-mono">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>PharmacyMSP Active</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6 overflow-x-auto pb-1">
        {[
          { key: 'orders', label: 'Patient Medicine Orders', icon: ShoppingBag },
          { key: 'verifyAndDispense', label: 'Verify & Dispense Rx', icon: QrCode },
          { key: 'inventory', label: 'Medicine Inventory & Generic Batches', icon: Package },
          { key: 'history', label: 'Dispensing Audit History', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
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
        {/* Tab 1: Patient Medicine Orders */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-white">Incoming Prescription Fulfillment Orders</h2>
                  <p className="text-xs text-slate-400">
                    Process orders placed by patients from digital prescriptions with optional generic substitutions.
                  </p>
                </div>
                <button
                  onClick={fetchOrders}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Refresh Orders
                </button>
              </div>

              {loadingOrders ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading incoming medicine orders...</div>
              ) : orders.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No prescription fulfillment orders placed yet. Orders initiated by patients will appear here in real-time.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((o) => (
                    <div key={o.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                        <div>
                          <div className="flex items-center space-x-3">
                            <span className="font-mono font-bold text-white text-sm">{o.orderCode}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                                o.status === 'DELIVERED'
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                  : o.status === 'OUT_FOR_DELIVERY'
                                  ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                  : o.status === 'READY_FOR_PICKUP'
                                  ? 'bg-indigo-950 text-indigo-400 border border-indigo-800'
                                  : o.status === 'PREPARING'
                                  ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {o.status}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">
                              Rx: {o.prescription?.prescriptionCode}
                            </span>
                          </div>

                          <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-3">
                            <span>
                              Patient: <strong className="text-white">{o.patient?.user?.fullName}</strong> ({o.patient?.user?.mobileNumber})
                            </span>
                            <span>•</span>
                            <span className="text-amber-400 font-medium">
                              Type: {o.orderType === 'HOME_DELIVERY' ? 'Home Delivery' : 'Store Pickup'}
                            </span>
                            <span>•</span>
                            <span>Ordered: {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>

                        {/* Bill Amount */}
                        <div className="text-left md:text-right">
                          <div className="text-base font-bold text-emerald-400">₹{Number(o.totalAmount)}</div>
                          {Number(o.genericSavingsAmount) > 0 && (
                            <div className="text-[11px] text-amber-400 font-medium flex items-center space-x-1 justify-end">
                              <Sparkles className="w-3 h-3" />
                              <span>Saved ₹{Number(o.genericSavingsAmount)} with Generics</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Items */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-400">Prescription Medicines:</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {o.items?.map((item: any) => (
                            <div key={item.id} className="p-2.5 bg-slate-900 border border-slate-800/80 rounded-lg text-xs">
                              <div className="font-semibold text-white flex justify-between">
                                <span>{item.medicineName}</span>
                                <span className="text-slate-400">x{item.quantity}</span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                                {item.isGeneric ? (
                                  <span className="text-emerald-400 font-medium">Jan Aushadhi Generic</span>
                                ) : (
                                  <span>Branded Medicine</span>
                                )}
                                <span className="font-mono text-white">₹{Number(item.price)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Delivery Address & Status Dispatch Flow */}
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
                        {o.deliveryAddress && (
                          <div className="text-xs text-slate-400 flex items-center space-x-1.5 max-w-md">
                            <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="truncate">Delivery To: {o.deliveryAddress}</span>
                          </div>
                        )}

                        {/* Courier Details Inputs if Out for Delivery */}
                        {o.orderType === 'HOME_DELIVERY' && o.status !== 'DELIVERED' && (
                          <div className="flex items-center space-x-2 text-xs">
                            <input
                              type="text"
                              placeholder="Delivery Agent Name"
                              value={deliveryInputs[o.id]?.name || o.deliveryPersonName || ''}
                              onChange={(e) =>
                                setDeliveryInputs({
                                  ...deliveryInputs,
                                  [o.id]: {
                                    name: e.target.value,
                                    phone: deliveryInputs[o.id]?.phone || o.deliveryPersonPhone || '',
                                  },
                                })
                              }
                              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white"
                            />
                            <input
                              type="text"
                              placeholder="Agent Phone"
                              value={deliveryInputs[o.id]?.phone || o.deliveryPersonPhone || ''}
                              onChange={(e) =>
                                setDeliveryInputs({
                                  ...deliveryInputs,
                                  [o.id]: {
                                    name: deliveryInputs[o.id]?.name || o.deliveryPersonName || '',
                                    phone: e.target.value,
                                  },
                                })
                              }
                              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white w-28"
                            />
                          </div>
                        )}

                        {/* Lifecycle progression buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          {o.status === 'PENDING' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(o.id, 'CONFIRMED')}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs"
                            >
                              Confirm Order
                            </button>
                          )}

                          {o.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(o.id, 'PREPARING')}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-lg text-xs"
                            >
                              Start Preparing
                            </button>
                          )}

                          {o.status === 'PREPARING' && (
                            <button
                              onClick={() =>
                                handleUpdateOrderStatus(
                                  o.id,
                                  o.orderType === 'HOME_DELIVERY' ? 'OUT_FOR_DELIVERY' : 'READY_FOR_PICKUP',
                                )
                              }
                              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg text-xs"
                            >
                              {o.orderType === 'HOME_DELIVERY' ? 'Dispatch for Delivery' : 'Ready for Counter Pickup'}
                            </button>
                          )}

                          {o.status === 'OUT_FOR_DELIVERY' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(o.id, 'DELIVERED')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs"
                            >
                              Mark as Delivered
                            </button>
                          )}

                          {o.status === 'READY_FOR_PICKUP' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(o.id, 'DELIVERED')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs"
                            >
                              Mark Handed to Patient
                            </button>
                          )}

                          {o.status === 'DELIVERED' && (
                            <span className="text-xs text-emerald-400 font-medium flex items-center space-x-1">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Order Completed</span>
                            </span>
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

        {/* Tab 2: Verify & Dispense */}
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
                  Pharmacies cannot edit clinical dosages. Only dispensing quantities from authorized stock batches are recorded.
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

        {/* Tab 3: Inventory */}
        {activeTab === 'inventory' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Pharmacy Stock & Generic Alternatives Tracker</h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-semibold">Medicine Name</th>
                    <th className="pb-3 font-semibold">Generic Group & Classification</th>
                    <th className="pb-3 font-semibold">Batch Number</th>
                    <th className="pb-3 font-semibold">Stock Qty</th>
                    <th className="pb-3 font-semibold">Pricing (MRP vs Selling)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {inventory.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-800/30">
                      <td className="py-3">
                        <div className="font-bold text-white">{m.name}</div>
                        <div className="text-[10px] text-slate-400">{m.dosageForm} • {m.strength}</div>
                      </td>
                      <td className="py-3">
                        <div className="text-slate-300 font-mono text-[11px]">{m.genericGroup || m.genericName}</div>
                        {m.isGeneric ? (
                          <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800 mt-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Jan Aushadhi Generic</span>
                          </span>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 mt-1">
                            Branded Formulation
                          </span>
                        )}
                      </td>
                      <td className="py-3 font-mono text-slate-400">{m.batches?.[0]?.batchNumber || 'MED-BATCH-01'}</td>
                      <td className="py-3">
                        <span className={`font-bold ${m.stockQuantity < 20 ? 'text-rose-400' : 'text-white'}`}>
                          {m.stockQuantity} units
                        </span>
                        {m.stockQuantity < 20 && (
                          <div className="text-[10px] text-rose-400 font-semibold">Low Stock</div>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="font-bold text-amber-400">₹{Number(m.sellingPrice || m.unitPrice)}</div>
                        {m.mrp && Number(m.mrp) > Number(m.sellingPrice || m.unitPrice) && (
                          <div className="text-[10px] text-slate-500 line-through">MRP: ₹{Number(m.mrp)}</div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: History */}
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
