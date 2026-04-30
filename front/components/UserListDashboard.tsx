import React, { useEffect, useMemo, useState } from "react";
import { AccessKey, AuthUser, Role } from "../types";
import { ALL_ACCESS_KEYS, DEFAULT_ROLE_ACCESS } from "../constants/access";
import { fetchUsers, updateUser, updateUserPassword, deleteUser } from "../services/userService";
import { useAuth } from "../auth/AuthContext";
import { ConfirmDialog } from "./ConfirmDialog";

const ROLE_TABS: Role[] = ["Super Admin", "Admin", "Sales", "HR", "User"];
const USER_LIST_ROLE_KEY = "dpvision_user_list_role";

const UserListDashboard: React.FC<{ embedded?: boolean }> = ({ embedded }) => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRole, setActiveRole] = useState<Role>(() => {
    const savedRole = localStorage.getItem(USER_LIST_ROLE_KEY);
    return ROLE_TABS.includes(savedRole as Role) ? (savedRole as Role) : "Super Admin";
  });
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "User" as Role,
    allowedViews: [] as AccessKey[],
    deniedViews: [] as AccessKey[],
  });
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ next: "", confirm: "" });
  const [passwordMessage, setPasswordMessage] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AuthUser | null>(null);
  const canDelete = currentUser?.role === "Super Admin";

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

  useEffect(() => {
    localStorage.setItem(USER_LIST_ROLE_KEY, activeRole);
  }, [activeRole]);

  const filteredUsers = useMemo(
    () => users.filter((user) => user.role === activeRole),
    [users, activeRole],
  );

  const startEdit = (user: AuthUser) => {
    setEditing(user);
    setShowPasswordForm(false);
    setPasswordForm({ next: "", confirm: "" });
    setPasswordMessage("");
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      allowedViews: user.allowedViews || [],
      deniedViews: user.deniedViews || [],
    });
  };

  const baseAccess = DEFAULT_ROLE_ACCESS[editForm.role] || [];

  const isAccessChecked = (key: AccessKey) => {
    if (baseAccess.includes(key)) {
      return !editForm.deniedViews.includes(key);
    }
    return editForm.allowedViews.includes(key);
  };

  const toggleAccess = (key: AccessKey) => {
    const checked = isAccessChecked(key);
    if (baseAccess.includes(key)) {
      setEditForm((prev) => ({
        ...prev,
        deniedViews: checked
          ? [...prev.deniedViews, key]
          : prev.deniedViews.filter((item) => item !== key),
        allowedViews: prev.allowedViews.filter((item) => item !== key),
      }));
      return;
    }
    setEditForm((prev) => ({
      ...prev,
      allowedViews: checked
        ? prev.allowedViews.filter((item) => item !== key)
        : [...prev.allowedViews, key],
      deniedViews: prev.deniedViews.filter((item) => item !== key),
    }));
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    try {
      const updated = await updateUser(editing.id, editForm);
      setUsers((prev) => prev.map((user) => (user.id === updated.id ? updated : user)));
      setEditing(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update user";
      setError(message);
    }
  };

  const handlePasswordSave = async () => {
    if (!editing) return;
    setPasswordMessage("");
    setSavingPassword(true);
    if (passwordForm.next.length < 8) {
      const msg = "New password must be at least 8 characters.";
      setPasswordMessage(msg);
      window.alert(msg);
      setSavingPassword(false);
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      const msg = "New password and confirmation do not match.";
      setPasswordMessage(msg);
      window.alert(msg);
      setSavingPassword(false);
      return;
    }
    try {
      await updateUserPassword(editing.id, passwordForm.next);
      setPasswordMessage("");
      setPasswordForm({ next: "", confirm: "" });
      setShowPasswordForm(false);
      setEditing(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update password";
      setPasswordMessage(message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeletingUserId(deleteTarget.id);
    setError("");
    try {
      await deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      if (editing?.id === deleteTarget.id) {
        setEditing(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete user";
      setError(message);
    } finally {
      setDeletingUserId("");
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-6 lg:p-8 space-y-6">
      {!embedded && (
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-indigo-500 font-black">User List</p>
          <h2 className="text-2xl font-black text-slate-900 mt-2">Manage users by role</h2>
          <p className="text-sm text-slate-500 mt-2">View and edit users by each role.</p>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl px-4 py-3">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {ROLE_TABS.map((role) => (
          <button
            key={role}
            onClick={() => setActiveRole(role)}
            className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest ${
              activeRole === role
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {role}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading users...</p>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-bold text-slate-800">{user.name}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => startEdit(user)}
                  className="text-xs font-black uppercase tracking-widest text-indigo-600"
                >
                  Edit
                </button>
                {canDelete && currentUser?.id !== user.id && (
                  <button
                    onClick={() => setDeleteTarget(user)}
                    disabled={deletingUserId === user.id}
                    className="text-xs font-black uppercase tracking-widest text-rose-600 disabled:opacity-60"
                  >
                    {deletingUserId === user.id ? "Deleting..." : "Delete"}
                  </button>
                )}
              </div>
            </div>
          ))}
          {filteredUsers.length === 0 && (
            <p className="text-sm text-slate-500">No users for this role.</p>
          )}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xl p-5 sm:p-6 w-full max-w-xl max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900">Edit User</h3>
            <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-slate-500 font-bold">Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-slate-500 font-bold">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs uppercase tracking-widest text-slate-500 font-bold">Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      role: e.target.value as Role,
                      allowedViews: [],
                      deniedViews: [],
                    }))
                  }
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                >
                  {ROLE_TABS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">Additional Access</p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_ACCESS_KEYS.map((key) => (
                    <label key={`edit-${key}`} className="flex items-center gap-2 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={isAccessChecked(key)}
                        onChange={() => toggleAccess(key)}
                      />
                      {key}
                      {baseAccess.includes(key) && (
                        <span className="text-[10px] text-slate-400">(default)</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPasswordForm((prev) => !prev)}
                  className="px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest bg-slate-900 text-white"
                >
                  Change Password
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest bg-slate-100 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest bg-indigo-600 text-white"
                >
                  Save
                </button>
              </div>
            </form>
            {showPasswordForm && (
              <div className="mt-6 border-t border-slate-200 pt-4 space-y-3">
                <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">Change Password</p>
                <input
                  type="password"
                  value="********"
                  disabled
                  className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm"
                  aria-label="Current password"
                />
                <input
                  type="password"
                  placeholder="New password"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm((prev) => ({ ...prev, next: e.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirm: e.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handlePasswordSave}
                    disabled={savingPassword}
                    className="px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest bg-indigo-600 text-white"
                  >
                    {savingPassword ? "Saving..." : "Save New Password"}
                  </button>
                </div>
                {passwordMessage && (
                  <p className="text-xs font-bold text-slate-600">{passwordMessage}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}?` : ""}
        confirmLabel="Yes"
        busy={Boolean(deleteTarget && deletingUserId === deleteTarget.id)}
        onClose={() => {
          if (!deletingUserId) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDeleteUser()}
      />
    </div>
  );
};

export default UserListDashboard;
