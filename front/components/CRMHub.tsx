import React, { useMemo, useState } from 'react';
import {
  Plus, Target, Bot, PhoneCall, FileText, Settings, RefreshCw,
  UserCircle2, MessageSquare, Edit2, Clock, DollarSign, ShieldCheck,
  Sparkles, ThumbsUp, BookOpen, XCircle, PhoneOff, CheckCircle2,
  BarChart2, Users, Phone, Trash2, Mail, Building2, TrendingUp,
  Download, MapPin, Hash, Star, CreditCard, ArrowRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import LeadProfileModal, { CrmDeal, DealStageNew, DealLog } from './LeadProfileModal';
import { LeadsView } from './LeadsView';
import { DemoDashboard } from './DemoDashboard';
import { ProposalsView } from './ProposalsView';
import { AgreementsView } from './AgreementsView';
import { ScheduleDemoModal } from './ScheduleDemoModal';
import {
  Deal, DealStage, Contact, Demo, DemoFollowUp, DemoRecording,
  StoredPdfDocument,
} from '../types';

/* ─── Types ─────────────────────────────────────────────── */
type CRMTabId =
  | 'analytics'
  | 'leads'
  | 'pipeline'
  | 'demos'
  | 'proposals'
  | 'agreements'
  | 'directory'
  | 'chatbot'
  | 'calling'
  | 'quotations';

interface CRMHubProps {
  userName: string;
  userRole: string;
  deals: Deal[];
  contacts: Contact[];
  demos: Demo[];
  onCreateDeal: (deal: Omit<Deal, 'id'>) => Promise<Deal>;
  onUpdateDeal: (dealId: string, updates: Partial<Omit<Deal, 'id'>> & { stage?: DealStage }) => Promise<Deal>;
  onMoveDeal: (dealId: string, newStage: DealStage) => Promise<void>;
  onDeleteDeal: (dealId: string) => Promise<void>;
  onAddLead: (lead: Omit<Contact, 'id'>) => Promise<void>;
  onCreateContact: (contact: Omit<Contact, 'id'>) => Promise<void>;
  onUpdateContact: (contactId: string, updates: Partial<Contact>) => Promise<Contact>;
  onDeleteContact: (contactId: string) => Promise<void>;
  onCreateDemo: (payload: Omit<Demo, 'id'>) => Promise<void>;
  onUpdateDemo: (demoId: string, updates: Partial<Omit<Demo, 'id'>>) => Promise<void>;
  onAddFollowUp: (demoId: string, payload: DemoFollowUp) => Promise<void>;
  onAddRecording: (demoId: string, payload: DemoRecording) => Promise<void>;
  onPromoteToProposal: (demo: Demo) => Promise<void>;
  onScheduleGoogleDemo?: (payload: Omit<Demo, 'id'>) => Promise<{ demo?: Demo; meetLink?: string; calendarHtmlLink?: string; authUrl?: string }>;
  onSyncGoogleDemo?: (demoId: string) => Promise<{ demo?: Demo; calendarHtmlLink?: string; meetLink?: string; authUrl?: string }>;
  onDocumentSaved: (deal: Deal) => void;
  onOpenInvoice: (deal: Deal) => void;
  onUploadProposalPdf: (dealId: string, pdf: StoredPdfDocument) => Promise<Deal>;
  onUploadAgreementPdf: (dealId: string, pdf: StoredPdfDocument) => Promise<Deal>;
  onAssignLead: (leadId: string, assignee: string) => Promise<void>;
  onCreateDealFromLead: (lead: Contact, stage: 'Lead' | 'Qualified' | 'Not Interested') => Promise<void>;
  visibleLeads: Contact[];
  directoryContacts: Contact[];
}

/* ─── Constants ─────────────────────────────────────────── */
const ALL_STAGES: DealStage[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost', 'Not Interested'];

const STAGE_CONFIG: Record<DealStage, { icon: React.FC<{ size?: number; className?: string }>; color: string }> = {
  'Lead':           { icon: Sparkles,     color: 'amber'   },
  'Qualified':      { icon: ThumbsUp,     color: 'indigo'  },
  'Proposal':       { icon: FileText,     color: 'blue'    },
  'Negotiation':    { icon: BookOpen,     color: 'orange'  },
  'Closed Won':     { icon: CheckCircle2, color: 'emerald' },
  'Closed Lost':    { icon: XCircle,      color: 'rose'    },
  'Not Interested': { icon: PhoneOff,     color: 'slate'   },
};

const CHART_COLORS = ['#F4911F', '#5C2D51', '#005F6B', '#10b981', '#f59e0b', '#ef4444', '#94a3b8'];

/* ─── Helpers ───────────────────────────────────────────── */
const getStageDisplayName = (stage: DealStage): string => {
  if (stage === 'Lead') return 'Contact Later';
  return stage;
};

const scoreBadge = (score?: number) => {
  const s = score ?? 50;
  if (s >= 80) return 'bg-emerald-100 text-emerald-700';
  if (s >= 50) return 'bg-amber-100 text-amber-700';
  return 'bg-rose-100 text-rose-700';
};

const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const exportContactsCsv = (contacts: Contact[]) => {
  const header = ['Name', 'Company', 'Email', 'Phone', 'Lead Source', 'Status', 'GST', 'Address'];
  const rows = contacts.map((c) => [c.name, c.company, c.email, c.phone, c.leadSource, c.status, c.gstNumber ?? '', c.address ?? '']);
  const csv = [header, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'closed-won-customers.csv'; a.click();
  URL.revokeObjectURL(url);
};

/* ═══════════════════════════════════════════════════════════
   Main Component
═══════════════════════════════════════════════════════════ */
const CRMHub: React.FC<CRMHubProps> = ({
  userName, userRole,
  deals, contacts, demos,
  onCreateDeal, onUpdateDeal, onMoveDeal, onDeleteDeal,
  onAddLead, onCreateContact, onUpdateContact, onDeleteContact,
  onCreateDemo, onUpdateDemo, onAddFollowUp, onAddRecording,
  onPromoteToProposal, onScheduleGoogleDemo, onSyncGoogleDemo,
  onDocumentSaved, onOpenInvoice, onUploadProposalPdf, onUploadAgreementPdf,
  onAssignLead, onCreateDealFromLead,
  visibleLeads, directoryContacts,
}) => {
  const [tab, setTab] = useState<CRMTabId>('pipeline');
  const [selectedStage, setSelectedStage] = useState<DealStage>('Lead');
  const [editingDeal, setEditingDeal] = useState<CrmDeal | null>(null);
  const [addingDeal, setAddingDeal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newDeal, setNewDeal] = useState<Partial<Deal & { phone: string; score: number }>>({
    title: '', company: '', contactName: '', expectedClose: '',
    value: 0, probability: 50, priority: 'Medium', stage: 'Lead',
    phone: '', score: 50,
  });
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [savingNote, setSavingNote] = useState<Record<string, boolean>>({});
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoSeed, setDemoSeed] = useState<Partial<Omit<Demo, 'id'>>>({});

  /* ── Computed ── */
  const stageDeals = useMemo(
    () => deals.filter((d) => d.stage === selectedStage),
    [deals, selectedStage],
  );
  const pipelineValue = useMemo(() => deals.reduce((acc, d) => acc + (d.value || 0), 0), [deals]);
  const avgScore = useMemo(
    () => deals.length ? Math.round(deals.reduce((a, d) => a + (d.score ?? 50), 0) / deals.length) : 0,
    [deals],
  );
  const thisMonthNew = useMemo(() => {
    const now = new Date();
    return deals.filter((d) => {
      if (!d.referredAt) return false;
      const dt = new Date(d.referredAt);
      return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear();
    }).length;
  }, [deals]);
  const funnelData = useMemo(
    () => ALL_STAGES.map((s) => ({ name: getStageDisplayName(s), deals: deals.filter((d) => d.stage === s).length })),
    [deals],
  );
  const conversionRate = useMemo(
    () => deals.length ? ((deals.filter((d) => d.stage === 'Closed Won').length / deals.length) * 100).toFixed(1) : '0.0',
    [deals],
  );
  const topPerformers = useMemo(() => {
    const map: Record<string, number> = {};
    deals.filter((d) => d.stage === 'Closed Won').forEach((d) => {
      const c = d.contactName || 'Unknown';
      map[c] = (map[c] || 0) + d.value;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [deals]);
  const stageDistribution = useMemo(
    () => ALL_STAGES.map((s, i) => ({ name: getStageDisplayName(s), value: deals.filter((d) => d.stage === s).length, fill: CHART_COLORS[i] })),
    [deals],
  );

  /* ── Handlers ── */
  const toCrmDeal = (d: Deal): CrmDeal => ({
    id: d.id,
    title: d.title,
    company: d.company,
    contactName: d.contactName,
    contactEmail: contacts.find((c) => c.company === d.company && c.name === d.contactName)?.email ?? '',
    phone: d.phone ?? contacts.find((c) => c.company === d.company && c.name === d.contactName)?.phone ?? '',
    value: d.value,
    score: d.score ?? 50,
    stage: (d.stage as DealStageNew) ?? DealStageNew.NEW_LEADS,
    expectedCloseDate: d.expectedClose,
    assignedTo: d.contactName,
    notes: d.note ?? '',
    createdAt: d.referredAt ?? new Date().toISOString().split('T')[0],
    logs: d.logs?.map((l) => ({ id: l.id, date: l.date, message: l.message })) ?? [],
  });

  const handleSaveNote = async (dealId: string) => {
    const note = noteInputs[dealId];
    if (note === undefined || note.trim() === '') return;
    setSavingNote((prev) => ({ ...prev, [dealId]: true }));
    try {
      const now = new Date().toISOString().split('T')[0];
      const currentDeal = deals.find((d) => d.id === dealId);
      const existingLogs = currentDeal?.logs ?? [];
      const newLog = { id: Date.now().toString(), date: now, message: note, author: userName };
      await onUpdateDeal(dealId, { note, logs: [newLog, ...existingLogs] });
      setNoteInputs((prev) => ({ ...prev, [dealId]: '' }));
    } finally {
      setSavingNote((prev) => ({ ...prev, [dealId]: false }));
    }
  };

  const handleModalSave = async (updated: CrmDeal) => {
    setSaving(true);
    try {
      await onUpdateDeal(updated.id, {
        title: updated.title,
        company: updated.company,
        contactName: updated.contactName,
        value: updated.value,
        score: updated.score,
        note: updated.notes,
        logs: updated.logs?.map((l: DealLog) => ({ id: l.id, date: l.date, message: l.message })),
      });
      setEditingDeal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddDeal = async () => {
    if (!newDeal.title || !newDeal.company) return;
    setSaving(true);
    try {
      await onCreateDeal({
        title: newDeal.title!,
        company: newDeal.company!,
        contactName: newDeal.contactName || '',
        value: newDeal.value || 0,
        stage: (newDeal.stage as DealStage) || 'Lead',
        probability: newDeal.probability || 50,
        priority: (newDeal.priority as 'Low' | 'Medium' | 'High') || 'Medium',
        expectedClose: newDeal.expectedClose || new Date().toISOString().split('T')[0],
        referredAt: new Date().toISOString().split('T')[0],
        score: newDeal.score ?? 50,
        phone: newDeal.phone ?? '',
      });
      setAddingDeal(false);
      setNewDeal({ title: '', company: '', contactName: '', expectedClose: '', value: 0, probability: 50, priority: 'Medium', stage: 'Lead', phone: '', score: 50 });
    } finally {
      setSaving(false);
    }
  };

  const scheduleDemoForDeal = (deal: Deal) => {
    const contact = contacts.find((c) => c.company === deal.company && c.name === deal.contactName);
    setDemoSeed({
      clientName: contact?.name || deal.contactName || '',
      companyName: deal.company,
      phone: contact?.phone || deal.phone || '',
      email: contact?.email || '',
      productDemoed: deal.title,
      salesPerson: contact?.assignedTo || '',
      demoDate: new Date().toISOString().split('T')[0],
      demoMode: 'Online',
      demoDuration: '45 mins',
      requirementNotes: contact?.lastMessage || '',
    });
    setShowDemoModal(true);
  };

  /* ── Tab config ── */
  const mainTabs: { id: CRMTabId; label: string; icon: React.FC<{ size?: number }> }[] = [
    { id: 'analytics',  label: 'Analytics',   icon: BarChart2   },
    { id: 'leads',      label: 'Leads',        icon: Users       },
    { id: 'pipeline',   label: 'Pipeline',     icon: Target      },
    { id: 'demos',      label: 'Demos',        icon: Phone       },
    { id: 'proposals',  label: 'Proposals',    icon: FileText    },
    { id: 'agreements', label: 'Agreements',   icon: ShieldCheck },
    { id: 'directory',  label: 'Directory',    icon: Building2   },
  ];
  const aiTabs: { id: CRMTabId; label: string; icon: React.FC<{ size?: number }> }[] = [
    { id: 'chatbot',    label: 'AI Chat Bot',  icon: Bot         },
    { id: 'calling',    label: 'AI Calling',   icon: PhoneCall   },
    { id: 'quotations', label: 'Quotations',   icon: FileText    },
  ];

  /* ════════════════════════════════════════════════════════ */
  return (
    <div className="space-y-4 animate-fadeIn">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">CRM Hub</h2>
          <p className="text-sm font-medium text-slate-400 mt-0.5">Pipeline, leads, demos, AI agents &amp; analytics</p>
        </div>
        {tab === 'pipeline' && (
          <button
            onClick={() => setAddingDeal(true)}
            className="bg-[#005F6B] text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-[#004a54] transition-colors shadow-lg shadow-[#005F6B]/20"
          >
            <Plus size={18} /> New Deal
          </button>
        )}
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto scrollbar-hide">
        {mainTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${
              tab === id
                ? 'border-[#005F6B] text-[#005F6B]'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
        {/* AI Hub divider */}
        <div className="flex items-center px-2 shrink-0">
          <div className="h-5 w-px bg-slate-200 mx-1" />
          <span className="text-[9px] font-black text-[#F4911F] uppercase tracking-widest ml-2 mr-1">AI Hub</span>
        </div>
        {aiTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${
              tab === id
                ? 'border-[#F4911F] text-[#F4911F]'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════════
          Tab: Analytics
      ════════════════════════════════════════════ */}
      {tab === 'analytics' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Deals',    value: deals.length.toString(),    icon: Target,       color: 'blue'    },
              { label: 'Pipeline Value', value: fmt(pipelineValue),          icon: DollarSign,   color: 'teal'    },
              { label: 'Win Rate',       value: `${conversionRate}%`,        icon: TrendingUp,   color: 'emerald' },
              { label: 'Avg. Score',     value: avgScore.toString(),         icon: CheckCircle2, color: 'amber'   },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
                <div className={`w-11 h-11 rounded-2xl bg-${color}-50 flex items-center justify-center`}>
                  <Icon size={20} className={`text-${color}-600`} />
                </div>
                <div>
                  <div className="text-xl font-black text-slate-800">{value}</div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-widest">Pipeline Funnel</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={funnelData} barSize={28}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="deals" fill="#005F6B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-widest">Stage Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={stageDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {stageDistribution.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-widest">Top Performers (Won Deals)</h3>
              {topPerformers.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No won deals yet</p>
              ) : (
                <div className="space-y-3">
                  {topPerformers.map(([name, value], i) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#005F6B]/10 text-[#005F6B] text-xs font-black flex items-center justify-center">{i + 1}</span>
                      <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=28`} alt={name} className="w-7 h-7 rounded-lg" />
                      <span className="text-sm font-bold text-slate-700 flex-1 truncate">{name}</span>
                      <span className="text-sm font-black text-[#005F6B]">{fmt(value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="bg-gradient-to-br from-[#005F6B] via-[#004a54] to-[#5C2D51] p-6 rounded-3xl text-white">
              <h3 className="text-sm font-black uppercase tracking-widest text-white/70 mb-4">Conversion Summary</h3>
              <div className="space-y-4">
                <div>
                  <div className="text-4xl font-black">{conversionRate}%</div>
                  <div className="text-white/60 text-sm font-medium">Overall Win Rate</div>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                  {[
                    { label: 'Won',      value: deals.filter((d) => d.stage === 'Closed Won').length },
                    { label: 'Lost',     value: deals.filter((d) => d.stage === 'Closed Lost').length },
                    { label: 'Not Int.', value: deals.filter((d) => d.stage === 'Not Interested').length },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <div className="text-2xl font-black">{value}</div>
                      <div className="text-white/60 text-xs font-bold uppercase tracking-widest">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Leads
      ════════════════════════════════════════════ */}
      {tab === 'leads' && (
        <div className="animate-fadeIn">
          <LeadsView
            leads={visibleLeads}
            contacts={contacts}
            deals={deals}
            onAddLead={onAddLead}
            onAssignLead={onAssignLead}
            onCreateDeal={onCreateDealFromLead}
          />
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Pipeline
      ════════════════════════════════════════════ */}
      {tab === 'pipeline' && (
        <div className="bg-[#fdf8eb] p-6 rounded-3xl border border-slate-200/50 min-h-[600px]">

          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Deal Pipeline</h1>
              <p className="text-xs font-black text-[#D4AF37] uppercase tracking-widest mt-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#D4AF37]" /> Corporate Intelligence Platform
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="bg-white border border-slate-200 px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 shadow-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw size={14} /> REFRESH
            </button>
          </div>

          {/* Summary strip */}
          <div className="bg-white rounded-2xl border border-slate-100 flex flex-wrap items-center gap-6 px-6 py-3 mb-4 shadow-sm text-xs font-bold text-slate-600">
            <span>Total Deals: <span className="text-slate-900 font-black">{deals.length}</span></span>
            <span>Pipeline Value: <span className="text-[#005F6B] font-black">{fmt(pipelineValue)}</span></span>
            <span>Avg. Score: <span className="text-amber-600 font-black">{avgScore}</span></span>
            <span>This Month: <span className="text-indigo-600 font-black">{thisMonthNew} new</span></span>
          </div>

          {/* Stage selector cards */}
          <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar">
            {ALL_STAGES.map((stage) => {
              const { icon: Icon, color } = STAGE_CONFIG[stage];
              const count = deals.filter((d) => d.stage === stage).length;
              const active = selectedStage === stage;
              return (
                <button
                  key={stage}
                  onClick={() => setSelectedStage(stage)}
                  className={`flex items-center gap-3 px-5 py-3 rounded-2xl min-w-[190px] border-2 transition-all shrink-0 ${
                    active
                      ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm'
                      : 'bg-white border-transparent text-slate-500 hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <div className={`p-2 rounded-xl ${active ? `bg-${color}-100 text-${color}-600` : 'bg-slate-100 text-slate-400'}`}>
                    <Icon size={18} />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-black uppercase tracking-wider">{getStageDisplayName(stage)}</div>
                    <div className={`text-xs font-bold mt-0.5 ${active ? 'text-blue-500' : 'text-slate-400'}`}>{count} Deals</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stage label + hint */}
          <div className="flex items-center gap-3 mt-2 mb-4 px-2">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Stage:</span>
            <span className={`text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full ${
              selectedStage === 'Lead'           ? 'bg-amber-100 text-amber-700' :
              selectedStage === 'Closed Won'     ? 'bg-emerald-100 text-emerald-700' :
              selectedStage === 'Closed Lost'    ? 'bg-rose-100 text-rose-700' :
              selectedStage === 'Not Interested' ? 'bg-slate-100 text-slate-500' :
              'bg-blue-100 text-blue-700'
            }`}>{getStageDisplayName(selectedStage)}</span>
            {selectedStage === 'Lead' && (
              <span className="text-[10px] text-amber-600 font-bold italic">Add a note to record when to contact this lead</span>
            )}
            {selectedStage === 'Qualified' && (
              <span className="text-[10px] text-indigo-600 font-bold italic">Schedule a demo to advance qualified leads</span>
            )}
            {selectedStage === 'Negotiation' && (
              <span className="text-[10px] text-orange-600 font-bold italic">Record advance payment to move to Closed Won</span>
            )}
          </div>

          {/* Deals table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    {['Contact', 'Company / Deal', 'Value', 'Score', 'Expected Close',
                      selectedStage === 'Lead' ? 'Contact Later Note ★' : 'Note',
                      'Move Stage', 'Actions'].map((h) => (
                      <th key={h} className={`p-4 text-xs font-black text-slate-500 uppercase tracking-widest ${h.includes('★') ? 'text-amber-600' : ''}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stageDeals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-20">
                        <div className="text-4xl mb-3">📭</div>
                        <div className="text-sm font-black text-slate-300 uppercase tracking-widest">No deals in this stage</div>
                      </td>
                    </tr>
                  ) : stageDeals.map((deal) => {
                    const currentIdx = ALL_STAGES.indexOf(deal.stage);
                    const isLastStage = currentIdx === ALL_STAGES.length - 1;
                    const nextStage = !isLastStage ? ALL_STAGES[currentIdx + 1] : null;
                    const hasDemoForDeal = demos.some((d) => d.companyName === deal.company && d.clientName === deal.contactName);
                    const isContactLater = deal.stage === 'Lead';

                    return (
                      <tr key={deal.id} className={`border-b border-slate-50 transition-colors group ${isContactLater ? 'hover:bg-amber-50/30' : 'hover:bg-slate-50/80'}`}>

                        {/* Contact */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(deal.contactName || 'U')}&background=random&size=32`}
                              alt={deal.contactName}
                              className="w-8 h-8 rounded-lg shadow-sm"
                            />
                            <div>
                              <div className="text-sm font-black text-slate-800">{deal.contactName || '—'}</div>
                              <div className="text-xs text-slate-400">{deal.phone ?? ''}</div>
                            </div>
                          </div>
                        </td>

                        {/* Company / Deal */}
                        <td className="p-4">
                          <div className="text-sm font-bold text-slate-800">{deal.company}</div>
                          <div className="text-xs text-slate-400 truncate max-w-[160px]">{deal.title}</div>
                        </td>

                        {/* Value */}
                        <td className="p-4 text-sm font-black text-[#005F6B]">{fmt(deal.value)}</td>

                        {/* Score */}
                        <td className="p-4">
                          <span className={`text-xs font-black px-2 py-1 rounded-full ${scoreBadge(deal.score)}`}>
                            {deal.score ?? 50}
                          </span>
                        </td>

                        {/* Close date */}
                        <td className="p-4 text-xs font-medium text-slate-500">{deal.expectedClose || '—'}</td>

                        {/* Note (amber-styled for Contact Later) */}
                        <td className={`p-4 max-w-[210px] ${isContactLater ? 'bg-amber-50/60' : ''}`}>
                          {isContactLater && deal.note && (
                            <div className="mb-1.5 text-xs font-bold text-amber-700 bg-amber-100 border border-amber-200 px-2 py-1 rounded-lg">
                              📋 {deal.note.length > 45 ? deal.note.slice(0, 45) + '…' : deal.note}
                            </div>
                          )}
                          <div className="flex gap-1.5">
                            <input
                              value={noteInputs[deal.id] ?? ''}
                              onChange={(e) => setNoteInputs((prev) => ({ ...prev, [deal.id]: e.target.value }))}
                              onKeyDown={(e) => e.key === 'Enter' && void handleSaveNote(deal.id)}
                              placeholder={isContactLater ? 'When to contact…' : deal.note ? deal.note.slice(0, 22) + '…' : 'Add note…'}
                              className={`text-xs border rounded-lg px-2 py-1.5 w-full focus:outline-none focus:ring-1 ${
                                isContactLater
                                  ? 'bg-amber-50 border-amber-200 focus:ring-amber-300 placeholder-amber-400'
                                  : 'bg-slate-50 border-slate-200 focus:ring-[#005F6B]/30'
                              }`}
                            />
                            {noteInputs[deal.id] ? (
                              <button
                                onClick={() => void handleSaveNote(deal.id)}
                                disabled={savingNote[deal.id]}
                                className={`text-[10px] font-black text-white px-2 rounded-lg disabled:opacity-50 ${
                                  isContactLater ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#005F6B] hover:bg-[#004a54]'
                                }`}
                              >
                                {savingNote[deal.id] ? '…' : 'Save'}
                              </button>
                            ) : null}
                          </div>
                        </td>

                        {/* Move Stage controls */}
                        <td className="p-4">
                          <div className="flex flex-col gap-2">
                            <select
                              value={deal.stage}
                              onChange={(e) => void onMoveDeal(deal.id, e.target.value as DealStage)}
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs font-bold border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#005F6B]/30 cursor-pointer"
                            >
                              {ALL_STAGES.map((s) => (
                                <option key={s} value={s}>{getStageDisplayName(s)}</option>
                              ))}
                            </select>
                            {!isLastStage && nextStage && (
                              <button
                                onClick={() => void onMoveDeal(deal.id, nextStage)}
                                className="flex items-center gap-1 px-2 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-indigo-700 transition-all"
                                title={`Move to ${getStageDisplayName(nextStage)}`}
                              >
                                <ArrowRight size={10} /> {getStageDisplayName(nextStage).slice(0, 10)}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="p-4">
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => setEditingDeal(toCrmDeal(deal))}
                                className="w-7 h-7 rounded-lg bg-[#005F6B] text-white flex items-center justify-center hover:bg-[#004a54] shadow-sm"
                                title="Edit"
                              >
                                <Edit2 size={13} />
                              </button>
                              {['Proposal', 'Negotiation', 'Closed Won'].includes(deal.stage) && (
                                <button
                                  onClick={() => onOpenInvoice(deal)}
                                  className="w-7 h-7 rounded-lg bg-[#F4911F] text-white flex items-center justify-center hover:bg-[#d67a15] shadow-sm"
                                  title="Invoice"
                                >
                                  <DollarSign size={13} />
                                </button>
                              )}
                              <button
                                onClick={() => void onDeleteDeal(deal.id)}
                                className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center hover:bg-rose-200 shadow-sm"
                                title="Delete"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            {/* Stage-specific action buttons */}
                            {deal.stage === 'Qualified' && !hasDemoForDeal && (
                              <button
                                onClick={() => scheduleDemoForDeal(deal)}
                                className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-all"
                              >
                                📅 Schedule Demo
                              </button>
                            )}
                            {deal.stage === 'Qualified' && hasDemoForDeal && (
                              <button
                                onClick={() => setTab('demos')}
                                className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-600 hover:text-white transition-all"
                              >
                                👁 View Demo
                              </button>
                            )}
                            {deal.stage === 'Proposal' && (
                              <button
                                onClick={() => setTab('proposals')}
                                className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white transition-all"
                              >
                                📄 Open Proposal
                              </button>
                            )}
                            {deal.stage === 'Negotiation' && (
                              <>
                                <button
                                  onClick={() => setTab('agreements')}
                                  className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-600 hover:text-white transition-all"
                                >
                                  📝 Agreement
                                </button>
                                <button
                                  onClick={() => onOpenInvoice(deal)}
                                  className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-600 hover:text-white transition-all"
                                >
                                  💰 Advance Payment
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Demos
      ════════════════════════════════════════════ */}
      {tab === 'demos' && (
        <div className="animate-fadeIn">
          <DemoDashboard
            demos={demos}
            onCreateDemo={onCreateDemo}
            onUpdateDemo={onUpdateDemo}
            onAddFollowUp={onAddFollowUp}
            onAddRecording={onAddRecording}
            onPromoteToProposal={onPromoteToProposal}
            onScheduleGoogleDemo={onScheduleGoogleDemo}
            onSyncGoogleDemo={onSyncGoogleDemo}
          />
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Proposals
      ════════════════════════════════════════════ */}
      {tab === 'proposals' && (
        <div className="animate-fadeIn">
          <ProposalsView
            deals={deals}
            onDocumentSaved={onDocumentSaved}
            onDeleteDeal={onDeleteDeal}
            onUploadProposalPdf={onUploadProposalPdf}
            sidebarOpen={false}
          />
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Agreements
      ════════════════════════════════════════════ */}
      {tab === 'agreements' && (
        <div className="animate-fadeIn">
          <AgreementsView
            deals={deals}
            onDocumentSaved={onDocumentSaved}
            onDeleteDeal={onDeleteDeal}
            onUploadAgreementPdf={onUploadAgreementPdf}
            sidebarOpen={false}
          />
        </div>
      )}

      {/* ════════════════════════════════════════════
          Tab: Directory (Closed Won Customers)
      ════════════════════════════════════════════ */}
      {tab === 'directory' && (
        <div className="animate-fadeIn space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-800">Customer Directory</h3>
              <p className="text-sm text-slate-400">All Closed Won clients with complete data visibility</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
                ✓ {directoryContacts.length} Clients Won
              </span>
              <button
                onClick={() => exportContactsCsv(directoryContacts)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
              >
                <Download size={16} /> Export CSV
              </button>
            </div>
          </div>

          {directoryContacts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center">
              <div className="text-5xl mb-4">🏆</div>
              <div className="text-sm font-black text-slate-300 uppercase tracking-widest">No Closed Won customers yet</div>
              <p className="text-xs text-slate-400 mt-2">Customers from Closed Won deals will appear here automatically</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {directoryContacts.map((contact) => {
                const wonDeals = deals.filter(
                  (d) => d.company === contact.company && d.contactName === contact.name && d.stage === 'Closed Won',
                );
                const totalValue = wonDeals.reduce((acc, d) => acc + (d.value || 0), 0);
                return (
                  <div key={contact.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all hover:border-emerald-200">
                    <div className="flex items-start gap-4 mb-4">
                      <img
                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(contact.name)}&background=005F6B&color=ffffff&size=48`}
                        alt={contact.name}
                        className="w-12 h-12 rounded-2xl shadow-sm shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-black text-slate-800 truncate">{contact.name}</h4>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest truncate">{contact.company}</p>
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-600 border border-emerald-100">
                          <CheckCircle2 size={10} /> Closed Won
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <div className="bg-emerald-50 rounded-xl p-2.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Value</p>
                        <p className="text-sm font-black text-[#005F6B] mt-0.5">{fmt(totalValue)}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-2.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Projects</p>
                        <p className="text-sm font-black text-slate-700 mt-0.5">{wonDeals.length}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">{contact.email || 'No email'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">{contact.phone || 'No phone'}</span>
                      </div>
                      {contact.address && (
                        <div className="flex items-center gap-2 text-slate-600">
                          <MapPin size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate">{contact.address}</span>
                        </div>
                      )}
                      {contact.gstNumber && (
                        <div className="flex items-center gap-2 text-slate-600">
                          <Hash size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate">GST: {contact.gstNumber}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-slate-600">
                        <Star size={12} className="text-slate-400 shrink-0" />
                        <span>Source: {contact.leadSource}</span>
                      </div>
                    </div>

                    {wonDeals.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Won Projects</p>
                        <div className="space-y-1.5">
                          {wonDeals.map((d) => (
                            <div key={d.id} className="flex items-center justify-between text-xs">
                              <span className="text-slate-700 font-medium truncate max-w-[60%]">{d.title}</span>
                              <span className="text-[#005F6B] font-black shrink-0">{fmt(d.value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════
          AI Hub — AI Chat Bot
      ════════════════════════════════════════════ */}
      {tab === 'chatbot' && (
        <div className="grid grid-cols-12 gap-6 animate-fadeIn" style={{ height: 'calc(100vh - 280px)' }}>
          <div className="col-span-3 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px]">Active Bots</h3>
                <button className="w-6 h-6 rounded-lg bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600"><Plus size={14} /></button>
              </div>
              <div className="p-4 rounded-xl bg-[#005F6B]/5 border border-[#005F6B]/20 flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#005F6B] text-white rounded-lg flex items-center justify-center shadow-lg"><Bot size={18} /></div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">LeadGen Pro</div>
                    <div className="text-[9px] font-black text-emerald-600 uppercase flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Online · 24 Chats</div>
                  </div>
                </div>
                <Settings size={14} className="text-slate-300" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
              <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-4">Knowledge Base</h3>
              <div className="space-y-2">
                {[{ name: 'Product_Catalog.pdf', type: 'PDF', status: 'Synced' }, { name: 'Website_FAQ', type: 'URL', status: 'Synced' }, { name: 'Pricing_Sheet.xlsx', type: 'XLSX', status: 'Pending' }].map((doc) => (
                  <div key={doc.name} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400"><FileText size={13} /></div>
                      <div>
                        <div className="text-xs font-bold text-slate-700">{doc.name}</div>
                        <div className="text-[9px] font-black text-slate-400 uppercase">{doc.type}</div>
                      </div>
                    </div>
                    <span className={`text-[9px] font-black uppercase ${doc.status === 'Synced' ? 'text-emerald-500' : 'text-amber-500'}`}>{doc.status}</span>
                  </div>
                ))}
              </div>
              <button className="w-full mt-3 py-2 rounded-xl border border-dashed border-slate-200 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:border-[#005F6B] hover:text-[#005F6B] transition-all">Add Source</button>
            </div>
          </div>

          <div className="col-span-6 flex flex-col bg-[#151619] rounded-3xl shadow-2xl overflow-hidden border border-white/5">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#005F6B] text-white rounded-xl flex items-center justify-center"><Bot size={20} /></div>
                <div>
                  <h3 className="text-base font-black text-white">LeadGen Pro</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-black text-white/40 uppercase tracking-[0.2em]">Model: Gemini Flash</span>
                    <span className="w-1 h-1 rounded-full bg-white/20" />
                    <span className="text-[9px] font-black text-emerald-500 uppercase">Active</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 rounded-xl text-[10px] font-black text-white/60 uppercase tracking-widest hover:bg-white/5">Reset</button>
                <button className="px-5 py-1.5 rounded-xl text-[10px] font-black text-white bg-[#005F6B] uppercase tracking-widest shadow-lg hover:bg-[#004d57]">Save Config</button>
              </div>
            </div>
            <div className="flex-1 p-6 space-y-8 overflow-y-auto custom-scrollbar-dark">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">System Instruction</label>
                  <span className="text-[9px] font-mono text-white/20">TOKEN_COUNT: 142</span>
                </div>
                <textarea className="w-full bg-[#1c1d21] border border-white/10 rounded-2xl p-4 text-sm font-medium text-white/80 min-h-[140px] focus:outline-none focus:border-[#005F6B]/50 leading-relaxed resize-none" defaultValue="You are a helpful sales assistant for DPVision Analytics. Your goal is to qualify leads by asking about their current data infrastructure and budget. Be professional and concise." />
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-5">
                  <div>
                    <div className="flex justify-between mb-3"><label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Creativity</label><span className="text-[10px] font-mono text-[#005F6B]">0.7</span></div>
                    <input type="range" className="w-full accent-[#005F6B] h-1 rounded-full appearance-none cursor-pointer" />
                    <div className="flex justify-between text-[9px] font-black text-white/20 mt-2 uppercase tracking-widest"><span>Precise</span><span>Balanced</span><span>Creative</span></div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block mb-3">Response Length</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Short', 'Medium', 'Long'].map((len) => (
                        <button key={len} className={`py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${len === 'Medium' ? 'bg-[#005F6B] border-[#005F6B] text-white' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}>{len}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block mb-4">Advanced Settings</label>
                  <div className="space-y-3">
                    {[{ label: 'Search Grounding', on: true }, { label: 'Auto-Handoff', on: false }].map((s) => (
                      <div key={s.label} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                        <span className="text-[10px] font-bold text-white/60">{s.label}</span>
                        <div className={`w-8 h-4 ${s.on ? 'bg-[#005F6B]' : 'bg-white/10'} rounded-full relative`}>
                          <div className={`absolute top-1 w-2 h-2 bg-white rounded-full ${s.on ? 'right-1' : 'left-1'}`} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-3 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500" /><h3 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Live Preview</h3></div>
              <button className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600">Clear</button>
            </div>
            <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar bg-slate-50/30">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#005F6B] text-white flex items-center justify-center shrink-0"><Bot size={14} /></div>
                <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm text-xs font-medium text-slate-700 leading-relaxed">Hello! I'm LeadGen Pro. How can I help with your analytics needs?</div>
              </div>
              <div className="flex gap-3 justify-end">
                <div className="bg-[#005F6B] p-3 rounded-2xl rounded-tr-none text-white text-xs font-medium leading-relaxed shadow-lg">I'm looking for enterprise pricing.</div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#005F6B] text-white flex items-center justify-center shrink-0"><Bot size={14} /></div>
                <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm text-xs font-medium text-slate-700 leading-relaxed">Our enterprise plans are tailored to your data volume. How many data sources will you connect?</div>
              </div>
            </div>
            <div className="p-3 border-t border-slate-50">
              <div className="relative">
                <input type="text" placeholder="Type a message..." className="w-full bg-slate-100 border-none rounded-xl px-4 py-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20" />
                <button className="absolute right-2 top-2 w-8 h-8 bg-[#005F6B] text-white rounded-lg flex items-center justify-center shadow-lg"><MessageSquare size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          AI Hub — AI Calling Agent
      ════════════════════════════════════════════ */}
      {tab === 'calling' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Calls Today',   value: '142',   icon: PhoneCall,   color: 'emerald' },
              { label: 'Avg. Duration', value: '2:14m', icon: Clock,       color: 'blue'    },
              { label: 'Success Rate',  value: '18.4%', icon: Target,      color: 'amber'   },
              { label: 'Total Leads',   value: '1,284', icon: UserCircle2, color: 'rose'    },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm flex items-center gap-4">
                <div className={`w-10 h-10 bg-${s.color}-50 rounded-xl flex items-center justify-center`}>
                  <s.icon size={18} className={`text-${s.color}-600`} />
                </div>
                <div>
                  <div className="text-2xl font-black text-slate-800">{s.value}</div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-8 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-50 bg-slate-50/30">
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px]">Recent Call Sessions</h3>
              </div>
              <table className="w-full text-left">
                <thead><tr className="border-b border-slate-50">
                  {['Lead Identity', 'Duration', 'Outcome', 'Sentiment'].map((h) => (
                    <th key={h} className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {[
                    { name: 'Rajesh Khanna',  phone: '+91 98234 56789', duration: '3:42', outcome: 'Interested',     sentiment: 'Positive'      },
                    { name: 'Anita Desai',    phone: '+91 91234 56780', duration: '1:15', outcome: 'Follow-up',      sentiment: 'Neutral'       },
                    { name: 'Vikram Seth',    phone: '+91 99234 56781', duration: '0:45', outcome: 'Not Interested', sentiment: 'Negative'      },
                    { name: 'Priya Rai',      phone: '+91 97234 56782', duration: '5:20', outcome: 'Meeting Set',    sentiment: 'Very Positive' },
                  ].map((c, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4"><div className="text-sm font-bold text-slate-800">{c.name}</div><div className="text-[10px] font-mono text-slate-400">{c.phone}</div></td>
                      <td className="p-4 text-sm font-mono text-slate-600">{c.duration}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          c.outcome === 'Meeting Set' ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                          : c.outcome === 'Interested' ? 'bg-blue-50 text-blue-600 border-blue-100'
                          : 'bg-slate-50 text-slate-400 border-slate-100'
                        }`}>{c.outcome}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${c.sentiment.includes('Positive') ? 'bg-emerald-500' : c.sentiment === 'Neutral' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                          <span className="text-xs font-medium text-slate-600 italic">{c.sentiment}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="col-span-4">
              <div className="bg-[#151619] rounded-3xl p-6 shadow-2xl border border-white/5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Voice Identity</h3>
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F4911F] text-white flex items-center justify-center"><UserCircle2 size={18} /></div>
                    <div><div className="text-sm font-bold text-white">Professional Male</div><div className="text-[9px] font-black text-white/40 uppercase tracking-widest">Aria · Deep &amp; Calm</div></div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block mb-2">Language &amp; Accent</label>
                    <div className="flex flex-wrap gap-2">
                      {['English (US)', 'English (UK)', 'Hindi', 'Spanish'].map((lang) => (
                        <button key={lang} className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${lang === 'English (US)' ? 'bg-[#F4911F] border-[#F4911F] text-white' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}>{lang}</button>
                      ))}
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/5">
                    <div className="flex justify-between mb-2"><label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Speech Rate</label><span className="text-[10px] font-mono text-[#F4911F]">1.05x</span></div>
                    <input type="range" className="w-full accent-[#F4911F] h-1 rounded-full appearance-none cursor-pointer" />
                  </div>
                  <button className="w-full py-3 rounded-2xl bg-[#F4911F] text-white font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-[#d67a15] transition-all active:scale-[0.98]">Start Outreach Session</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          AI Hub — Quotations
      ════════════════════════════════════════════ */}
      {tab === 'quotations' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Quotes Sent',       value: deals.filter((d) => d.stage === 'Proposal').length.toString(),    icon: FileText,    trend: '+12%' },
              { label: 'Agreements Active', value: deals.filter((d) => d.stage === 'Negotiation').length.toString(), icon: ShieldCheck, trend: '+5%'  },
              { label: 'Pending Approval',  value: deals.filter((d) => d.stage === 'Lead').length.toString(),         icon: Clock,       trend: '-2'   },
              { label: 'Pipeline Value',    value: fmt(pipelineValue),                                                icon: DollarSign,  trend: '+18%' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm group hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"><s.icon size={20} /></div>
                  <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${s.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{s.trend}</span>
                </div>
                <div className="text-2xl font-black text-slate-800 tracking-tight">{s.value}</div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-4 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px]">Templates</h3>
                <button className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600"><Plus size={14} /></button>
              </div>
              <div className="divide-y divide-slate-50">
                {[
                  { name: 'Standard Service Agreement', type: 'Contract',  lastUsed: '1h ago',  active: true  },
                  { name: 'Enterprise Analytics Quote', type: 'Quotation', lastUsed: '4h ago',  active: false },
                  { name: 'Consultancy Retainer',       type: 'Contract',  lastUsed: '2d ago',  active: false },
                  { name: 'NDA - Standard',             type: 'Legal',     lastUsed: '5d ago',  active: false },
                ].map((tmpl, i) => (
                  <div key={i} className={`p-5 cursor-pointer transition-all ${tmpl.active ? 'bg-emerald-50/50 border-r-4 border-emerald-500' : 'hover:bg-slate-50'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tmpl.active ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}><FileText size={16} /></div>
                      <div>
                        <div className="text-sm font-bold text-slate-800">{tmpl.name}</div>
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{tmpl.type} · {tmpl.lastUsed}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-span-8 bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-black text-slate-800">Standard Service Agreement</h3>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Template Configuration</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTab('proposals')}
                    className="px-4 py-2 rounded-xl text-[10px] font-black text-[#005F6B] border border-[#005F6B]/20 uppercase tracking-widest hover:bg-[#005F6B]/5"
                  >
                    Open Proposals
                  </button>
                  <button className="px-5 py-2 rounded-xl text-[10px] font-black text-white bg-emerald-600 uppercase tracking-widest shadow-lg hover:bg-emerald-700">Publish</button>
                </div>
              </div>
              <div className="bg-slate-50/50 rounded-2xl p-8 min-h-[260px] border border-slate-100">
                <div className="space-y-4">
                  <div className="w-1/2 h-5 bg-slate-200 rounded" />
                  {[1, 2, 3].map((i) => <div key={i} className={`h-3 bg-slate-100 rounded ${i === 3 ? 'w-3/4' : 'w-full'}`} />)}
                  <div className="pt-6 grid grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-white rounded-xl border border-dashed border-slate-200" />)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          Schedule Demo Modal (from Pipeline)
      ════════════════════════════════════════════ */}
      <ScheduleDemoModal
        open={showDemoModal}
        initialValue={demoSeed}
        onClose={() => setShowDemoModal(false)}
        onSubmit={onCreateDemo}
        onScheduleWithGoogle={onScheduleGoogleDemo}
      />

      {/* ════════════════════════════════════════════
          Add Deal Modal
      ════════════════════════════════════════════ */}
      {addingDeal && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-slate-100 animate-fadeIn">
            <h3 className="text-xl font-black text-slate-800 mb-6">Create New Deal</h3>
            <div className="space-y-4">
              {[
                { label: 'Deal Title',   key: 'title',       placeholder: 'e.g. Q3 Enterprise License' },
                { label: 'Company',      key: 'company',     placeholder: 'e.g. Acme Corp'             },
                { label: 'Contact Name', key: 'contactName', placeholder: 'e.g. John Smith'            },
                { label: 'Phone',        key: 'phone',       placeholder: '+91 98765 00000'            },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{f.label}</label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    placeholder={f.placeholder}
                    value={(newDeal as Record<string, unknown>)[f.key] as string}
                    onChange={(e) => setNewDeal({ ...newDeal, [f.key]: e.target.value })}
                  />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deal Value (₹)</label>
                  <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={newDeal.value || ''} onChange={(e) => setNewDeal({ ...newDeal, value: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Lead Score (0–100)</label>
                  <input type="number" min={0} max={100} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={newDeal.score ?? 50} onChange={(e) => setNewDeal({ ...newDeal, score: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Stage</label>
                  <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={newDeal.stage} onChange={(e) => setNewDeal({ ...newDeal, stage: e.target.value as DealStage })}>
                    {ALL_STAGES.map((s) => <option key={s} value={s}>{getStageDisplayName(s)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Expected Close</label>
                  <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={newDeal.expectedClose || ''} onChange={(e) => setNewDeal({ ...newDeal, expectedClose: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setAddingDeal(false)} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200">Cancel</button>
              <button
                onClick={() => void handleAddDeal()}
                disabled={!newDeal.title || !newDeal.company || saving}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-[#005F6B] hover:bg-[#004a54] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                {saving ? 'Creating…' : 'Create Deal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          Lead Profile Edit Modal
      ════════════════════════════════════════════ */}
      {editingDeal && (
        <LeadProfileModal
          deal={editingDeal}
          onClose={() => setEditingDeal(null)}
          onSave={(updated) => void handleModalSave(updated)}
        />
      )}
    </div>
  );
};

export default CRMHub;
