
import React, { useEffect, useMemo, useState } from 'react';
import { Demo, DemoFollowUp, DemoRecording, DemoStatus, FollowUpType, RecordingType } from '../types';
import { ScheduleDemoModal } from './ScheduleDemoModal';
import { getTodayDemoCount, getTodayFollowUpCount, toLocalIsoDate } from '../utils/demoReminders';

interface DemoDashboardProps {
  demos: Demo[];
  onCreateDemo: (payload: Omit<Demo, 'id'>) => Promise<void>;
  onUpdateDemo: (demoId: string, updates: Partial<Omit<Demo, 'id'>>) => Promise<void>;
  onAddFollowUp: (demoId: string, payload: DemoFollowUp) => Promise<void>;
  onAddRecording: (demoId: string, payload: DemoRecording) => Promise<void>;
  onPromoteToProposal: (demo: Demo) => Promise<void>;
  onScheduleGoogleDemo?: (payload: Omit<Demo, 'id'>) => Promise<{ demo?: Demo; meetLink?: string; calendarHtmlLink?: string; authUrl?: string }>;
  onSyncGoogleDemo?: (demoId: string) => Promise<{ demo?: Demo; calendarHtmlLink?: string; meetLink?: string; authUrl?: string }>;
}

const statusPalette: Record<DemoStatus, string> = {
  Scheduled: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  'Demo Completed': 'bg-emerald-50 text-emerald-600 border-emerald-100',
  'Client Interested': 'bg-amber-50 text-amber-600 border-amber-100',
  'Follow-up Required': 'bg-rose-50 text-rose-600 border-rose-100',
  Negotiation: 'bg-sky-50 text-sky-600 border-sky-100',
  'Converted to Client': 'bg-violet-50 text-violet-600 border-violet-100',
  'Not Interested': 'bg-slate-100 text-slate-500 border-slate-200',
};

const followUpTypes: FollowUpType[] = ['Call', 'Meeting', 'Proposal', 'Email', 'WhatsApp', 'SMS', 'Other'];
const recordingTypes: RecordingType[] = ['Zoom', 'Google Meet', 'Screen Recording', 'Other'];
const DEMO_DASHBOARD_STATE_KEY = 'dpvision_demo_dashboard_state';

const toISODate = (value: Date) => toLocalIsoDate(value);

const getWeekDays = (date: Date) => {
  const start = new Date(date);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, idx) => {
    const current = new Date(start);
    current.setDate(start.getDate() + idx);
    return current;
  });
};

const getMonthDays = (date: Date) => {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const days: Date[] = [];
  for (let i = 0; i < first.getDay(); i += 1) {
    const filler = new Date(first);
    filler.setDate(first.getDate() - (first.getDay() - i));
    days.push(filler);
  }
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  for (let day = 1; day <= last.getDate(); day += 1) {
    days.push(new Date(date.getFullYear(), date.getMonth(), day));
  }
  while (days.length % 7 !== 0) {
    const lastDay = days[days.length - 1];
    const nextDay = new Date(lastDay);
    nextDay.setDate(lastDay.getDate() + 1);
    days.push(nextDay);
  }
  return days;
};

