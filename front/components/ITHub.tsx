import React, { useState, useEffect } from 'react';
import { Monitor, Laptop, Send, CheckCircle, Clock, AlertTriangle, Plus, X, Loader2 } from 'lucide-react';
import { fetchITRequests, createITRequest, ITRequestItem } from '../services/itRequestService';
import { useAuth } from '../auth/AuthContext';

type ITRequestType = 'Service Request' | 'Equipment Request';
type Priority = 'Urgent' | 'Standard' | 'Low';
type Status = 'Open' | 'Resolved' | 'Pending Approval';

const statusStyles: Record<Status, string> = {
  Resolved:           'bg-emerald-50 text-emerald-700 border-emerald-100',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-100',
  Open:               'bg-blue-50 text-blue-600 border-blue-100',
};
const statusIcons: Record<Status, React.ReactNode> = {
  Resolved:           <CheckCircle size={14} />,
  'Pending Approval': <Clock size={14} />,
  Open:               <AlertTriangle size={14} />,
};

interface ITHubProps { userName: string; }

const ITHub: React.FC<ITHubProps> = ({ userName }) => {
  const { user } = useAuth();
  const [activeType, setActiveType] = useState<ITRequestType>('Service Request');
  const [requests, setRequests] = useState<ITRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ subject: '', description: '', priority: 'Standard' as Priority });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchITRequests(user?.id);
        setRequests(data);
      } catch {
        setRequests([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [user?.id]);

  const visible = requests.filter((r) => r.type === activeType);

  const handleSubmit = async () => {
    if (!form.subject || !user?.id) return;
    setSubmitting(true);
    try {
      const created = await createITRequest({
        userId: user.id,
        userName: user.name || userName,
        type: activeType,
        subject: form.subject,
        description: form.description,
        priority: form.priority,
      });
      setRequests([created, ...requests]);
      setForm({ subject: '', description: '', priority: 'Standard' });
      setShowForm(false);
    } catch {
      // keep modal open
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">IT Hub</h2>
          <p className="text-slate-500 text-sm font-medium">IT support and equipment requests for {userName}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-[#005F6B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#004a54] transition-all shadow-lg shadow-[#005F6B]/20"
        >
          <Plus size={18} /> New Request
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200">
        {(['Service Request', 'Equipment Request'] as ITRequestType[]).map((type) => (
          <button
            key={type}
            onClick={() => setActiveType(type)}
            className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${
              activeType === type ? 'border-[#005F6B] text-[#005F6B]' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            {type === 'Service Request' ? <Monitor size={16} /> : <Laptop size={16} />}
            {type}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {(['Open', 'Pending Approval', 'Resolved'] as Status[]).map((s) => {
          const count = requests.filter((r) => r.status === s && r.type === activeType).length;
          return (
            <div key={s} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm text-center">
              <div className="text-2xl font-black text-slate-800 mb-1">{loading ? '—' : count}</div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s}</p>
            </div>
          );
        })}
      </div>

      {/* Request List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
          <Loader2 size={32} className="mx-auto text-[#005F6B] animate-spin mb-3" />
          <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Loading requests...</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
              <Monitor size={40} className="mx-auto mb-4 text-slate-200" />
              <p className="text-sm font-black text-slate-300 uppercase tracking-widest">No requests found</p>
            </div>
          ) : visible.map((req) => (
            <div key={req.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-[#005F6B]/20 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <h3 className="text-sm font-black text-slate-800">{req.subject}</h3>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full border uppercase tracking-widest ${statusStyles[req.status]}`}>
                      {statusIcons[req.status]} {req.status}
                    </span>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest ${
                      req.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' :
                      req.priority === 'Standard' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>{req.priority}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium">{req.description}</p>
                  {req.createdAt && <p className="text-[10px] font-bold text-slate-400 mt-2">Submitted: {req.createdAt.split('T')[0]}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Request Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800">New {activeType}</h3>
              <button onClick={() => setShowForm(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Subject</label>
                <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]" placeholder="Brief description of the issue" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Description</label>
                <textarea rows={4} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] resize-none" placeholder="Detailed description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Priority</label>
                <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  <option value="Urgent">Urgent</option>
                  <option value="Standard">Standard</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200">Cancel</button>
              <button
                onClick={handleSubmit}
                disabled={!form.subject || submitting}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-[#005F6B] hover:bg-[#004a54] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Submit Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ITHub;
