import React, { useState, useRef, useEffect } from 'react';
import { Calendar, Plus, CheckCircle, XCircle, Clock, Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { fetchLeaves, createLeave, LeaveItem } from '../services/leaveService';
import { useAuth } from '../auth/AuthContext';

type LeaveType   = 'Casual' | 'Sick' | 'Paid';
type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

const statusStyles: Record<LeaveStatus, { bg: string; text: string; icon: React.ReactNode }> = {
  Approved: { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: <CheckCircle size={14} /> },
  Rejected: { bg: 'bg-rose-50',    text: 'text-rose-700',    icon: <XCircle    size={14} /> },
  Pending:  { bg: 'bg-amber-50',   text: 'text-amber-700',   icon: <Clock      size={14} /> },
};

interface LeaveViewProps { userName: string; }

const LeaveView: React.FC<LeaveViewProps> = ({ userName }) => {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attachment, setAttachment] = useState<string | null>(null);
  const [form, setForm] = useState({ type: 'Casual' as LeaveType, startDate: '', endDate: '', reason: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchLeaves(user?.id);
        setLeaves(data);
      } catch {
        setLeaves([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [user?.id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAttachment(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!form.startDate || !form.reason || !user?.id) return;
    setSubmitting(true);
    try {
      const created = await createLeave({
        userId: user.id,
        userName: user.name || userName,
        type: form.type,
        startDate: form.startDate,
        endDate: form.endDate || form.startDate,
        reason: form.reason,
        attachment: attachment ?? undefined,
      });
      setLeaves([created, ...leaves]);
      setForm({ type: 'Casual', startDate: '', endDate: '', reason: '' });
      setAttachment(null);
      setShowForm(false);
    } catch {
      // keep form open
    } finally {
      setSubmitting(false);
    }
  };

  const balances = [
    { title: 'Paid Leave',     balance: 12, total: 20, color: 'border-[#005F6B]', fill: 'bg-[#005F6B]' },
    { title: 'Medical Leave',  balance: 4,  total: 10, color: 'border-rose-500',  fill: 'bg-rose-500'  },
    { title: 'Emergency',      balance: 6,  total: 10, color: 'border-amber-500', fill: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Absence Registry</h2>
          <p className="text-slate-500 text-sm font-medium">Time-off allocation and requests for {userName}</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-[#005F6B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#004a54] transition-all shadow-lg shadow-[#005F6B]/20"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Cancel Request' : 'Lodge Request'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Balance Cards */}
        <div className="lg:col-span-1 space-y-3">
          {balances.map((b) => (
            <div key={b.title} className={`bg-white rounded-3xl border-l-4 ${b.color} border border-slate-100 shadow-sm p-5`}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{b.title}</p>
              <p className="text-3xl font-black text-slate-800 mt-2">{b.balance}<span className="text-base text-slate-400 font-medium">/{b.total}</span></p>
              <div className="h-2 bg-slate-100 rounded-full mt-3 overflow-hidden">
                <div className={`h-full ${b.fill} rounded-full`} style={{ width: `${(b.balance / b.total) * 100}%` }} />
              </div>
              <p className="text-[10px] text-slate-400 font-medium mt-1">{b.total - b.balance} days used</p>
            </div>
          ))}
        </div>

        {/* Right Content */}
        <div className="lg:col-span-3">
          {/* Form */}
          {showForm && (
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-4 animate-slideDown">
              <h3 className="text-lg font-black text-slate-800 mb-6">New Leave Request</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Leave Type</label>
                    <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as LeaveType })}>
                      <option value="Casual">Casual</option>
                      <option value="Sick">Sick</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Start Date</label>
                    <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">End Date</label>
                    <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Reason</label>
                  <textarea rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] resize-none" placeholder="Reason for leave..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Attachment (Optional)</label>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-colors">
                      <ImageIcon size={14} /> Upload
                    </button>
                    {attachment && <span className="text-xs text-emerald-600 font-bold">File attached ✓</span>}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*,application/pdf" onChange={handleFileChange} className="hidden" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => { setShowForm(false); setAttachment(null); }} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200">Cancel</button>
                  <button
                    onClick={handleSubmit}
                    disabled={!form.startDate || !form.reason || submitting}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-[#005F6B] hover:bg-[#004a54] disabled:opacity-50 shadow-lg flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                    Submit Request
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Leave History */}
          <h3 className="text-sm font-black text-slate-600 uppercase tracking-widest mb-3">Leave History</h3>
          {loading ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-10 text-center">
              <Loader2 size={28} className="mx-auto text-[#005F6B] animate-spin mb-2" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Loading records...</p>
            </div>
          ) : leaves.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
              <p className="text-sm font-black text-slate-300 uppercase tracking-widest">No leave records found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((leave) => {
                const s = statusStyles[leave.status];
                return (
                  <div key={leave.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#005F6B]/10 rounded-2xl flex items-center justify-center">
                          <Calendar size={18} className="text-[#005F6B]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{leave.type} Leave</span>
                            <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                              {s.icon} {leave.status}
                            </span>
                          </div>
                          <p className="text-sm font-black text-slate-800 mt-0.5">{leave.startDate} → {leave.endDate}</p>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">{leave.reason}</p>
                        </div>
                      </div>
                      <p className="text-[10px] font-bold text-slate-300 shrink-0">Applied: {leave.appliedDate}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveView;
