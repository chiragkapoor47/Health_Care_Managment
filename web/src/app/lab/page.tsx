'use client';

import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Clock,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Plus,
  ShieldCheck,
  FileCheck,
  Search,
  Home,
  Building,
  Settings,
  DollarSign,
  MapPin,
  Calendar,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function LabDashboard() {
  const [activeTab, setActiveTab] = useState<'orders' | 'catalog' | 'settings'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Settings state
  const [labSettings, setLabSettings] = useState({
    homeCollectionAvailable: true,
    homeCollectionFee: 150,
    operatingHours: '07:00 AM - 08:30 PM',
    city: 'New Delhi',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Report Finalization Modal State
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [overallRemark, setOverallRemark] = useState('Clinically verified. Findings correlate with patient history.');
  const [results, setResults] = useState<any[]>([
    { parameterName: 'Total Cholesterol', measuredValue: '238.4', unit: 'mg/dL', referenceRange: '< 200.0', isAbnormal: true, flag: 'HIGH' },
    { parameterName: 'Triglycerides', measuredValue: '185.0', unit: 'mg/dL', referenceRange: '< 150.0', isAbnormal: true, flag: 'HIGH' },
    { parameterName: 'HDL Cholesterol', measuredValue: '42.1', unit: 'mg/dL', referenceRange: '> 40.0', isAbnormal: false, flag: 'NORMAL' },
    { parameterName: 'LDL Cholesterol', measuredValue: '159.3', unit: 'mg/dL', referenceRange: '< 100.0', isAbnormal: true, flag: 'HIGH' },
  ]);
  const [finalizing, setFinalizing] = useState(false);
  const [finalizedReport, setFinalizedReport] = useState<any>(null);

  // New Catalog Test State
  const [newTest, setNewTest] = useState({
    testName: '',
    testCode: '',
    category: 'Biochemistry',
    price: 500,
    sampleType: 'Blood (Serum)',
    turnaroundHours: 24,
    preparationNotes: 'Fasting recommended',
  });

  useEffect(() => {
    fetchOrders();
    fetchCatalog();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/lab/my-orders');
      setOrders(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCatalog = async () => {
    try {
      const res = await api.get('/lab/tests');
      setTests(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await api.put(`/lab/orders/${orderId}/status`, { status });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update order status');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.patch('/lab/settings', labSettings);
      alert('Pathology Laboratory settings & home collection charges updated successfully!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddResultRow = () => {
    setResults([...results, { parameterName: '', measuredValue: '', unit: '', referenceRange: '', isAbnormal: false, flag: 'NORMAL' }]);
  };

  const handleFinalizeReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setFinalizing(true);
    try {
      const res = await api.post(`/lab/orders/${selectedOrder.id}/report`, {
        overallRemark,
        results,
      });
      setFinalizedReport(res.data);
      alert('Report finalized, hashed, and anchored to Hyperledger Fabric!');
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error finalizing report');
    } finally {
      setFinalizing(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/lab/tests', newTest);
      alert('Diagnostic test added to catalog!');
      setNewTest({
        testName: '',
        testCode: '',
        category: 'Biochemistry',
        price: 500,
        sampleType: 'Blood (Serum)',
        turnaroundHours: 24,
        preparationNotes: 'Fasting recommended',
      });
      fetchCatalog();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add test');
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'PENDING' || o.status === 'ACCEPTED').length;
  const processingCount = orders.filter((o) => o.status === 'SAMPLE_COLLECTED' || o.status === 'PROCESSING').length;
  const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
            <FlaskConical className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Pathology Laboratory Workspace</h1>
            <p className="text-xs text-slate-400">
              Metropolis Diagnostic Center • NABL ISO 15189:2022 Accredited (NABL-DL-MED-0941)
            </p>
          </div>
        </div>

        {/* Quick KPI stats */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Pending Orders</div>
            <div className="text-sm font-bold text-amber-400">{pendingCount}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">In Processing</div>
            <div className="text-sm font-bold text-sky-400">{processingCount}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Reports Anchored</div>
            <div className="text-sm font-bold text-emerald-400">{completedCount}</div>
          </div>
          <div className="flex items-center space-x-2 text-xs text-indigo-300 bg-indigo-950/60 border border-indigo-800 px-3 py-1.5 rounded-xl font-mono">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>LabMSP Active</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 mt-6 overflow-x-auto pb-1">
        {[
          { key: 'orders', label: 'Order Processing Pipeline', icon: Clock },
          { key: 'catalog', label: 'Diagnostic Test Catalogue', icon: FlaskConical },
          { key: 'settings', label: 'Home Collection & Lab Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-indigo-400 text-indigo-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="mt-6 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-bold text-white">Incoming & Active Laboratory Orders</h2>
              <button
                onClick={fetchOrders}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
              >
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-semibold">Order Code</th>
                    <th className="pb-3 font-semibold">Patient & Type</th>
                    <th className="pb-3 font-semibold">Requisition & Schedule</th>
                    <th className="pb-3 font-semibold">Amount & Status</th>
                    <th className="pb-3 font-semibold text-right">Lifecycle Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No laboratory orders at this time. Orders placed by patients or doctors will appear here.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-800/30">
                        <td className="py-3 font-mono font-bold text-white">
                          <div>{o.orderCode}</div>
                          <div className="text-[10px] text-slate-500 font-normal">
                            {new Date(o.orderedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="font-semibold text-white">{o.patient?.user?.fullName}</div>
                          <div className="text-[10px] text-slate-400 font-mono mb-1">{o.patient?.patientIdCode}</div>
                          {o.orderType === 'HOME_COLLECTION' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-950 text-indigo-300 border border-indigo-800">
                              <Home className="w-3 h-3 text-indigo-400" />
                              <span>Home Sample Collection</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                              <Building className="w-3 h-3 text-slate-400" />
                              <span>Lab Walk-in Visit</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="font-medium text-indigo-300">{o.test?.testName}</div>
                          <div className="text-[10px] text-slate-400">Specimen: {o.test?.sampleType}</div>
                          {o.collectionSlot && (
                            <div className="text-[10px] text-amber-300 mt-0.5 flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>Slot: {o.collectionSlot}</span>
                            </div>
                          )}
                          {o.collectionAddress && (
                            <div className="text-[10px] text-slate-400 mt-0.5 flex items-center space-x-1">
                              <MapPin className="w-3 h-3" />
                              <span className="truncate max-w-[200px]">{o.collectionAddress}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="font-bold text-white">₹{Number(o.paymentAmount || o.test?.price || 0)}</div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-1 ${
                              o.status === 'COMPLETED'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : o.status === 'PROCESSING'
                                ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                : o.status === 'SAMPLE_COLLECTED'
                                ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                          {o.status === 'PENDING' && (
                            <button
                              onClick={() => handleUpdateStatus(o.id, 'ACCEPTED')}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-semibold"
                            >
                              Accept Order
                            </button>
                          )}
                          {o.status === 'ACCEPTED' && (
                            <button
                              onClick={() => handleUpdateStatus(o.id, 'SAMPLE_COLLECTED')}
                              className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-semibold"
                            >
                              Mark Sample Collected
                            </button>
                          )}
                          {o.status === 'SAMPLE_COLLECTED' && (
                            <button
                              onClick={() => handleUpdateStatus(o.id, 'PROCESSING')}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-semibold"
                            >
                              Begin Processing
                            </button>
                          )}
                          {o.status === 'PROCESSING' && (
                            <button
                              onClick={() => {
                                setSelectedOrder(o);
                                setFinalizedReport(null);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-semibold shadow-md"
                            >
                              Enter Results & Finalize
                            </button>
                          )}
                          {o.status === 'COMPLETED' && (
                            <span className="text-[11px] text-emerald-400 font-mono inline-flex items-center justify-end space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Anchored on Chain</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Finalize Report Modal / Section */}
          {selectedOrder && (
            <div className="bg-slate-900 border border-indigo-800/80 rounded-2xl p-6 shadow-2xl">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">Finalize Diagnostic Report for {selectedOrder.orderCode}</h3>
                  <p className="text-xs text-slate-400">
                    Patient: {selectedOrder.patient?.user?.fullName} • Test: {selectedOrder.test?.testName}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 rounded-lg"
                >
                  ✕ Close
                </button>
              </div>

              {finalizedReport ? (
                <div className="p-4 bg-slate-950 border border-emerald-800 rounded-xl space-y-2">
                  <div className="text-sm font-bold text-emerald-400">Report Registered on Hyperledger Fabric!</div>
                  <div className="text-xs">Report Code: <strong className="font-mono text-white">{finalizedReport.reportCode}</strong></div>
                  <div className="text-[10px] font-mono break-all text-slate-400">SHA-256 Hash: {finalizedReport.documentHash}</div>
                  <div className="text-[10px] font-mono text-emerald-400">Blockchain Tx: {finalizedReport.blockchainTxId}</div>
                  {finalizedReport.qrCodeUrl && (
                    <img src={finalizedReport.qrCodeUrl} alt="Report QR" className="w-32 h-32 bg-white p-2 rounded-xl mt-2" />
                  )}
                </div>
              ) : (
                <form onSubmit={handleFinalizeReport} className="space-y-4 text-xs">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">Test Parameters & Observed Results:</span>
                      <button
                        type="button"
                        onClick={handleAddResultRow}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded text-[11px] flex items-center space-x-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Parameter</span>
                      </button>
                    </div>

                    {results.map((res, i) => (
                      <div key={i} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                        <div>
                          <label className="text-[10px] text-slate-400">Parameter</label>
                          <input
                            type="text"
                            required
                            value={res.parameterName}
                            onChange={(e) => {
                              const copy = [...results];
                              copy[i].parameterName = e.target.value;
                              setResults(copy);
                            }}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Measured Value</label>
                          <input
                            type="text"
                            required
                            value={res.measuredValue}
                            onChange={(e) => {
                              const copy = [...results];
                              copy[i].measuredValue = e.target.value;
                              setResults(copy);
                            }}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Unit</label>
                          <input
                            type="text"
                            required
                            value={res.unit}
                            onChange={(e) => {
                              const copy = [...results];
                              copy[i].unit = e.target.value;
                              setResults(copy);
                            }}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Reference Range</label>
                          <input
                            type="text"
                            required
                            value={res.referenceRange}
                            onChange={(e) => {
                              const copy = [...results];
                              copy[i].referenceRange = e.target.value;
                              setResults(copy);
                            }}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Flag</label>
                          <select
                            value={res.flag}
                            onChange={(e) => {
                              const copy = [...results];
                              copy[i].flag = e.target.value;
                              copy[i].isAbnormal = e.target.value !== 'NORMAL';
                              setResults(copy);
                            }}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-white"
                          >
                            <option value="NORMAL">NORMAL</option>
                            <option value="HIGH">HIGH</option>
                            <option value="LOW">LOW</option>
                            <option value="CRITICAL_HIGH">CRITICAL HIGH</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Pathologist Remarks & Clinical Interpretation</label>
                    <textarea
                      rows={2}
                      value={overallRemark}
                      onChange={(e) => setOverallRemark(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={finalizing}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-600/20"
                  >
                    {finalizing ? 'Computing Hash & Anchoring...' : 'Finalize & Anchor to Hyperledger Fabric'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Catalogue Tab */}
      {activeTab === 'catalog' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Diagnostic Test Catalogue</h2>
            <div className="space-y-3">
              {tests.map((t) => (
                <div key={t.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <div className="font-bold text-white">{t.testName}</div>
                    <div className="text-[10px] text-slate-400">
                      Code: {t.testCode} • Specimen: {t.sampleType} • Turnaround: {t.turnaroundHours}h
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-indigo-400">₹{t.price}</div>
                    <div className="text-[10px] text-slate-500">{t.category}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">Add Test to Catalogue</h3>
            <form onSubmit={handleCreateTest} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-medium">Test Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vitamin D (25-OH)"
                  value={newTest.testName}
                  onChange={(e) => setNewTest({ ...newTest, testName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 font-medium">Test Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIT-505"
                  value={newTest.testCode}
                  onChange={(e) => setNewTest({ ...newTest, testCode: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 font-medium">Price (INR)</label>
                <input
                  type="number"
                  required
                  value={newTest.price}
                  onChange={(e) => setNewTest({ ...newTest, price: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl"
              >
                Save to Catalogue
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl">
          <div className="flex items-center space-x-3 pb-4 border-b border-slate-800 mb-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Laboratory & Sample Collection Settings</h2>
              <p className="text-xs text-slate-400">
                Configure sample collection services, home collection surcharge, and operating hours.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-white flex items-center space-x-2">
                  <Home className="w-4 h-4 text-indigo-400" />
                  <span>Home Sample Collection Service</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Allow phlebotomists to visit patient homes for specimen collection.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer ml-4">
                <input
                  type="checkbox"
                  checked={labSettings.homeCollectionAvailable}
                  onChange={(e) => setLabSettings({ ...labSettings, homeCollectionAvailable: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1 flex items-center space-x-1">
                  <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Home Collection Fee (₹ INR)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  required
                  value={labSettings.homeCollectionFee}
                  onChange={(e) => setLabSettings({ ...labSettings, homeCollectionFee: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Operating Hours</span>
                </label>
                <input
                  type="text"
                  required
                  value={labSettings.operatingHours}
                  onChange={(e) => setLabSettings({ ...labSettings, operatingHours: e.target.value })}
                  placeholder="07:00 AM - 08:30 PM"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1 flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                <span>Operating City</span>
              </label>
              <input
                type="text"
                required
                value={labSettings.city}
                onChange={(e) => setLabSettings({ ...labSettings, city: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Laboratory Settings'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
