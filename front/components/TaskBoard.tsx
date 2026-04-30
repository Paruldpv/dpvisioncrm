import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, CheckCircle2, Clock, X, Loader2 } from 'lucide-react';
import { fetchTasks, createTask, updateTask, TaskItem } from '../services/taskService';
import { useAuth } from '../auth/AuthContext';

type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
type TaskPriority = 'Low' | 'Medium' | 'High';

const priorityClasses: Record<TaskPriority, string> = {
  High:   'bg-rose-100 text-rose-700',
  Medium: 'bg-amber-100 text-amber-700',
  Low:    'bg-emerald-100 text-emerald-700',
};

const statusIcon = (status: TaskStatus) => {
  if (status === 'Completed') return <CheckCircle2 className="text-emerald-500" size={18} />;
  if (status === 'In Progress') return <Clock className="text-blue-500" size={18} />;
  return <Clock className="text-slate-400" size={18} />;
};

interface TaskBoardProps { userName: string; }

const TaskBoard: React.FC<TaskBoardProps> = ({ userName }) => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TaskStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'Medium' as TaskPriority, dueDate: '' });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchTasks();
        setTasks(data);
      } catch {
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const visible = tasks.filter((t) => {
    const matchFilter = filter === 'All' || t.status === filter;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const handleAdd = async () => {
    if (!form.title) return;
    setSubmitting(true);
    try {
      const created = await createTask({
        title: form.title,
        description: form.description,
        priority: form.priority,
        status: 'Pending',
        dueDate: form.dueDate || new Date().toISOString().split('T')[0],
        progress: 0,
        assignedTo: userName,
        createdBy: user?.name || userName,
      });
      setTasks([created, ...tasks]);
      setForm({ title: '', description: '', priority: 'Medium', dueDate: '' });
      setShowForm(false);
    } catch {
      // keep modal open on error
    } finally {
      setSubmitting(false);
    }
  };

  const updateProgress = async (id: string, progress: number) => {
    const newStatus: TaskStatus = progress === 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Pending';
    // Optimistic update
    setTasks(tasks.map((t) => t.id === id ? { ...t, progress, status: newStatus } : t));
    try {
      await updateTask(id, { progress, status: newStatus });
    } catch {
      // silently revert would require saving previous state; for now just log
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Project Board</h2>
          <p className="text-slate-500 text-sm font-medium">Task assignment and lifecycle tracking for {userName}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-[#005F6B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#004a54] transition-all shadow-lg shadow-[#005F6B]/20"
        >
          <Plus size={18} /> Assign Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-[#005F6B]/20 outline-none text-sm font-medium"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-400" />
          <select
            className="bg-slate-50 border-none rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 focus:ring-2 focus:ring-[#005F6B]/20 outline-none"
            value={filter}
            onChange={(e) => setFilter(e.target.value as TaskStatus | 'All')}
          >
            <option value="All">All Tasks</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {(['Pending', 'In Progress', 'Completed'] as TaskStatus[]).map((s) => {
          const count = tasks.filter((t) => t.status === s).length;
          const colors: Record<TaskStatus, string> = {
            Pending: 'text-amber-600',
            'In Progress': 'text-blue-600',
            Completed: 'text-emerald-600'
          };
          return (
            <div key={s} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm text-center">
              <div className={`text-2xl font-black ${colors[s]} mb-1`}>{loading ? '—' : count}</div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s}</p>
            </div>
          );
        })}
      </div>

      {/* Task List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
          <Loader2 size={32} className="mx-auto text-[#005F6B] animate-spin mb-3" />
          <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Loading tasks...</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
              <p className="text-sm font-black text-slate-300 uppercase tracking-widest">No tasks found</p>
            </div>
          ) : (
            visible.map((task) => (
              <div key={task.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-[#005F6B]/20 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="mt-0.5">{statusIcon(task.status)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-slate-800">{task.title}</h3>
                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-widest ${priorityClasses[task.priority]}`}>
                          {task.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-medium mt-1">{task.description}</p>
                      <div className="flex items-center gap-4 mt-3">
                        {task.dueDate && <span className="text-[10px] font-black text-slate-400">Due: {task.dueDate}</span>}
                        {task.createdBy && <span className="text-[10px] font-black text-slate-400">By: {task.createdBy}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-black text-slate-700">{task.progress}%</span>
                  </div>
                </div>
                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#005F6B] rounded-full transition-all" style={{ width: `${task.progress}%` }} />
                  </div>
                  <input
                    type="range" min={0} max={100} value={task.progress}
                    onChange={(e) => updateProgress(task.id, Number(e.target.value))}
                    className="w-full mt-2 accent-[#005F6B] h-1 rounded-full cursor-pointer"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Task Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800">Assign New Task</h3>
              <button onClick={() => setShowForm(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Task Title</label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                  placeholder="e.g. Q4 Analytics Report"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Description</label>
                <textarea
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] resize-none"
                  placeholder="Describe the task..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Priority</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Due Date</label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200">Cancel</button>
              <button
                onClick={handleAdd}
                disabled={!form.title || submitting}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-[#005F6B] hover:bg-[#004a54] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#005F6B]/20 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                Assign Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
