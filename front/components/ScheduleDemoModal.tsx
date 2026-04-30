import React, { useEffect, useState } from 'react';
import { Demo } from '../types';

interface ScheduleDemoModalProps {
  open: boolean;
  initialValue?: Partial<Omit<Demo, 'id'>>;
  onClose: () => void;
  onSubmit: (payload: Omit<Demo, 'id'>) => Promise<void>;
  onScheduleWithGoogle?: (payload: Omit<Demo, 'id'>) => Promise<{ demo?: Demo; meetLink?: string; calendarHtmlLink?: string; authUrl?: string }>;
}

const defaultDemo = (): Omit<Demo, 'id'> => ({
  clientName: '',
  companyName: '',
  phone: '',
  email: '',
  industry: '',
  location: '',
  productDemoed: '',
  demoDate: new Date().toISOString().split('T')[0],
  demoTime: '',
  demoMode: 'Online',
  demoDuration: '45 mins',
  salesPerson: '',
  requirementNotes: '',
  modulesNeeded: '',
  customizationRequired: '',
  expectedBudget: '',
  timeline: '',
  specialFeatures: '',
  feedback: '',
  interestLevel: '',
  status: 'Scheduled',
  nextFollowUpDate: '',
  nextFollowUpTime: '',
  nextFollowUpType: '',
  nextFollowUpNotes: '',
  reminderChannels: { email: true, whatsapp: false, sms: false },
  reminderOffsets: {
    dayBefore: false,
    hourBefore: true,
    demoTenMinutesBefore: true,
    followUpThirtyMinutesBefore: true,
    followUpFiveMinutesBefore: true,
  },
  followUps: [],
  recordings: [],
});

export const ScheduleDemoModal: React.FC<ScheduleDemoModalProps> = ({
  open,
  initialValue,
  onClose,
  onSubmit,
  onScheduleWithGoogle,
}) => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Omit<Demo, 'id'>>(defaultDemo());

  useEffect(() => {
    if (!open) return;
    setForm({ ...defaultDemo(), ...(initialValue || {}) });
  }, [open, initialValue]);

  if (!open) return null;

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleSchedule = async () => {
    if (!onScheduleWithGoogle) return;
    setSaving(true);
    try {
      const result = await onScheduleWithGoogle(form);
      if (result?.authUrl) {
        window.location.href = result.authUrl;
        return;
      }
      if (result?.meetLink) {
        window.open(result.meetLink, '_blank', 'noopener,noreferrer');
      } else if (result?.calendarHtmlLink) {
        window.open(result.calendarHtmlLink, '_blank', 'noopener,noreferrer');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden border border-slate-100">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-600 text-white">
          <div>
            <h3 className="text-xl font-black tracking-tight uppercase">Schedule New Demo</h3>
            <p className="text-indigo-100 text-xs font-medium uppercase tracking-widest">Demo Management</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 grid md:grid-cols-2 gap-4">
          <input
            value={form.clientName}
            onChange={(event) => setForm({ ...form, clientName: event.target.value })}
            placeholder="Client Name"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.companyName}
            onChange={(event) => setForm({ ...form, companyName: event.target.value })}
            placeholder="Company Name"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.phone || ''}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            placeholder="Phone"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.email || ''}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder="Email"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.productDemoed || ''}
            onChange={(event) => setForm({ ...form, productDemoed: event.target.value })}
            placeholder="Product Demoed"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.salesPerson || ''}
            onChange={(event) => setForm({ ...form, salesPerson: event.target.value })}
            placeholder="Sales Person"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            type="date"
            value={form.demoDate}
            onChange={(event) => setForm({ ...form, demoDate: event.target.value })}
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            type="time"
            value={form.demoTime || ''}
            onChange={(event) => setForm({ ...form, demoTime: event.target.value })}
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <input
            value={form.demoDuration || ''}
            onChange={(event) => setForm({ ...form, demoDuration: event.target.value })}
            placeholder="Demo Duration"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          />
          <select
            value={form.demoMode}
            onChange={(event) => setForm({ ...form, demoMode: event.target.value as Demo['demoMode'] })}
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold"
          >
            {['Online', 'Onsite', 'Phone', 'Hybrid'].map((mode) => (
              <option key={mode} value={mode}>{mode}</option>
            ))}
          </select>
          <textarea
            value={form.requirementNotes || ''}
            onChange={(event) => setForm({ ...form, requirementNotes: event.target.value })}
            placeholder="Requirement Notes"
            className="rounded-xl border border-slate-200 p-3 text-sm font-semibold md:col-span-2"
            rows={3}
          />
        </div>
        <div className="p-6 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-6 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500"
          >
            Cancel
          </button>
          {onScheduleWithGoogle && (
            <button
              type="button"
              onClick={handleGoogleSchedule}
              disabled={saving}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-indigo-700 shadow-sm disabled:opacity-60"
            >
              {saving ? 'Connecting...' : 'Schedule in Google'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-indigo-100 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Create Demo'}
          </button>
        </div>
      </div>
    </div>
  );
};
