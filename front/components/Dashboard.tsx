import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { Deal, Demo } from '../types';
import { CompanyLogo } from './Logo';
import { getTodayDemoCount, getTodayFollowUpCount, getUpcomingAgenda } from '../utils/demoReminders';

interface DashboardProps {
  deals: Deal[];
  demos?: Demo[];
  showAgenda?: boolean;
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const Dashboard: React.FC<DashboardProps> = ({ deals, demos = [], showAgenda = false }) => {
  const totalValue = deals.reduce((acc, deal) => acc + deal.value, 0);
  const winRate = deals.length ? (deals.filter((deal) => deal.stage === 'Closed Won').length / deals.length * 100).toFixed(0) : '0';
  const avgDeal = deals.length ? (totalValue / deals.length).toLocaleString() : '0';
  const todaysDemos = getTodayDemoCount(demos);
  const todaysFollowUps = getTodayFollowUpCount(demos);
  const upcomingAgenda = getUpcomingAgenda(demos);

  const stageData = [
    { name: 'Lead', value: deals.filter((deal) => deal.stage === 'Lead').length },
    { name: 'Qualified', value: deals.filter((deal) => deal.stage === 'Qualified').length },
    { name: 'Proposal', value: deals.filter((deal) => deal.stage === 'Proposal').length },
    { name: 'Negotiation', value: deals.filter((deal) => deal.stage === 'Negotiation').length },
    { name: 'Won', value: deals.filter((deal) => deal.stage === 'Closed Won').length },
  ];

  const valueData = deals.map((deal) => ({ name: deal.company, value: deal.value }));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col gap-6 rounded-[2.5rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
        <div className="flex items-center gap-4 sm:gap-6">
          <CompanyLogo variant="icon-only" className="h-14 w-14 rounded-2xl border border-slate-100 bg-slate-50 p-2 shadow-inner sm:h-16 sm:w-16" />
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight text-slate-800 sm:text-2xl">Performance Overview</h3>
            <p className="text-xs font-medium text-slate-400 sm:text-sm">Real-time data synchronization with DPVision Analytics Core</p>
          </div>
        </div>
        <div className="flex w-full gap-3 md:w-auto">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-6 py-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400">System Status</p>
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-tighter text-indigo-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500"></span>
              Live & Healthy
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Total Pipeline" value={`Rs ${totalValue.toLocaleString('en-IN')}`} />
        <StatCard title="Active Deals" value={deals.length.toString()} />
        <StatCard title="Today's Demos" value={todaysDemos.toString()} />
        <StatCard title="Today's Follow-ups" value={todaysFollowUps.toString()} />
        <StatCard title="Win Rate" value={`${winRate}%`} />
        <StatCard title="Avg. Deal Size" value={`Rs ${avgDeal}`} />
      </div>

      {showAgenda && (
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight text-slate-800">Today's Sales Agenda</h3>
            <p className="text-xs font-medium text-slate-400 sm:text-sm">Upcoming demos and follow-ups with reminder windows.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-3">
          {upcomingAgenda.map((entry) => (
            <div key={entry.key} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">{entry.kind === 'demo' ? 'Demo' : 'Follow-up'}</p>
                  <h4 className="mt-1 text-sm font-black text-slate-900">{entry.clientName} · {entry.companyName}</h4>
                </div>
                <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-indigo-700">
                  {entry.label}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{entry.scheduledLabel}</p>
            </div>
          ))}
          {upcomingAgenda.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No upcoming demos or follow-ups are scheduled right now.
            </p>
          )}
        </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <h3 className="mb-8 text-lg font-black uppercase tracking-tight text-slate-800">Pipeline Stages</h3>
          <div className="h-72 min-h-[18rem] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }} />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <h3 className="mb-8 text-lg font-black uppercase tracking-tight text-slate-800">Deal Distribution</h3>
          <div className="h-72 min-h-[18rem] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={valueData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {valueData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: string }> = ({ title, value }) => (
  <div className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5">
    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title}</p>
    <h3 className="mt-2 text-2xl font-black text-slate-900 transition-colors group-hover:text-indigo-600">{value}</h3>
  </div>
);
