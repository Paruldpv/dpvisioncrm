import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { createUser, fetchUsers } from "../services/userService";
import { AccessKey, AuthUser, Role } from "../types";
import { ALL_ACCESS_KEYS, DEFAULT_ROLE_ACCESS } from "../constants/access";
import UserListDashboard from "./UserListDashboard";
import { UserPlus, Users, AlertCircle } from "lucide-react";

const USER_MANAGEMENT_TAB_KEY = "dpvision_user_management_tab";

const startOfBusinessWeek = (date: Date) => {
  const value = new Date(date);
  const day = value.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  value.setHours(0, 0, 0, 0);
  value.setDate(value.getDate() + diff);
  return value;
};

const UserManagement: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Sales" as Role,
    allowedViews: [] as AccessKey[],
    deniedViews: [] as AccessKey[],
  });

  const availableRoles = useMemo(() => {
    if (user?.role === "Super Admin") {
      return ["Super Admin", "Admin", "Sales", "HR", "User"] as Role[];
    }
    if (user?.role === "Admin") {
      return ["Sales", "HR", "User"] as Role[];
    }
    return [];
  }, [user?.role]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchUsers();
        setUsers(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load users";
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const created = await createUser(form);
      setUsers((prev) => [created, ...prev]);
      setForm({
        name: "",
        email: "",
        password: "",
        role: availableRoles[0] || "Sales",
        allowedViews: [],
        deniedViews: [],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create user";
      setError(message);
    }
  };

  const baseAccess = DEFAULT_ROLE_ACCESS[form.role] || [];
  const isAccessChecked = (key: AccessKey) => {
    if (baseAccess.includes(key)) {
      return !form.deniedViews.includes(key);
    }
    return form.allowedViews.includes(key);
  };

  const toggleAccess = (key: AccessKey) => {
    const checked = isAccessChecked(key);
    if (baseAccess.includes(key)) {
      setForm((prev) => ({
        ...prev,
        deniedViews: checked
          ? [...prev.deniedViews, key]
          : prev.deniedViews.filter((item) => item !== key),
        allowedViews: prev.allowedViews.filter((item) => item !== key),
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      allowedViews: checked
        ? prev.allowedViews.filter((item) => item !== key)
        : [...prev.allowedViews, key],
      deniedViews: prev.deniedViews.filter((item) => item !== key),
    }));
  };

  const [tab, setTab] = useState<"create" | "list">(() => {
    const savedTab = localStorage.getItem(USER_MANAGEMENT_TAB_KEY);
    return savedTab === "list" ? "list" : "create";
  });

  useEffect(() => {
    localStorage.setItem(USER_MANAGEMENT_TAB_KEY, tab);
  }, [tab]);

  const recentUsers = useMemo(() => {
    const weekStart = startOfBusinessWeek(new Date());
    return users
      .filter((item) => {
        if (!item.createdAt) return false;
        const createdAt = new Date(item.createdAt);
        return !Number.isNaN(createdAt.getTime()) && createdAt >= weekStart;
      })
      .sort((a, b) => {
        const left = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const right = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return right - left;
      });
  }, [users]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Workforce Management</h2>
        <p className="text-slate-500 text-sm font-medium">Create & manage team access — Super Admins and Admins only</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("create")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            tab === "create"
              ? "bg-[#005F6B] text-white shadow-lg shadow-[#005F6B]/20"
              : "bg-white text-slate-500 border border-slate-200 hover:border-[#005F6B]/20"
          }`}
        >
          <UserPlus size={14} /> Create User
        </button>
        <button
          onClick={() => setTab("list")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            tab === "list"
              ? "bg-[#005F6B] text-white shadow-lg shadow-[#005F6B]/20"
              : "bg-white text-slate-500 border border-slate-200 hover:border-[#005F6B]/20"
          }`}
        >
          <Users size={14} /> User List
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl px-5 py-4">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {tab === "create" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h3 className="text-lg font-black text-slate-800 mb-6">New User Account</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                placeholder="Full name"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                placeholder="email@company.com"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
                placeholder="Minimum 8 characters"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Role</label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    role: e.target.value as Role,
                    allowedViews: [],
                    deniedViews: [],
                  }))
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B]"
              >
                {availableRoles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            {/* Access Control */}
            <div className="md:col-span-2">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5">
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Access Control</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {ALL_ACCESS_KEYS.map((key) => (
                    <label key={`allow-${key}`} className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAccessChecked(key)}
                        onChange={() => toggleAccess(key)}
                        className="accent-[#005F6B] w-4 h-4 rounded"
                      />
                      <span className="font-medium">{key}</span>
                      {baseAccess.includes(key) && (
                        <span className="text-[9px] text-slate-400 font-black">(default)</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#005F6B] text-white text-sm font-black uppercase tracking-widest shadow-lg shadow-[#005F6B]/20 hover:bg-[#004a54] transition-colors"
              >
                Create User Account
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === "list" && <UserListDashboard embedded />}

      {/* Recent Users */}
      {tab === "create" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">New This Week</h3>
          {loading ? (
            <p className="text-sm text-slate-400 font-medium">Loading users...</p>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-50 rounded-2xl border border-slate-100 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-black text-slate-800">{item.name}</p>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">{item.email}</p>
                  </div>
                  <span className="text-[10px] font-black px-3 py-1 rounded-full bg-[#005F6B]/10 text-[#005F6B] uppercase tracking-widest">
                    {item.role}
                  </span>
                </div>
              ))}
              {recentUsers.length === 0 && (
                <p className="text-sm text-slate-400 font-medium">No users created this week yet.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserManagement;
