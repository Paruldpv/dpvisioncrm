import React, { useState } from 'react';
import { Download, Wallet, Eye, Plus, X, FileCheck } from 'lucide-react';

interface SalarySlip {
  id: string; month: string; year: number;
  basic: number; allowance: number; tax: number; netPay: number;
}

interface PurchaseRequisition {
  id: string; item: string; estimatedCost: number;
  purpose: string; status: 'Pending' | 'Approved' | 'Rejected'; date: string;
}

const SALARY_DATA: SalarySlip[] = [
  { id: 's1', month: 'April',  year: 2026, basic: 85000, allowance: 15000, tax: 8500,  netPay: 91500 },
  { id: 's2', month: 'March',  year: 2026, basic: 85000, allowance: 15000, tax: 8500,  netPay: 91500 },
  { id: 's3', month: 'February', year: 2026, basic: 82000, allowance: 14000, tax: 8200, netPay: 87800 },
];

const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface PayrollViewProps { userName: string; }

const PayrollView: React.FC<PayrollViewProps> = ({ userName }) => {
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequisition[]>([
    { id: 'pr_001', item: 'Cloud Infrastructure Subscription', estimatedCost: 12500, purpose: 'Monthly AWS commitment for staging environments.', status: 'Approved', date: '2026-04-01' },
  ]);
  const [form, setForm] = useState({ item: '', cost: '', purpose: '' });
  const [expandedSlip, setExpandedSlip] = useState<string | null>(null);

  const handleSubmitPurchase = () => {
    if (!form.item || !form.cost) return;
    setPurchaseRequests([{ id: `pr_${Date.now()}`, item: form.item, estimatedCost: Number(form.cost), purpose: form.purpose, status: 'Pending', date: new Date().toISOString().split('T')[0] }, ...purchaseRequests]);
    setForm({ item: '', cost: '', purpose: '' });
    setShowPurchaseForm(false);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Compensation & Finance</h2>
          <p className="text-slate-500 font-medium">Payroll ledger and purchase requisition portal for {userName}</p>
        </div>
        <button onClick={() => setShowPurchaseForm(true)} className="flex items-center gap-2 bg-[#F4911F] text-white px-5 py-2.5 rounded-2xl font-bold hover:bg-[#d97e16] transition-all shadow-xl shadow-[#F4911F]/20">
          <Plus size={18} /> New Purchase Request
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Current Month Pay', value: fmt(91500), icon: <Wallet size={20} className="text-[#005F6B]" />, bg: 'bg-[#005F6B]/10' },
          { label: 'YTD Earnings', value: fmt(270800), icon: <Wallet size={20} className="text-emerald-600" />, bg: 'bg-emerald-50' },
          { label: 'Tax Deducted (YTD)', value: fmt(25200), icon: <FileCheck size={20} className="text-amber-600" />, bg: 'bg-amber-50' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
            <div className={`w-10 h-10 ${c.bg} rounded-2xl flex items-center justify-center mb-4`}>{c.icon}</div>
            <div className="text-2xl font-black text-slate-800">{c.value}</div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Salary Slips */}
      <div>
        <h3 className="text-lg font-black text-slate-800 mb-4 uppercase tracking-tight">Salary Slips</h3>
        <div className="space-y-3">
          {SALARY_DATA.map((slip) => (
            <div key={slip.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between p-5 cursor-pointer" onClick={() => setExpandedSlip(expandedSlip === slip.id ? null : slip.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#005F6B]/10 rounded-2xl flex items-center justify-center">
                    <FileCheck size={20} className="text-[#005F6B]" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-800">{slip.month} {slip.year}</p>
                    <p className="text-xs font-medium text-slate-400">Net Pay: <span className="font-black text-[#005F6B]">{fmt(slip.netPay)}</span></p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button className="flex items-center gap-2 text-[#005F6B] bg-[#005F6B]/10 hover:bg-[#005F6B]/20 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors" onClick={(e) => e.stopPropagation()}>
                    <Download size={14} /> Download
                  </button>
                  <button className="p-2 text-slate-400 hover:text-slate-600" onClick={(e) => { e.stopPropagation(); setExpandedSlip(expandedSlip === slip.id ? null : slip.id); }}>
                    <Eye size={18} />
                  </button>
                </div>
              </div>
              {expandedSlip === slip.id && (
                <div className="border-t border-slate-100 p-5 bg-slate-50/50 grid grid-cols-4 gap-4">
                  {[{ label: 'Basic Salary', value: fmt(slip.basic) }, { label: 'Allowances', value: fmt(slip.allowance) }, { label: 'Tax Deducted', value: fmt(slip.tax) }, { label: 'Net Pay', value: fmt(slip.netPay) }].map((row) => (
                    <div key={row.label} className="bg-white rounded-xl p-4 border border-slate-100">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{row.label}</p>
                      <p className="text-base font-black text-slate-800 mt-1">{row.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Purchase Requisitions */}
      <div>
        <h3 className="text-lg font-black text-slate-800 mb-4 uppercase tracking-tight">Purchase Requisitions</h3>
        <div className="space-y-3">
          {purchaseRequests.map((req) => (
            <div key={req.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-slate-800">{req.item}</p>
                <p className="text-xs text-slate-400 font-medium mt-0.5">{req.purpose}</p>
                <p className="text-xs font-black text-[#005F6B] mt-1">{fmt(req.estimatedCost)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border ${
                  req.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                  req.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                  'bg-amber-50 text-amber-700 border-amber-100'
                }`}>{req.status}</span>
                <span className="text-[10px] font-bold text-slate-400">{req.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Purchase Form Modal */}
      {showPurchaseForm && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800">New Purchase Request</h3>
              <button onClick={() => setShowPurchaseForm(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Item / Service</label>
                <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F4911F]/20 focus:border-[#F4911F]" placeholder="e.g. Software License" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Estimated Cost (₹)</label>
                <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F4911F]/20 focus:border-[#F4911F]" placeholder="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Purpose / Justification</label>
                <textarea rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F4911F]/20 focus:border-[#F4911F] resize-none" placeholder="Explain why this purchase is needed..." value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowPurchaseForm(false)} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200">Cancel</button>
              <button onClick={handleSubmitPurchase} disabled={!form.item || !form.cost} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-[#F4911F] hover:bg-[#d97e16] disabled:opacity-50 shadow-lg">Submit Request</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollView;
