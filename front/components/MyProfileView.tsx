import React, { useEffect, useRef, useState } from 'react';
import { UserProfile } from '../types';
import { changePassword } from '../services/authService';

interface MyProfileViewProps {
  profile: UserProfile;
  onSave: (profile: UserProfile) => Promise<void>;
}

const initialsFromName = (fullName: string) =>
  fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

const inputClassName =
  'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] focus:outline-none transition-all';

export const MyProfileView: React.FC<MyProfileViewProps> = ({ profile, onSave }) => {
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pwState, setPwState] = useState({ current: '', next: '', confirm: '' });
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      updateField('photo', String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      await onSave(formData);
      setMessage('Profile saved successfully.');
    } catch (saveError) {
      const saveMessage = saveError instanceof Error ? saveError.message : 'Failed to save profile';
      setError(saveMessage);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPwMessage('');
    setPwError('');

    if (pwState.next.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (pwState.next !== pwState.confirm) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    try {
      await changePassword(pwState.current, pwState.next);
      setPwMessage('Password updated successfully.');
      setPwState({ current: '', next: '', confirm: '' });
    } catch (pwErr) {
      const pwMsg = pwErr instanceof Error ? pwErr.message : 'Failed to update password';
      setPwError(pwMsg);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-gradient-to-br from-[#005F6B] via-[#004a54] to-[#5C2D51] rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
        <div className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <div className="relative">
                <div className="w-28 h-28 rounded-[2rem] overflow-hidden border border-white/10 bg-white/5 shadow-xl flex items-center justify-center text-white text-3xl font-black">
                  {formData.photo ? (
                    <img src={formData.photo} alt={formData.fullName} className="w-full h-full object-cover" />
                  ) : (
                    initialsFromName(formData.fullName || 'AU')
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-3 -right-3 bg-[#005F6B] hover:bg-[#004a54] text-white px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl"
                >
                  Change
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-300 mb-3">My Profile</p>
                <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase">{formData.fullName}</h3>
                <p className="text-slate-300 text-sm font-medium mt-2">{formData.role}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <span className="px-4 py-2 rounded-2xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-slate-200">
                    {formData.company}
                  </span>
                  <span className="px-4 py-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                    {formData.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:w-auto lg:min-w-[280px]">
              <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Email</p>
                <p className="text-sm font-bold text-white mt-2 break-all">{formData.email}</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-[2rem] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Phone</p>
                <p className="text-sm font-bold text-white mt-2">{formData.phone}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-[1.4fr_0.8fr] gap-8">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-6 sm:px-8 lg:px-10 lg:py-8 border-b border-slate-100 bg-slate-50/70">
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Profile Details</h3>
            <p className="text-sm text-slate-400 mt-1">Update your account details and keep your CRM identity current.</p>
          </div>
          <div className="p-5 sm:p-8 lg:p-10 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            <Field label="Full Name">
              <input value={formData.fullName} onChange={(e) => updateField('fullName', e.target.value)} required className={inputClassName} />
            </Field>
            <Field label="Role">
              <input value={formData.role} disabled className={`${inputClassName} opacity-70 cursor-not-allowed`} />
            </Field>
            <Field label="Email Address">
              <input type="email" value={formData.email} disabled className={`${inputClassName} opacity-70 cursor-not-allowed`} />
            </Field>
            <Field label="Phone Number">
              <input value={formData.phone} onChange={(e) => updateField('phone', e.target.value)} className={inputClassName} />
            </Field>
            <Field label="Company">
              <input value={formData.company} onChange={(e) => updateField('company', e.target.value)} className={inputClassName} />
            </Field>
            <Field label="Location">
              <input value={formData.location} onChange={(e) => updateField('location', e.target.value)} className={inputClassName} />
            </Field>
            <Field label="Status">
              <select value={formData.status} onChange={(e) => updateField('status', e.target.value as UserProfile['status'])} className={inputClassName}>
                <option value="Active">Active</option>
                <option value="Away">Away</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Profile Photo">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="px-5 py-4 rounded-2xl bg-[#005F6B] text-white text-xs font-black uppercase tracking-widest hover:bg-[#004a54] transition-all">
                  Upload Photo
                </button>
                {formData.photo && (
                  <button type="button" onClick={() => updateField('photo', '')} className="px-5 py-4 rounded-2xl bg-slate-100 text-slate-600 text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all">
                    Remove
                  </button>
                )}
              </div>
            </Field>
            <div className="md:col-span-2">
              <Field label="Bio">
                <textarea value={formData.bio} onChange={(e) => updateField('bio', e.target.value)} rows={5} className={`${inputClassName} resize-none`} />
              </Field>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Profile Summary</p>
            <div className="space-y-4">
              <SummaryRow label="Display Name" value={formData.fullName} />
              <SummaryRow label="Position" value={formData.role} />
              <SummaryRow label="Organization" value={formData.company} />
              <SummaryRow label="Location" value={formData.location} />
            </div>
          </div>

          <div className="bg-[#005F6B] rounded-3xl border border-[#005F6B]/20 shadow-sm p-6 sm:p-8 text-white">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300 mb-4">Save Changes</p>
            <p className="text-sm text-slate-300 leading-relaxed">Your profile details and photo are stored in MongoDB and reused across the app header and dashboard shell.</p>
            <button type="submit" disabled={saving} className="mt-6 w-full py-4 rounded-2xl bg-[#005F6B] text-white text-xs font-black uppercase tracking-widest hover:bg-[#004a54] transition-all disabled:opacity-60">
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            {message && <p className="mt-4 text-xs font-black uppercase tracking-widest text-emerald-300">{message}</p>}
            {error && <p className="mt-4 text-xs font-black uppercase tracking-widest text-rose-300">{error}</p>}
          </div>
          {formData.role === 'Super Admin' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
                Change Password
              </p>
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <input
                  type="password"
                  placeholder="Current password"
                  value={pwState.current}
                  onChange={(e) => setPwState((prev) => ({ ...prev, current: e.target.value }))}
                  className={inputClassName}
                  required
                />
                <input
                  type="password"
                  placeholder="New password"
                  value={pwState.next}
                  onChange={(e) => setPwState((prev) => ({ ...prev, next: e.target.value }))}
                  className={inputClassName}
                  required
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={pwState.confirm}
                  onChange={(e) => setPwState((prev) => ({ ...prev, confirm: e.target.value }))}
                  className={inputClassName}
                  required
                />
                <button
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-[#005F6B] text-white text-xs font-black uppercase tracking-widest hover:bg-[#004a54] transition-all"
                >
                  Update Password
                </button>
              </form>
              {pwMessage && <p className="mt-4 text-xs font-black uppercase tracking-widest text-emerald-500">{pwMessage}</p>}
              {pwError && <p className="mt-4 text-xs font-black uppercase tracking-widest text-rose-500">{pwError}</p>}
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-2">
    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">{label}</label>
    {children}
  </div>
);

const SummaryRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
    <p className="text-sm font-bold text-slate-800 mt-2">{value || 'Not provided'}</p>
  </div>
);
