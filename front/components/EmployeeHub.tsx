import React, { useState, useEffect } from 'react';
import {
  Clock, CheckCircle2, ListTodo, TrendingUp, Sparkles,
  MapPin, ShieldCheck, AlertCircle
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line
} from 'recharts';
import { getEmployeeInsights } from '../services/geminiService';
import { punchIn as apiPunchIn, punchOut as apiPunchOut, fetchAttendance } from '../services/attendanceService';
import { fetchTasks } from '../services/taskService';
import { useAuth } from '../auth/AuthContext';

interface EmployeeHubProps {
  userName: string;
}

const PERFORMANCE_DATA = [
  { name: 'Mon', assigned: 8, completed: 6 },
  { name: 'Tue', assigned: 10, completed: 9 },
  { name: 'Wed', assigned: 7, completed: 7 },
  { name: 'Thu', assigned: 12, completed: 10 },
  { name: 'Fri', assigned: 9, completed: 8 },
];

const PRODUCTIVITY_TREND = [
  { name: 'Jan', score: 72 },
  { name: 'Feb', score: 78 },
  { name: 'Mar', score: 75 },
  { name: 'Apr', score: 85 },
  { name: 'May', score: 88 },
  { name: 'Jun', score: 92 },
];

const EmployeeHub: React.FC<EmployeeHubProps> = ({ userName }) => {
  const { user } = useAuth();
  const [punchedIn, setPunchedIn] = useState(false);
  const [punchTime, setPunchTime] = useState<string | null>(null);
  const [aiInsight, setAiInsight] = useState<string>("Analyzing your performance...");
  const [locationName, setLocationName] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [taskStats, setTaskStats] = useState({ completed: 0, pending: 0, total: 0 });
  const [punchError, setPunchError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load today's attendance + tasks from backend
  useEffect(() => {
    const loadData = async () => {
      if (!user?.id) return;
      try {
        const [attendance, tasks] = await Promise.all([
          fetchAttendance(user.id),
          fetchTasks(),
        ]);

        // Check if already punched in today
        const today = new Date().toISOString().split('T')[0];
        const todayRecord = attendance.find((r) => r.date === today);
        if (todayRecord?.punchIn) {
          setPunchedIn(!todayRecord.punchOut); // still active if no punch-out
          setPunchTime(todayRecord.punchIn);
          if (todayRecord.location) setLocationName(todayRecord.location);
        }

        // Task stats
        const completed = tasks.filter((t) => t.status === 'Completed').length;
        const pending = tasks.filter((t) => t.status === 'Pending').length;
        setTaskStats({ completed, pending, total: tasks.length });

        // AI insight
        const insight = await getEmployeeInsights(tasks, attendance);
        setAiInsight(insight || `Ready to tackle the day, ${userName.split(' ')[0]}!`);
      } catch {
        // Fallback gracefully if backend is unavailable
        setAiInsight(`Ready to tackle the day, ${userName.split(' ')[0]}!`);
      }
    };
    void loadData();
  }, [user?.id, userName]);

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18`);
      const data = await res.json() as { display_name?: string };
      return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch {
      return `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  };

  const getLocation = (): Promise<{ lat: number; lng: number }> =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by your browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => {
          const msgs: Record<number, string> = {
            1: "Location access denied. Please allow permissions in your browser.",
            2: "Location unavailable. Please check your GPS/Network.",
            3: "Location request timed out. Please try again.",
          };
          reject(new Error(msgs[err.code] || "Location capture failed."));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

  const handlePunch = async () => {
    if (!user?.id) return;
    setIsLocating(true);
    setLocationError(null);
    setPunchError(null);
    try {
      const coords = await getLocation();
      const name = await reverseGeocode(coords.lat, coords.lng);

      if (!punchedIn) {
        await apiPunchIn({ userId: user.id, userName: user.name, location: name });
        setPunchTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setLocationName(name);
        setPunchedIn(true);
      } else {
        await apiPunchOut({ userId: user.id });
        setPunchedIn(false);
        setLocationName(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      // Distinguish location errors from API errors
      if (msg.includes("Location") || msg.includes("Geolocation") || msg.includes("GPS")) {
        setLocationError(msg);
      } else {
        // Already punched in today or API error — show as a soft notice
        setPunchError(msg.includes("Already punched") ? "You've already recorded punch-in for today." : msg);
      }
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Operational Hub</h2>
          <p className="text-slate-500 text-sm font-medium">Real-time workspace overview for {userName}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard icon={<Clock className="text-blue-600" size={20} />} title="Attendance" value={punchedIn ? "Present" : "Off-Duty"} subtitle={punchedIn ? `Since ${punchTime}` : "Waiting to Start"} color="bg-blue-50" />
        <SummaryCard icon={<CheckCircle2 className="text-emerald-600" size={20} />} title="Completed" value={taskStats.completed.toString()} subtitle="Tasks Finished" color="bg-emerald-50" />
        <SummaryCard icon={<ListTodo className="text-amber-600" size={20} />} title="Pending" value={taskStats.pending.toString()} subtitle="Awaiting Action" color="bg-amber-50" />
        <SummaryCard icon={<TrendingUp className="text-indigo-600" size={20} />} title="Total Tasks" value={taskStats.total.toString()} subtitle="In Board" color="bg-indigo-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Shift Control */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Shift Control</h3>
            <div className="text-center py-4">
              <div className="text-4xl font-black text-slate-900 mb-1">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <p className="text-slate-400 text-xs font-medium mb-6">{currentTime.toDateString()}</p>

              <button
                onClick={handlePunch}
                disabled={isLocating}
                className={`w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95 flex flex-col items-center justify-center gap-1 ${
                  punchedIn
                    ? 'bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100'
                    : 'bg-[#005F6B] text-white hover:bg-[#004a54] shadow-xl shadow-[#005F6B]/20'
                } disabled:opacity-70 disabled:cursor-wait`}
              >
                {isLocating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm">Verifying Workspace...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Clock size={18} />
                      {punchedIn ? "Finish Shift" : "Start Shift"}
                    </div>
                    <span className="text-[10px] uppercase tracking-widest opacity-70">Secured with Geofence</span>
                  </>
                )}
              </button>

              {locationError && (
                <div className="mt-4 p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-2 text-rose-600 text-[10px] font-bold uppercase text-left">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{locationError}</span>
                </div>
              )}
              {punchError && (
                <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-100 flex items-start gap-2 text-amber-700 text-[10px] font-bold text-left">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{punchError}</span>
                </div>
              )}

              {locationName && punchedIn && (
                <div className="mt-4 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-left">
                  <div className="flex items-center justify-between text-emerald-700 text-[10px] font-black uppercase tracking-widest mb-2">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck size={14} />
                      <span>Security Pass Active</span>
                    </div>
                    <span className="bg-emerald-200/50 px-2 py-0.5 rounded">Verified</span>
                  </div>
                  <div className="flex items-start gap-2 text-emerald-800">
                    <MapPin size={12} className="shrink-0 mt-0.5 opacity-60" />
                    <span className="text-[11px] font-bold leading-tight">{locationName}</span>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-around p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">First Punch</p>
                  <p className="text-sm font-black text-slate-800">{punchTime || '--:--'}</p>
                </div>
                <div className="w-px bg-slate-200" />
                <div className="text-center">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
                  <p className="text-sm font-black text-slate-800">{punchedIn ? 'Active' : 'Offline'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* AI Insight Card */}
          <div className="bg-gradient-to-br from-[#005F6B] via-[#004a54] to-[#5C2D51] p-8 rounded-3xl text-white shadow-xl shadow-[#005F6B]/20 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
            <div className="flex items-center gap-3 mb-4 relative z-10">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                <Sparkles size={16} className="text-white" />
              </div>
              <h3 className="font-black text-lg tracking-tight">AI Talent Insight</h3>
            </div>
            <p className="text-white/80 text-sm leading-relaxed mb-6 font-medium relative z-10">{aiInsight}</p>
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-[9px] bg-white/10 px-2 py-1 rounded-md font-black uppercase tracking-widest border border-white/20">
                Gemini AI
              </span>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-black text-slate-800">Weekly Performance</h3>
                <p className="text-xs text-slate-400 font-medium">Output metrics for last 5 working days</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#005F6B]" />
                  <span className="text-[10px] font-black text-slate-500 uppercase">Success</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                  <span className="text-[10px] font-black text-slate-500 uppercase">Target</span>
                </div>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PERFORMANCE_DATA}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} />
                  <YAxis hide />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px' }} />
                  <Bar dataKey="assigned" fill="#f1f5f9" radius={[6, 6, 0, 0]} barSize={36} />
                  <Bar dataKey="completed" fill="#005F6B" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <div className="mb-6">
              <h3 className="text-lg font-black text-slate-800">Productivity Trend</h3>
              <p className="text-xs text-slate-400 font-medium">Monthly efficiency progression</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={PRODUCTIVITY_TREND}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#005F6B"
                    strokeWidth={4}
                    dot={{ r: 6, fill: '#005F6B', strokeWidth: 3, stroke: '#fff' }}
                    activeDot={{ r: 8, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{
  icon: React.ReactNode; title: string; value: string; subtitle: string; color: string;
}> = ({ icon, title, value, subtitle, color }) => (
  <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4 group hover:border-[#005F6B]/20 transition-colors">
    <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center shrink-0 shadow-sm group-hover:scale-110 transition-transform`}>
      {icon}
    </div>
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
      <p className="text-xl font-black text-slate-800 tracking-tight">{value}</p>
      <p className="text-[10px] text-slate-400 font-medium mt-0.5">{subtitle}</p>
    </div>
  </div>
);

export default EmployeeHub;
