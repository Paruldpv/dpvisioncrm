import React, { useState } from 'react';
import { X, Globe, Mail, MousePointerClick, UserCircle2, Phone, Briefcase, Plus, Clock, Calendar } from 'lucide-react';

export enum DealStageNew {
  NEW_LEADS    = 'New Leads',
  INTERESTED   = 'Interested',
  CATALOG_SENT = 'Catalog Sent',
  QUOTATIONS   = 'Quotations',
  SAMPLES      = 'Samples',
  VISITS       = 'Visits',
  BAD_FIT      = 'Bad Fit',
  NO_RESPONSE  = 'No Response',
}

export interface DealLog { id: string; date: string; message: string; }

export interface CrmDeal {
  id: string; title: string; company: string; contactName: string;
  contactEmail: string; phone?: string; value: number; score: number;
  stage: DealStageNew; expectedCloseDate: string; assignedTo: string;
  notes: string; createdAt: string; websiteVisits?: number;
  emailInteractions?: number; formSubmits?: number; acquisitionSource?: string;
  logs?: DealLog[]; projectScope?: string;
}

interface LeadProfileModalProps {
  deal: CrmDeal;
  onClose: () => void;
  onSave: (updated: CrmDeal) => void;
}

const LeadProfileModal: React.FC<LeadProfileModalProps> = ({ deal, onClose, onSave }) => {
  const [edited, setEdited] = useState<CrmDeal>({
    ...deal,
    websiteVisits:      deal.websiteVisits      ?? 12,
    emailInteractions:  deal.emailInteractions  ?? 8,
    formSubmits:        deal.formSubmits        ?? 2,
    acquisitionSource:  deal.acquisitionSource  ?? 'WhatsApp Biz',
    projectScope:       deal.projectScope       ?? '',
    logs: deal.logs ?? [
      { id: '1', date: '2026-02-28', message: 'follow up' },
      { id: '2', date: '2026-02-28', message: 'Sent formal quotation.' },
    ],
  });
  const [newLog, setNewLog] = useState('');

  const addLog = () => {
    if (!newLog.trim()) return;
    setEdited({ ...edited, logs: [{ id: Date.now().toString(), date: new Date().toISOString().split('T')[0], message: newLog }, ...(edited.logs || [])] });
    setNewLog('');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] w-full max-w-5xl shadow-2xl my-8 animate-fadeIn flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-8 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-[#005F6B] text-white rounded-2xl flex items-center justify-center shadow-lg">
              <Briefcase size={24} />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Profile: {edited.contactName}</h2>
                <span className="bg-slate-100 text-slate-500 text-xs font-black px-3 py-1 rounded-full tracking-widest uppercase">
                  LD-{edited.id.replace('d', '849')}
                </span>
                <span className="bg-emerald-100 text-emerald-700 text-xs font-black px-3 py-1 rounded-full tracking-widest uppercase flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {edited.score} Score · Hot Lead
                </span>
              </div>
              <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-widest">{edited.company}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-3 gap-8">
            {/* Left 2/3 */}
            <div className="col-span-2 space-y-8">
              {/* Engagement Stats */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { icon: <Globe size={24} className="mx-auto text-blue-500 mb-3" />, value: edited.websiteVisits, label: 'Website Visits' },
                  { icon: <Mail size={24} className="mx-auto text-amber-500 mb-3" />, value: edited.emailInteractions, label: 'Email Interactions' },
                  { icon: <MousePointerClick size={24} className="mx-auto text-emerald-500 mb-3" />, value: edited.formSubmits, label: 'Form Submits' },
                ].map((s) => (
                  <div key={s.label} className="bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm">
                    {s.icon}
                    <div className="text-3xl font-black text-slate-900">{s.value}</div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Core Identity */}
              <div>
                <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-3 py-1 rounded-full tracking-widest uppercase mb-4 inline-block">Core Identity</span>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3">
                    <UserCircle2 size={20} className="text-slate-400" />
                    <input type="text" value={edited.contactName} onChange={(e) => setEdited({ ...edited, contactName: e.target.value })} className="bg-transparent border-none focus:outline-none font-bold text-slate-700 w-full" />
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3">
                    <Phone size={20} className="text-slate-400" />
                    <input type="text" value={edited.phone || ''} onChange={(e) => setEdited({ ...edited, phone: e.target.value })} className="bg-transparent border-none focus:outline-none font-bold text-slate-700 w-full" />
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3 col-span-2">
                    <Mail size={20} className="text-slate-400" />
                    <input type="email" value={edited.contactEmail} onChange={(e) => setEdited({ ...edited, contactEmail: e.target.value })} className="bg-transparent border-none focus:outline-none font-bold text-slate-700 w-full" />
                  </div>
                </div>
              </div>

              {/* Lifecycle */}
              <div>
                <span className="bg-emerald-50 text-emerald-600 text-[10px] font-black px-3 py-1 rounded-full tracking-widest uppercase mb-4 inline-block">Lifecycle Status</span>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Current State</label>
                    <select value={edited.stage} onChange={(e) => setEdited({ ...edited, stage: e.target.value as DealStageNew })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 appearance-none">
                      {Object.values(DealStageNew).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Assigned To</label>
                    <input type="text" value={edited.assignedTo} onChange={(e) => setEdited({ ...edited, assignedTo: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Acquisition Source</label>
                    <select value={edited.acquisitionSource} onChange={(e) => setEdited({ ...edited, acquisitionSource: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none appearance-none">
                      {['WhatsApp Biz', 'Website Form', 'Cold Call', 'Referral'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Project Scope */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-3 py-1 rounded-full tracking-widest uppercase inline-block">Project Scope</span>
                  <button className="text-[#005F6B] bg-[#005F6B]/10 hover:bg-[#005F6B]/20 px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors">
                    <Clock size={14} /> Schedule Follow-up
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Project Valuation (INR)</label>
                    <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3 w-1/2">
                      <span className="text-slate-400 font-bold">₹</span>
                      <input type="number" value={edited.value} onChange={(e) => setEdited({ ...edited, value: Number(e.target.value) })} className="bg-transparent border-none focus:outline-none font-bold text-slate-700 w-full" />
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-4 flex items-start gap-3">
                    <Briefcase size={20} className="text-slate-400 shrink-0 mt-0.5" />
                    <textarea
                      value={edited.projectScope}
                      onChange={(e) => setEdited({ ...edited, projectScope: e.target.value })}
                      placeholder="Detailed project requirements..."
                      className="bg-transparent border-none focus:outline-none font-medium text-slate-600 w-full min-h-[80px] resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right 1/3 — Comm Log */}
            <div className="col-span-1 border-l border-slate-100 pl-8 flex flex-col">
              <span className="bg-amber-50 text-amber-600 text-[10px] font-black px-3 py-1 rounded-full tracking-widest uppercase mb-4 self-start">Communication Log</span>
              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={newLog}
                  onChange={(e) => setNewLog(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addLog()}
                  placeholder="Log latest update..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] transition-all"
                />
                <button onClick={addLog} className="bg-[#005F6B] text-white w-12 h-12 rounded-2xl flex items-center justify-center hover:bg-[#004a54] transition-colors shadow-lg shadow-[#005F6B]/20 shrink-0">
                  <Plus size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {(edited.logs || []).map((log) => (
                  <div key={log.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                      <Calendar size={12} />
                      {log.date}
                    </div>
                    <p className="text-sm font-medium text-slate-700 leading-relaxed">{log.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-4 p-6 border-t border-slate-100 shrink-0">
          <button onClick={onClose} className="px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50 transition-colors">Dismiss</button>
          <button onClick={() => onSave(edited)} className="bg-[#005F6B] text-white px-8 py-3 rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-[#005F6B]/20 hover:bg-[#004a54] transition-colors">
            Commit Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default LeadProfileModal;
