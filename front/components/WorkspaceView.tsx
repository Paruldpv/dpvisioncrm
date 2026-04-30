import React from 'react';
import { Cloud, FileText, Table, Calendar, Video, Shield, Mail, LayoutGrid, ExternalLink } from 'lucide-react';

interface WorkspaceTool {
  id: string; name: string; description: string;
  icon: React.ReactNode; url: string;
  color: string; adminOnly?: boolean;
}

const TOOLS: WorkspaceTool[] = [
  { id: 'drive',    name: 'Google Drive',    description: 'Access your personal and shared company files.',        icon: <Cloud    size={24} />, url: 'https://drive.google.com',    color: 'bg-blue-50 text-blue-600 border-blue-100'    },
  { id: 'gmail',    name: 'Gmail',           description: 'Check your enterprise correspondence.',                icon: <Mail     size={24} />, url: 'https://mail.google.com',     color: 'bg-rose-50 text-rose-600 border-rose-100'    },
  { id: 'calendar', name: 'Google Calendar', description: 'Manage your schedule and book meetings.',              icon: <Calendar size={24} />, url: 'https://calendar.google.com', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  { id: 'meet',     name: 'Google Meet',     description: 'Join video conferences and team huddles.',             icon: <Video    size={24} />, url: 'https://meet.google.com',     color: 'bg-teal-50 text-teal-600 border-teal-100'    },
  { id: 'sheets',   name: 'Google Sheets',   description: 'Collaborate on data and spreadsheets.',               icon: <Table    size={24} />, url: 'https://sheets.google.com',   color: 'bg-green-50 text-green-600 border-green-100'  },
  { id: 'docs',     name: 'Google Docs',     description: 'Write, edit, and share documents collaboratively.',   icon: <FileText size={24} />, url: 'https://docs.google.com',     color: 'bg-amber-50 text-amber-600 border-amber-100'  },
  { id: 'vault',    name: 'Google Vault',    description: 'Archive and eDiscovery for compliance.', icon: <Shield size={24} />, url: 'https://vault.google.com', color: 'bg-indigo-50 text-indigo-600 border-indigo-100', adminOnly: true },
  { id: 'admin',    name: 'Admin Console',   description: 'Google Workspace administration panel.', icon: <LayoutGrid size={24} />, url: 'https://admin.google.com', color: 'bg-slate-50 text-slate-600 border-slate-100', adminOnly: true },
];

interface WorkspaceViewProps { userRole: string; }

const WorkspaceView: React.FC<WorkspaceViewProps> = ({ userRole }) => {
  const isAdmin = ['Super Admin', 'Admin'].includes(userRole);
  const visibleTools = TOOLS.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Workspace</h2>
        <p className="text-slate-500 text-sm font-medium">Quick access to your enterprise productivity tools</p>
      </div>

      {/* Banner */}
      <div className="bg-gradient-to-br from-[#005F6B] via-[#004a54] to-[#5C2D51] rounded-3xl p-8 text-white relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/5 rounded-full blur-3xl" />
        <h3 className="text-xl font-black tracking-tight relative z-10">Google Workspace Suite</h3>
        <p className="text-white/70 text-sm font-medium mt-1 relative z-10">All your enterprise tools, one click away</p>
        <div className="flex items-center gap-2 mt-4 relative z-10">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Connected · {visibleTools.length} Tools Available</span>
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleTools.map((tool) => (
          <a
            key={tool.id}
            href={tool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 hover:shadow-md hover:border-[#005F6B]/20 transition-all group block"
          >
            <div className={`w-12 h-12 rounded-2xl border ${tool.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              {tool.icon}
            </div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-black text-slate-800 text-sm">{tool.name}</h3>
                <p className="text-xs text-slate-400 font-medium mt-1 leading-relaxed">{tool.description}</p>
              </div>
              <ExternalLink size={14} className="text-slate-300 group-hover:text-[#005F6B] transition-colors shrink-0 mt-0.5" />
            </div>
            {tool.adminOnly && (
              <span className="mt-3 inline-block text-[9px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full uppercase tracking-widest">Admin Only</span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
};

export default WorkspaceView;