export const DemoDashboard: React.FC<DemoDashboardProps> = ({
  demos,
  onCreateDemo,
  onUpdateDemo,
  onAddFollowUp,
  onAddRecording,
  onPromoteToProposal,
  onScheduleGoogleDemo,
  onSyncGoogleDemo,
}) => {
  const [activePanel, setActivePanel] = useState<'list' | 'calendar' | 'status'>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return 'list';
    try {
      const parsed = JSON.parse(savedState) as { activePanel?: 'list' | 'calendar' | 'status' };
      return parsed.activePanel || 'list';
    } catch {
      return 'list';
    }
  });
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return 'week';
    try {
      const parsed = JSON.parse(savedState) as { calendarView?: 'day' | 'week' | 'month' };
      return parsed.calendarView || 'week';
    } catch {
      return 'week';
    }
  });
  const [focusDate, setFocusDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return toISODate(new Date());
    try {
      const parsed = JSON.parse(savedState) as { selectedDate?: string };
      return parsed.selectedDate || toISODate(new Date());
    } catch {
      return toISODate(new Date());
    }
  });
  const [selectedDemo, setSelectedDemo] = useState<Demo | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [saving, setSaving] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DemoStatus | 'All'>('All');
  const [followUpPanel, setFollowUpPanel] = useState<'list' | 'calendar'>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return 'list';
    try {
      const parsed = JSON.parse(savedState) as { followUpPanel?: 'list' | 'calendar' };
      return parsed.followUpPanel || 'list';
    } catch {
      return 'list';
    }
  });
  const [followUpNoteDrafts, setFollowUpNoteDrafts] = useState<Record<string, string>>({});
  const [followUpRescheduleId, setFollowUpRescheduleId] = useState<string | null>(null);
  const [followUpRescheduleDate, setFollowUpRescheduleDate] = useState('');
  const [followUpRescheduleTime, setFollowUpRescheduleTime] = useState('');
  const [promotingDemoId, setPromotingDemoId] = useState('');

  const kpis = useMemo(() => {
    const total = demos.length;
    const todays = getTodayDemoCount(demos);
    const todaysFollowUps = getTodayFollowUpCount(demos);
    const completed = demos.filter((demo) => demo.status === 'Demo Completed').length;
    const pending = demos.filter((demo) => demo.status === 'Scheduled' || demo.status === 'Follow-up Required').length;
    const converted = demos.filter((demo) => demo.status === 'Converted to Client').length;
    const successRate = total === 0 ? 0 : Math.round((converted / total) * 100);
    return { total, todays, todaysFollowUps, completed, pending, converted, successRate };
  }, [demos]);

  const demosByDate = useMemo(() => {
    const map = new Map<string, Demo[]>();
    demos.forEach((demo) => {
      const list = map.get(demo.demoDate) || [];
      list.push(demo);
      map.set(demo.demoDate, list);
    });
    return map;
  }, [demos]);

  const selectedDateDemos = demosByDate.get(selectedDate) || [];
  const followUps = useMemo(
    () =>
      demos.filter(
        (demo) =>
          demo.status === 'Demo Completed' &&
          Boolean(demo.nextFollowUpDate),
      ),
    [demos],
  );
  const followUpsByDate = useMemo(() => {
    const map = new Map<string, Demo[]>();
    followUps.forEach((demo) => {
      const key = demo.nextFollowUpDate || '';
      if (!key) return;
      const list = map.get(key) || [];
      list.push(demo);
      map.set(key, list);
    });
    return map;
  }, [followUps]);
  const [followUpCalendarView, setFollowUpCalendarView] = useState<'day' | 'week' | 'month'>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return 'month';
    try {
      const parsed = JSON.parse(savedState) as { followUpCalendarView?: 'day' | 'week' | 'month' };
      return parsed.followUpCalendarView || 'month';
    } catch {
      return 'month';
    }
  });
  const [followUpFocusDate, setFollowUpFocusDate] = useState<Date>(new Date());
  const [selectedFollowUpDate, setSelectedFollowUpDate] = useState<string>(() => {
    const savedState = localStorage.getItem(DEMO_DASHBOARD_STATE_KEY);
    if (!savedState) return toISODate(new Date());
    try {
      const parsed = JSON.parse(savedState) as { selectedFollowUpDate?: string };
      return parsed.selectedFollowUpDate || toISODate(new Date());
    } catch {
      return toISODate(new Date());
    }
  });
  const selectedFollowUps = followUpsByDate.get(selectedFollowUpDate) || [];

  useEffect(() => {
    localStorage.setItem(
      DEMO_DASHBOARD_STATE_KEY,
      JSON.stringify({
        activePanel,
        calendarView,
        selectedDate,
        followUpPanel,
        followUpCalendarView,
        selectedFollowUpDate,
      }),
    );
  }, [activePanel, calendarView, selectedDate, followUpPanel, followUpCalendarView, selectedFollowUpDate]);
  const filteredDemos = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return demos.filter((demo) => {
      if (statusFilter !== 'All' && demo.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        demo.id,
        demo.clientName,
        demo.companyName,
        demo.phone,
        demo.productDemoed,
        demo.demoDate,
        demo.demoTime,
        demo.demoMode,
        demo.salesPerson,
        demo.status,
        demo.nextFollowUpDate,
        demo.nextFollowUpType,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [demos, searchTerm, statusFilter]);

  const handleReschedule = async (demoId: string) => {
    if (!rescheduleDate) return;
    setSaving(demoId);
    try {
      await onUpdateDemo(demoId, { demoDate: rescheduleDate, demoTime: rescheduleTime });
      setRescheduleId(null);
      setRescheduleDate('');
      setRescheduleTime('');
    } finally {
      setSaving('');
    }
  };

  const handlePromoteToProposal = async (demo: Demo) => {
    setPromotingDemoId(demo.id);
    try {
      await onPromoteToProposal(demo);
    } finally {
      setPromotingDemoId('');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400">Demo Management Dashboard</h3>
          <p className="text-sm text-slate-500 mt-2">Track demos, follow-ups, recordings, and conversion outcomes.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="rounded-2xl bg-indigo-600 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
        >
          Schedule Demo
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Demos Scheduled', value: kpis.total },
          { label: "Today's Demos", value: kpis.todays },
          { label: "Today's Follow-ups", value: kpis.todaysFollowUps },
          { label: 'Completed Demos', value: kpis.completed },
          { label: 'Pending Demos', value: kpis.pending },
          { label: 'Converted to Client', value: kpis.converted },
          { label: 'Demo Success Rate', value: `${kpis.successRate}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400">{kpi.label}</p>
            <h3 className="mt-4 text-2xl font-black tracking-tight text-slate-900">{kpi.value}</h3>
          </div>
        ))}
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setActivePanel('list')}
            className={`rounded-2xl px-5 py-3 text-xs font-black uppercase tracking-[0.2em] transition-all ${
              activePanel === 'list'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            Demo List
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('calendar')}
            className={`rounded-2xl px-5 py-3 text-xs font-black uppercase tracking-[0.2em] transition-all ${
              activePanel === 'calendar'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            Demo Calendar
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('status')}
            className={`rounded-2xl px-5 py-3 text-xs font-black uppercase tracking-[0.2em] transition-all ${
              activePanel === 'status'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            Status & Follow-ups
          </button>
        </div>
      </div>

      {activePanel === 'calendar' && (
      <div className="grid gap-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Demo Calendar View</p>
              <p className="text-sm text-slate-500 mt-1">Daily schedule, weekly flow, monthly overview.</p>
            </div>
            <div className="flex gap-2">
              {(['day', 'week', 'month'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setCalendarView(view)}
                  className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                    calendarView === view
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                const next = new Date(focusDate);
                next.setDate(next.getDate() - (calendarView === 'month' ? 30 : calendarView === 'week' ? 7 : 1));
                setFocusDate(next);
              }}
              className="text-xs font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
            >
              Prev
            </button>
            <p className="text-sm font-black text-slate-800">
              {focusDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </p>
            <button
              type="button"
              onClick={() => {
                const next = new Date(focusDate);
                next.setDate(next.getDate() + (calendarView === 'month' ? 30 : calendarView === 'week' ? 7 : 1));
                setFocusDate(next);
              }}
              className="text-xs font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
            >
              Next
            </button>
          </div>
          {calendarView === 'day' && (
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-slate-500">{toISODate(focusDate)}</p>
              <div className="mt-3 space-y-3">
                {(demosByDate.get(toISODate(focusDate)) || []).map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => setSelectedDemo(demo)}
                    className="w-full text-left rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition-all"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-xs font-black text-slate-800">{demo.clientName}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{demo.companyName}</p>
                      </div>
                      <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest border ${statusPalette[demo.status]}`}>
                        {demo.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2">Time: {demo.demoTime || 'TBD'} - Mode: {demo.demoMode}</p>
                  </button>
                ))}
                {(demosByDate.get(toISODate(focusDate)) || []).length === 0 && (
                  <p className="text-xs text-slate-400">No demos scheduled for this day.</p>
                )}
              </div>
            </div>
          )}

          {calendarView === 'week' && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
              {getWeekDays(focusDate).map((day) => {
                const iso = toISODate(day);
                const dayDemos = demosByDate.get(iso) || [];
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`rounded-2xl border p-3 text-left transition-all ${
                      selectedDate === iso ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      {day.toLocaleString('en-US', { weekday: 'short' })}
                    </p>
                    <p className="text-sm font-black text-slate-800 mt-2">{day.getDate()}</p>
                    <p className="text-[10px] text-slate-400 mt-2">{dayDemos.length} demos</p>
                  </button>
                );
              })}
            </div>
          )}

          {calendarView === 'month' && (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                <p key={label} className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">{label}</p>
              ))}
              {getMonthDays(focusDate).map((day) => {
                const iso = toISODate(day);
                const dayDemos = demosByDate.get(iso) || [];
                const isCurrentMonth = day.getMonth() === focusDate.getMonth();
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`rounded-2xl border p-2 text-left transition-all ${
                      selectedDate === iso ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white'
                    } ${isCurrentMonth ? '' : 'opacity-50'}`}
                  >
                    <p className="text-xs font-black text-slate-800">{day.getDate()}</p>
                    <p className="text-[10px] text-slate-400">{dayDemos.length} demos</p>
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase tracking-widest text-slate-500">Demos on {selectedDate}</p>
              <p className="text-[10px] text-slate-400">{selectedDateDemos.length} entries</p>
            </div>
            <div className="mt-4 overflow-x-auto">
              {selectedDateDemos.length === 0 ? (
                <p className="text-xs text-slate-400">No demos on this date.</p>
              ) : (
                <table className="w-full text-left border-separate border-spacing-y-3">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      <th className="px-4">Demo ID</th>
                      <th className="px-4">Client Name</th>
                      <th className="px-4">Company Name</th>
                      <th className="px-4">Phone</th>
                      <th className="px-4">Product Demo</th>
                      <th className="px-4">Demo Date</th>
                      <th className="px-4">Demo Time</th>
                      <th className="px-4">Demo Mode</th>
                      <th className="px-4">Assigned Sales Person</th>
                      <th className="px-4">Demo Status</th>
                      <th className="px-4">Next Follow-up</th>
                      <th className="px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDateDemos.map((demo) => (
                      <tr key={demo.id} className="bg-white border border-slate-200 rounded-2xl">
                        <td className="px-4 py-4 text-xs font-bold text-slate-700">{demo.id}</td>
                        <td className="px-4 py-4 text-xs font-bold text-slate-700">{demo.clientName}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.companyName}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.phone || '-'}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.productDemoed || '-'}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.demoDate}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.demoTime || 'TBD'}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.demoMode}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.salesPerson || '-'}</td>
                        <td className="px-4 py-4">
                          <select
                            value={demo.status}
                            onChange={(event) => onUpdateDemo(demo.id, { status: event.target.value as DemoStatus })}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-600"
                          >
                            {Object.keys(statusPalette).map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600">
                          <div className="flex flex-col gap-2">
                            <input
                              type="date"
                              value={demo.nextFollowUpDate || ''}
                              onChange={(event) => onUpdateDemo(demo.id, { nextFollowUpDate: event.target.value })}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                            />
                            <select
                              value={demo.nextFollowUpType || ''}
                              onChange={(event) => onUpdateDemo(demo.id, { nextFollowUpType: event.target.value as FollowUpType })}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600"
                            >
                              <option value="">Follow-up type</option>
                              {followUpTypes.map((type) => (
                                <option key={type} value={type}>{type}</option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedDemo(demo)}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-white hover:bg-indigo-700 transition-colors"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {activePanel === 'list' && (
      <div className="rounded-[2.5rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Demo List / Table</p>
            <p className="text-sm text-slate-500 mt-2">All demos with quick actions, status, and follow-up details.</p>
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{filteredDemos.length} demos</p>
        </div>
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex-1 max-w-md">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search demos by client, company, phone, status, product..."
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="min-w-[220px]">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as DemoStatus | 'All')}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
            >
              <option value="All">All Statuses</option>
              {Object.keys(statusPalette).map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-3">
            <thead>
              <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                <th className="px-4">Demo ID</th>
                <th className="px-4">Client Name</th>
                <th className="px-4">Company Name</th>
                <th className="px-4">Phone</th>
                <th className="px-4">Product Demo</th>
                <th className="px-4">Demo Date</th>
                <th className="px-4">Demo Time</th>
                <th className="px-4">Demo Mode</th>
                <th className="px-4">Assigned Sales Person</th>
                <th className="px-4">Demo Status</th>
                <th className="px-4">Next Follow-up</th>
                <th className="px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDemos.map((demo) => (
                <tr key={demo.id} className="bg-slate-50 border border-slate-100 rounded-2xl">
                  <td className="px-4 py-4 text-xs font-bold text-slate-700">{demo.id}</td>
                  <td className="px-4 py-4 text-xs font-bold text-slate-700">{demo.clientName}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.companyName}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.phone || '-'}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.productDemoed || '-'}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.demoDate}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.demoTime || 'TBD'}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.demoMode}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{demo.salesPerson || '-'}</td>
                  <td className="px-4 py-4">
                    <select
                      value={demo.status}
                      onChange={(event) => onUpdateDemo(demo.id, { status: event.target.value as DemoStatus })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-600"
                    >
                      {Object.keys(statusPalette).map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    <div className="flex flex-col gap-2">
                      <input
                        type="date"
                        value={demo.nextFollowUpDate || ''}
                        onChange={(event) => onUpdateDemo(demo.id, { nextFollowUpDate: event.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                      />
                      <select
                        value={demo.nextFollowUpType || ''}
                        onChange={(event) => onUpdateDemo(demo.id, { nextFollowUpType: event.target.value as FollowUpType })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600"
                      >
                        <option value="">Follow-up type</option>
                        {followUpTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDemo(demo)}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-white hover:bg-indigo-700 transition-colors"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(demo.id);
                          setRescheduleDate(demo.demoDate);
                          setRescheduleTime(demo.demoTime || '');
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-indigo-600 transition-colors"
                      >
                        Reschedule
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePromoteToProposal(demo)}
                      disabled={promotingDemoId === demo.id}
                      className="mt-2 w-full rounded-lg border border-emerald-200 bg-emerald-100 px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-emerald-700 hover:bg-emerald-200 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {promotingDemoId === demo.id ? 'Moving...' : 'Proposal'}
                    </button>
                    {rescheduleId === demo.id && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="date"
                          value={rescheduleDate}
                          onChange={(event) => setRescheduleDate(event.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                        />
                        <input
                          type="time"
                          value={rescheduleTime}
                          onChange={(event) => setRescheduleTime(event.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleReschedule(demo.id)}
                          disabled={saving === demo.id}
                          className="rounded-lg bg-slate-900 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-white disabled:opacity-60"
                        >
                          {saving === demo.id ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {demos.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-sm text-slate-400">
                    No demos scheduled yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      )}

      {activePanel === 'status' && (
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Follow-up Management</p>
          <p className="text-sm text-slate-500 mt-2">
            Track follow-ups and reminders in each demo detail panel. Sales updates these after demos.
          </p>
          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFollowUpPanel('list')}
                className={`rounded-2xl px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                  followUpPanel === 'list'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                    : 'bg-white text-slate-500 hover:bg-slate-100'
                }`}
              >
                Follow-ups List
              </button>
              <button
                type="button"
                onClick={() => setFollowUpPanel('calendar')}
                className={`rounded-2xl px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                  followUpPanel === 'calendar'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                    : 'bg-white text-slate-500 hover:bg-slate-100'
                }`}
              >
                Follow-up Calendar
              </button>
            </div>

            {followUpPanel === 'list' && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left border-separate border-spacing-y-3">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      <th className="px-4">Client</th>
                      <th className="px-4">Company</th>
                      <th className="px-4">Follow-up Type</th>
                      <th className="px-4">Next Follow-up</th>
                      <th className="px-4">Demo Date</th>
                      <th className="px-4">Sales Person</th>
                      <th className="px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.map((demo) => (
                      <React.Fragment key={demo.id}>
                        <tr className="bg-white border border-slate-200 rounded-2xl">
                          <td className="px-4 py-4 text-xs font-bold text-slate-700">{demo.clientName}</td>
                          <td className="px-4 py-4 text-xs text-slate-600">{demo.companyName}</td>
                          <td className="px-4 py-4 text-xs text-slate-600">{demo.nextFollowUpType || 'Follow-up'}</td>
                          <td className="px-4 py-4 text-xs text-slate-600">
                            <div className="flex flex-col">
                              <span>{demo.nextFollowUpDate}</span>
                              <span className="text-[10px] text-slate-400">{demo.nextFollowUpTime || 'Time TBD'}</span>
                            </div>
                          </td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.demoDate}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{demo.salesPerson || '-'}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDemo(demo)}
                              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-white hover:bg-indigo-700 transition-colors"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => onPromoteToProposal(demo)}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors"
                            >
                              Proposal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFollowUpRescheduleId(demo.id);
                                setFollowUpRescheduleDate(demo.nextFollowUpDate || '');
                                setFollowUpRescheduleTime(demo.nextFollowUpTime || '');
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-indigo-600 transition-colors"
                            >
                              Reschedule
                            </button>
                          </div>
                          {followUpRescheduleId === demo.id && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="date"
                                value={followUpRescheduleDate}
                                onChange={(event) => setFollowUpRescheduleDate(event.target.value)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                              />
                              <input
                                type="time"
                                value={followUpRescheduleTime}
                                onChange={(event) => setFollowUpRescheduleTime(event.target.value)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateDemo(demo.id, {
                                    nextFollowUpDate: followUpRescheduleDate,
                                    nextFollowUpTime: followUpRescheduleTime,
                                  });
                                  setFollowUpRescheduleId(null);
                                }}
                                className="rounded-lg bg-slate-900 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-white"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </td>
                        </tr>
                        <tr className="bg-white">
                          <td colSpan={7} className="px-4 pb-2">
                            <input
                              value={followUpNoteDrafts[demo.id] ?? demo.nextFollowUpNotes ?? ''}
                              onChange={(event) =>
                                setFollowUpNoteDrafts((prev) => ({ ...prev, [demo.id]: event.target.value }))
                              }
                              onBlur={() =>
                                onUpdateDemo(demo.id, {
                                  nextFollowUpNotes: followUpNoteDrafts[demo.id] ?? demo.nextFollowUpNotes ?? '',
                                })
                              }
                              placeholder="Add follow-up notes..."
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                              type="text"
                            />
                          </td>
                        </tr>
                      </React.Fragment>
                    ))}
                    {followUps.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-6 text-center text-xs text-slate-400">
                          No follow-ups scheduled yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {followUpPanel === 'calendar' && (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Follow-up Calendar</p>
                  <div className="flex gap-2">
                    {(['day', 'week', 'month'] as const).map((view) => (
                      <button
                        key={view}
                        type="button"
                        onClick={() => setFollowUpCalendarView(view)}
                        className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                          followUpCalendarView === view
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                            : 'bg-white text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {view}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(followUpFocusDate);
                      next.setDate(next.getDate() - (followUpCalendarView === 'month' ? 30 : followUpCalendarView === 'week' ? 7 : 1));
                      setFollowUpFocusDate(next);
                    }}
                    className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    Prev
                  </button>
                  <p className="text-xs font-bold text-slate-700">
                    {followUpFocusDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(followUpFocusDate);
                      next.setDate(next.getDate() + (followUpCalendarView === 'month' ? 30 : followUpCalendarView === 'week' ? 7 : 1));
                      setFollowUpFocusDate(next);
                    }}
                    className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    Next
                  </button>
                </div>

                {followUpCalendarView === 'month' && (
                  <div className="grid grid-cols-7 gap-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                      <p key={label} className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">{label}</p>
                    ))}
                    {getMonthDays(followUpFocusDate).map((day) => {
                      const iso = toISODate(day);
                      const count = followUpsByDate.get(iso)?.length || 0;
                      const isCurrentMonth = day.getMonth() === followUpFocusDate.getMonth();
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => setSelectedFollowUpDate(iso)}
                          className={`rounded-2xl border p-2 text-left transition-all ${
                            selectedFollowUpDate === iso ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white'
                          } ${isCurrentMonth ? '' : 'opacity-50'}`}
                        >
                          <p className="text-xs font-black text-slate-800">{day.getDate()}</p>
                          <p className="text-[10px] text-slate-400">{count} follow-ups</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {followUpCalendarView === 'week' && (
                  <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
                    {getWeekDays(followUpFocusDate).map((day) => {
                      const iso = toISODate(day);
                      const count = followUpsByDate.get(iso)?.length || 0;
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => setSelectedFollowUpDate(iso)}
                          className={`rounded-2xl border p-3 text-left transition-all ${
                            selectedFollowUpDate === iso ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white'
                          }`}
                        >
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            {day.toLocaleString('en-US', { weekday: 'short' })}
                          </p>
                          <p className="text-sm font-black text-slate-800 mt-2">{day.getDate()}</p>
                          <p className="text-[10px] text-slate-400 mt-2">{count} follow-ups</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {followUpCalendarView === 'day' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">{selectedFollowUpDate}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{selectedFollowUps.length} follow-ups</p>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Follow-ups on {selectedFollowUpDate}</p>
                    <p className="text-[10px] text-slate-400">{selectedFollowUps.length} entries</p>
                  </div>
                  <div className="mt-3 space-y-2">
                    {selectedFollowUps.map((demo) => (
                      <div key={demo.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
                        <span className="font-bold text-slate-800">{demo.clientName}</span> - {demo.companyName} - {demo.nextFollowUpType || 'Follow-up'}
                      </div>
                    ))}
                    {selectedFollowUps.length === 0 && (
                      <p className="text-xs text-slate-400">No follow-ups scheduled for this date.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Automated Demo Reminder System</p>
          <p className="text-sm text-slate-500 mt-2">
            Demo alerts trigger 1 hour and 10 minutes before start. Follow-up alerts trigger 30 minutes and 5 minutes before start.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {['Email', 'WhatsApp', 'SMS'].map((channel) => (
              <span
                key={channel}
                className="text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-slate-200 text-slate-500 bg-slate-50"
              >
                {channel}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-3">
            Reminders are saved now; integrations can be wired to your email/SMS/WhatsApp providers.
          </p>
        </div>
      </div>
      )}

      <ScheduleDemoModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={onCreateDemo}
        onScheduleWithGoogle={onScheduleGoogleDemo}
      />

      {selectedDemo && (
        <DemoDetailModal
          demo={selectedDemo}
          onClose={() => setSelectedDemo(null)}
          onUpdate={onUpdateDemo}
          onAddFollowUp={onAddFollowUp}
          onAddRecording={onAddRecording}
          onSyncGoogleDemo={onSyncGoogleDemo}
        />
      )}
    </div>
  );
};

const DemoDetailModal: React.FC<{
  demo: Demo;
  onClose: () => void;
  onUpdate: (demoId: string, updates: Partial<Omit<Demo, 'id'>>) => Promise<void>;
  onAddFollowUp: (demoId: string, payload: DemoFollowUp) => Promise<void>;
  onAddRecording: (demoId: string, payload: DemoRecording) => Promise<void>;
  onSyncGoogleDemo?: (demoId: string) => Promise<{ demo?: Demo; calendarHtmlLink?: string; meetLink?: string; authUrl?: string }>;
}> = ({ demo, onClose, onUpdate, onAddFollowUp, onAddRecording, onSyncGoogleDemo }) => {
  const [draft, setDraft] = useState<Demo>(demo);
  const [saving, setSaving] = useState(false);
  const [syncingGoogle, setSyncingGoogle] = useState(false);
  const [followUpDraft, setFollowUpDraft] = useState<DemoFollowUp>({
    date: '',
    time: '',
    type: 'Call',
    notes: '',
    reminder: true,
  });
  const [recordingDraft, setRecordingDraft] = useState<DemoRecording>({
    type: 'Zoom',
    url: '',
    fileName: '',
    uploadedAt: '',
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(demo.id, draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleAddFollowUp = async () => {
    if (!followUpDraft.date) return;
    setSaving(true);
    try {
      await onAddFollowUp(demo.id, followUpDraft);
      setDraft((prev) => ({
        ...prev,
        followUps: [...(prev.followUps || []), followUpDraft],
        nextFollowUpDate: followUpDraft.date,
        nextFollowUpTime: followUpDraft.time || '',
        nextFollowUpType: followUpDraft.type,
        nextFollowUpNotes: followUpDraft.notes || '',
      }));
      setFollowUpDraft({ date: '', time: '', type: 'Call', notes: '', reminder: true });
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecording = async () => {
    if (!recordingDraft.url && !recordingDraft.fileName) return;
    setSaving(true);
    try {
      await onAddRecording(demo.id, {
        ...recordingDraft,
        uploadedAt: new Date().toISOString(),
      });
      setDraft((prev) => ({
        ...prev,
        recordings: [...(prev.recordings || []), { ...recordingDraft, uploadedAt: new Date().toISOString() }],
      }));
      setRecordingDraft({ type: 'Zoom', url: '', fileName: '', uploadedAt: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleSync = async () => {
    if (!onSyncGoogleDemo) return;
    setSyncingGoogle(true);
    try {
      const result = await onSyncGoogleDemo(demo.id);
      if (result?.authUrl) {
        window.location.href = result.authUrl;
        return;
      }
      if (result?.demo) {
        setDraft(result.demo);
      }
    } finally {
      setSyncingGoogle(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-5xl shadow-2xl overflow-hidden border border-slate-100 max-h-[90vh] overflow-y-auto">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center gap-4 bg-slate-900 text-white sticky top-0">
          <div>
            <h3 className="text-xl font-black tracking-tight uppercase">Demo Detail</h3>
            <p className="text-slate-300 text-xs font-medium uppercase tracking-widest">{demo.clientName} - {demo.companyName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Client Information</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <input value={draft.clientName} onChange={(e) => setDraft({ ...draft, clientName: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Client Name" />
              <input value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Company Name" />
              <input value={draft.phone || ''} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Phone" />
              <input value={draft.email || ''} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Email" />
              <input value={draft.industry || ''} onChange={(e) => setDraft({ ...draft, industry: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Industry" />
              <input value={draft.location || ''} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Location" />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Demo Information</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <input value={draft.productDemoed || ''} onChange={(e) => setDraft({ ...draft, productDemoed: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Product Demoed" />
              <input value={draft.salesPerson || ''} onChange={(e) => setDraft({ ...draft, salesPerson: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Sales Person" />
              <input type="date" value={draft.demoDate} onChange={(e) => setDraft({ ...draft, demoDate: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" />
              <input type="time" value={draft.demoTime || ''} onChange={(e) => setDraft({ ...draft, demoTime: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" />
              <select value={draft.demoMode} onChange={(e) => setDraft({ ...draft, demoMode: e.target.value as Demo['demoMode'] })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold">
                {['Online', 'Onsite', 'Phone', 'Hybrid'].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
              </select>
              <input value={draft.demoDuration || ''} onChange={(e) => setDraft({ ...draft, demoDuration: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Demo Duration" />
              <textarea value={draft.requirementNotes || ''} onChange={(e) => setDraft({ ...draft, requirementNotes: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold md:col-span-2" rows={3} placeholder="Requirement Notes" />
            </div>
            <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-sky-700">Google Calendar Sync</p>
                  <p className="mt-1 text-xs text-slate-600">
                    Open the prefilled Google event first, save it there, then sync to pull the final time and Meet link into CRM.
                  </p>
                </div>
                {onSyncGoogleDemo && (
                  <button
                    type="button"
                    onClick={handleGoogleSync}
                    disabled={syncingGoogle}
                    className="rounded-xl border border-sky-200 bg-white px-4 py-2 text-[10px] font-black uppercase tracking-widest text-sky-700 hover:bg-sky-600 hover:text-white transition-all disabled:opacity-60"
                  >
                    {syncingGoogle ? 'Syncing...' : 'Sync Google'}
                  </button>
                )}
              </div>
              <div className="mt-3 grid md:grid-cols-2 gap-3 text-xs text-slate-600">
                <div className="rounded-xl border border-white/80 bg-white/80 p-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Meeting Link</p>
                  <p className="mt-1 break-all">{draft.meetingLink || 'Not synced yet'}</p>
                </div>
                <div className="rounded-xl border border-white/80 bg-white/80 p-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Calendar Link</p>
                  <p className="mt-1 break-all">{draft.calendarHtmlLink || 'Not synced yet'}</p>
                </div>
              </div>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Salesperson Notes</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <textarea value={draft.modulesNeeded || ''} onChange={(e) => setDraft({ ...draft, modulesNeeded: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" rows={3} placeholder="Modules needed" />
              <textarea value={draft.customizationRequired || ''} onChange={(e) => setDraft({ ...draft, customizationRequired: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" rows={3} placeholder="Customization required" />
              <input value={draft.expectedBudget || ''} onChange={(e) => setDraft({ ...draft, expectedBudget: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Expected budget" />
              <input value={draft.timeline || ''} onChange={(e) => setDraft({ ...draft, timeline: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Timeline" />
              <textarea value={draft.specialFeatures || ''} onChange={(e) => setDraft({ ...draft, specialFeatures: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold md:col-span-2" rows={2} placeholder="Special features requested" />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Demo Feedback</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <textarea value={draft.feedback || ''} onChange={(e) => setDraft({ ...draft, feedback: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold md:col-span-2" rows={3} placeholder="Demo feedback" />
              <select value={draft.interestLevel || ''} onChange={(e) => setDraft({ ...draft, interestLevel: e.target.value as Demo['interestLevel'] })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold">
                <option value="">Client Interest Level</option>
                <option value="Hot Lead">Hot Lead</option>
                <option value="Warm Lead">Warm Lead</option>
                <option value="Cold Lead">Cold Lead</option>
              </select>
              <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as DemoStatus })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold">
                {Object.keys(statusPalette).map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Follow-up Management</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <input type="date" value={draft.nextFollowUpDate || ''} onChange={(e) => setDraft({ ...draft, nextFollowUpDate: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" />
              <input type="time" value={draft.nextFollowUpTime || ''} onChange={(e) => setDraft({ ...draft, nextFollowUpTime: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" />
              <select value={draft.nextFollowUpType || ''} onChange={(e) => setDraft({ ...draft, nextFollowUpType: e.target.value as FollowUpType })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold">
                <option value="">Follow-up type</option>
                {followUpTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              <textarea value={draft.nextFollowUpNotes || ''} onChange={(e) => setDraft({ ...draft, nextFollowUpNotes: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold md:col-span-2" rows={2} placeholder="Follow-up notes" />
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-100 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Add Follow-up Entry</p>
              <div className="mt-3 grid md:grid-cols-5 gap-3">
                <input type="date" value={followUpDraft.date} onChange={(e) => setFollowUpDraft({ ...followUpDraft, date: e.target.value })} className="rounded-xl border border-slate-200 p-2 text-xs font-semibold" />
                <input type="time" value={followUpDraft.time || ''} onChange={(e) => setFollowUpDraft({ ...followUpDraft, time: e.target.value })} className="rounded-xl border border-slate-200 p-2 text-xs font-semibold" />
                <select value={followUpDraft.type} onChange={(e) => setFollowUpDraft({ ...followUpDraft, type: e.target.value as FollowUpType })} className="rounded-xl border border-slate-200 p-2 text-xs font-semibold">
                  {followUpTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
                <input value={followUpDraft.notes || ''} onChange={(e) => setFollowUpDraft({ ...followUpDraft, notes: e.target.value })} className="rounded-xl border border-slate-200 p-2 text-xs font-semibold" placeholder="Notes" />
                <button type="button" onClick={handleAddFollowUp} className="rounded-xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest">
                  Add Follow-up
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {(draft.followUps || []).map((fu, idx) => (
                  <div key={`${fu.date}-${idx}`} className="text-xs text-slate-600">
                    {fu.date} {fu.time ? `at ${fu.time}` : ''} - {fu.type} - {fu.notes || 'No notes'}
                  </div>
                ))}
                {(draft.followUps || []).length === 0 && <p className="text-xs text-slate-400">No follow-ups logged yet.</p>}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Demo Recording Upload</p>
            <div className="mt-4 grid md:grid-cols-3 gap-3">
              <select value={recordingDraft.type} onChange={(e) => setRecordingDraft({ ...recordingDraft, type: e.target.value as RecordingType })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold">
                {recordingTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              <input value={recordingDraft.url || ''} onChange={(e) => setRecordingDraft({ ...recordingDraft, url: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="Recording URL" />
              <input value={recordingDraft.fileName || ''} onChange={(e) => setRecordingDraft({ ...recordingDraft, fileName: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm font-semibold" placeholder="File name (optional)" />
              <button type="button" onClick={handleAddRecording} className="rounded-xl bg-indigo-600 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white">
                Add Recording
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {(draft.recordings || []).map((rec, idx) => (
                <div key={`${rec.url}-${idx}`} className="text-xs text-slate-600">
                  {rec.type} - {rec.fileName || rec.url || 'Recording'} - {rec.uploadedAt || ''}
                </div>
              ))}
              {(draft.recordings || []).length === 0 && <p className="text-xs text-slate-400">No recordings uploaded.</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Automated Reminder System</p>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Channels</p>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderChannels?.email)}
                    onChange={(e) => setDraft({ ...draft, reminderChannels: { ...draft.reminderChannels, email: e.target.checked } })}
                  />
                  Email
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderChannels?.whatsapp)}
                    onChange={(e) => setDraft({ ...draft, reminderChannels: { ...draft.reminderChannels, whatsapp: e.target.checked } })}
                  />
                  WhatsApp
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderChannels?.sms)}
                    onChange={(e) => setDraft({ ...draft, reminderChannels: { ...draft.reminderChannels, sms: e.target.checked } })}
                  />
                  SMS
                </label>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Offsets</p>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderOffsets?.hourBefore)}
                    onChange={(e) => setDraft({ ...draft, reminderOffsets: { ...draft.reminderOffsets, hourBefore: e.target.checked } })}
                  />
                  Demo: 1 hour before
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderOffsets?.demoTenMinutesBefore)}
                    onChange={(e) => setDraft({ ...draft, reminderOffsets: { ...draft.reminderOffsets, demoTenMinutesBefore: e.target.checked } })}
                  />
                  Demo: 10 minutes before
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderOffsets?.followUpThirtyMinutesBefore)}
                    onChange={(e) => setDraft({ ...draft, reminderOffsets: { ...draft.reminderOffsets, followUpThirtyMinutesBefore: e.target.checked } })}
                  />
                  Follow-up: 30 minutes before
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.reminderOffsets?.followUpFiveMinutesBefore)}
                    onChange={(e) => setDraft({ ...draft, reminderOffsets: { ...draft.reminderOffsets, followUpFiveMinutesBefore: e.target.checked } })}
                  />
                  Follow-up: 5 minutes before
                </label>
              </div>
            </div>
          </section>
        </div>

        <div className="p-6 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
          <button onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-6 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-indigo-100 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Updates'}
          </button>
        </div>
      </div>
    </div>
  );
};

