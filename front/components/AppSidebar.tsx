import React from 'react';
import {
  LayoutDashboard, ClipboardList, MonitorCheck, LayoutGrid,
  Wallet, CalendarDays, UserCircle, Briefcase, ShieldCheck, LogOut,
  Target, DollarSign, FileText, BookOpen,
} from 'lucide-react';
import { LogoMark } from './Branding';
import { ViewKey } from '../pages/CrmApp';

interface AppSidebarProps {
  currentView: ViewKey;
  onChangeView: (view: ViewKey) => void;
  userRole: string;
  onLogout: () => void;
  profileName?: string;
}

const AppSidebar: React.FC<AppSidebarProps> = ({
  currentView, onChangeView, userRole, onLogout, profileName
}) => {
  const isAdminOrAbove = ['Super Admin', 'Admin'].includes(userRole);
  const isSalesOrAbove = ['Super Admin', 'Admin', 'Sales'].includes(userRole);

  const renderItem = (item: { id: string; label: string; icon: React.FC<{ size?: number }> }) => {
    const Icon = item.icon;
    const active = currentView === item.id;
    return (
      <button
        key={item.id}
        onClick={() => onChangeView(item.id as ViewKey)}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 mb-1 ${
          active
            ? 'bg-[#005F6B] text-white shadow-lg shadow-[#005F6B]/20'
            : 'text-slate-500 hover:bg-slate-50 hover:text-[#005F6B]'
        }`}
      >
        <Icon size={18} />
        <span className="font-bold text-sm">{item.label}</span>
      </button>
    );
  };

  const sectionLabel = (text: string) => (
    <p className="px-2 text-[10px] uppercase font-black text-slate-400 mb-2 mt-5 tracking-widest first:mt-0">
      {text}
    </p>
  );

  return (
    <aside className="w-64 bg-white h-screen border-r border-slate-100 flex flex-col p-5 sticky top-0 shrink-0 z-30">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-6">
        <LogoMark size={32} />
        <div className="flex flex-col">
          <span className="text-lg font-black text-[#005F6B] tracking-tight leading-none">DP Vision</span>
          <span className="text-[10px] font-black text-[#F4911F] uppercase tracking-[0.2em] mt-1">Analytics</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto pr-1 custom-scrollbar">

        {/* ── CRM HUB ── */}
        {isSalesOrAbove && (
          <>
            {sectionLabel('CRM Hub')}
            {renderItem({ id: 'crm-hub', label: 'Pipeline & CRM', icon: Target })}
          </>
        )}

        {/* ── ERP HUB ── */}
        {isSalesOrAbove && (
          <>
            {sectionLabel('ERP Hub')}
            {renderItem({ id: 'billing',    label: 'Invoicing',   icon: DollarSign })}
            {renderItem({ id: 'proposals',  label: 'Proposals',   icon: FileText   })}
            {renderItem({ id: 'agreements', label: 'Agreements',  icon: BookOpen   })}
          </>
        )}

        {/* ── HRMS HUB ── */}
        {sectionLabel('HRMS Hub')}
        {renderItem({ id: 'my-hub',    label: 'My Hub',      icon: LayoutDashboard })}
        {renderItem({ id: 'tasks',     label: 'Task Board',  icon: ClipboardList   })}
        {renderItem({ id: 'leave',     label: 'Leave',       icon: CalendarDays    })}
        {renderItem({ id: 'salary',    label: 'Payroll',     icon: Wallet          })}
        {isAdminOrAbove && renderItem({ id: 'workforce', label: 'Workforce', icon: Briefcase })}

        {/* ── TOOLS ── */}
        {sectionLabel('Tools')}
        {renderItem({ id: 'it-hub',    label: 'IT Hub',      icon: MonitorCheck })}
        {renderItem({ id: 'workspace', label: 'Workspace',   icon: LayoutGrid   })}
        {renderItem({ id: 'profile',   label: 'My Identity', icon: UserCircle   })}

        {/* ── ADMIN ── */}
        {isAdminOrAbove && (
          <>
            {sectionLabel('Admin')}
            {renderItem({ id: 'hr-dashboard', label: 'Admin Desk', icon: ShieldCheck })}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="mt-auto pt-4 border-t border-slate-50">
        {profileName && (
          <p className="px-4 text-xs font-bold text-slate-400 mb-2 truncate">{profileName}</p>
        )}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
        >
          <LogOut size={18} />
          <span className="font-bold text-sm">Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default AppSidebar;
