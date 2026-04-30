
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { AuthUser, Contact, Deal, LeadSource } from '../types';
import { fetchUsers } from '../services/userService';

const ACTIVE_LEAD_SOURCES: Array<LeadSource | 'All'> = ['All', 'Meta', 'WhatsApp', 'Direct'];
const LEAD_SOURCE_OPTIONS: LeadSource[] = ['Meta', 'WhatsApp', 'Direct'];
const STALE_ALERT_DAYS = 10;
const STALE_PIPELINE_STAGES = new Set(['Lead', 'Qualified', 'Proposal', 'Negotiation']);

interface LeadsViewProps {
  leads: Contact[];
  contacts: Contact[];
  deals: Deal[];
  onAddLead: (lead: Omit<Contact, 'id'>) => Promise<void>;
  onAssignLead: (leadId: string, assignee: string) => Promise<void>;
  onCreateDeal: (lead: Contact, targetStage: 'Lead' | 'Qualified' | 'Not Interested') => Promise<void>;
}

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  contacts,
  deals,
  onAddLead,
  onAssignLead,
  onCreateDeal,
}) => {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState<LeadSource | 'All'>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [dealAction, setDealAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [salesUsers, setSalesUsers] = useState<AuthUser[]>([]);
  const [newLead, setNewLead] = useState<Partial<Contact>>({
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    leadSource: 'Direct',
    status: 'Pending',
    assignedTo: ''
  });

  useEffect(() => {
    const loadSalesUsers = async () => {
      try {
        const users = await fetchUsers();
        setSalesUsers(users.filter((user: AuthUser) => user.role === 'Sales'));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to load sales users';
        setActionError(message);
      }
    };

    void loadSalesUsers();
  }, []);

  const salesUserNames = useMemo(() => salesUsers.map((user) => user.name), [salesUsers]);
  const currentUserName = (user?.name || '').trim();
  const canSeeTeamAlerts = user?.role === 'Super Admin' || user?.role === 'Admin';
  const isSalesUser = user?.role === 'Sales';

  const filteredLeads = activeFilter === 'All'
    ? leads
    : leads.filter((lead) => lead.leadSource === activeFilter);

  const staleAlerts = useMemo(() => {
    const now = Date.now();
    const getReferenceTime = (...values: Array<string | undefined>) =>
      Math.max(
        ...values
          .filter(Boolean)
          .map((value) => new Date(value as string).getTime())
          .filter((time) => !Number.isNaN(time)),
        0,
      );
    const getDaysOld = (timestamp: number) =>
      timestamp > 0 ? Math.floor((now - timestamp) / (1000 * 60 * 60 * 24)) : 0;
    const formatAge = (daysOld: number) => `${daysOld} day${daysOld === 1 ? '' : 's'} old`;
    const scopedContacts = contacts.filter((contact) => {
      if (canSeeTeamAlerts) {
        return true;
      }
      return (contact.assignedTo || '').trim() === currentUserName;
    });

    const alerts = scopedContacts.flatMap((contact) => {
      const relatedDeal = deals.find(
        (deal) => deal.company === contact.company && deal.contactName === contact.name,
      );

      if (!canSeeTeamAlerts && (contact.assignedTo || '').trim() !== currentUserName) {
        return [];
      }

      const referenceTime = getReferenceTime(
        (relatedDeal as (typeof relatedDeal & { updatedAt?: string }) | undefined)?.updatedAt,
        relatedDeal?.referredAt,
        contact.updatedAt,
        contact.lastContacted,
        contact.createdAt,
      );
      const daysOld = getDaysOld(referenceTime);
      if (daysOld < STALE_ALERT_DAYS) {
        return [];
      }

      if (relatedDeal && STALE_PIPELINE_STAGES.has(relatedDeal.stage)) {
        const owner = (contact.assignedTo || 'Unassigned').trim() || 'Unassigned';
        return [{
          id: `deal-${relatedDeal.id}`,
          owner,
          action: canSeeTeamAlerts
            ? `${contact.name} is stuck in ${relatedDeal.stage} for ${formatAge(daysOld)}`
            : `${contact.name} is stuck in ${relatedDeal.stage} on your pipeline for ${formatAge(daysOld)}`,
          age: daysOld,
          meta: owner === 'Unassigned' ? 'Unassigned owner' : `Owner: ${owner}`,
        }];
      }

      const owner = (contact.assignedTo || 'Unassigned').trim() || 'Unassigned';
      return [{
        id: `lead-${contact.id}`,
        owner,
        action: canSeeTeamAlerts
          ? `${contact.name} has been untouched for ${formatAge(daysOld)}`
          : `${contact.name} has been untouched in your leads for ${formatAge(daysOld)}`,
        age: daysOld,
        meta: owner === 'Unassigned' ? 'Pending lead' : `Owner: ${owner}`,
      }];
    });

    return alerts
      .sort((a, b) => b.age - a.age)
      .slice(0, 8);
  }, [contacts, deals, canSeeTeamAlerts, currentUserName]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingLead(true);
    setActionError('');

    const lead = {
      ...(newLead as Contact),
      lastContacted: new Date().toISOString().split('T')[0],
    };

    try {
      await onAddLead(lead);
      setShowAddModal(false);
      setNewLead({ name: '', company: '', email: '', phone: '', address: '', leadSource: 'Direct', status: 'Pending', assignedTo: '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save lead';
      setActionError(message);
    } finally {
      setSubmittingLead(false);
    }
  };

  const getOwnerOptions = (assignedTo?: string) => {
    if (isSalesUser) {
      return currentUserName ? [currentUserName] : [];
    }
    return salesUserNames;
  };

  const addLeadOwnerOptions = useMemo(
    () => {
      if (isSalesUser) {
        return currentUserName ? ['', currentUserName] : [''];
      }
      return ['', ...salesUserNames];
    },
    [isSalesUser, currentUserName, salesUserNames],
  );

  const getSourceIcon = (source: LeadSource) => {
    switch(source) {
      case 'Meta': 
        return <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>;
      case 'WhatsApp':
        return <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.653a11.883 11.883 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>;
      default:
        return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
    }
  };

  const getSourceColor = (source: LeadSource) => {
    switch(source) {
      case 'Meta': return 'bg-blue-100 text-blue-600';
      case 'WhatsApp': return 'bg-emerald-100 text-emerald-600';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-xl font-black text-slate-800 tracking-tight uppercase">Lead Sources</h3>
          <p className="text-xs text-slate-400 font-medium">Filter and manage leads across all communication channels</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications((prev) => !prev)}
              className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {staleAlerts.length > 0 && (
                <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-rose-500" />
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 top-16 z-20 w-[min(22rem,calc(100vw-2rem))] rounded-[2rem] border border-slate-200 bg-white p-5 shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Notifications</p>
                    <p className="mt-1 text-sm font-bold text-slate-700">Stale lead alerts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="space-y-3">
                  {staleAlerts.length > 0 ? staleAlerts.map((item) => (
                    <div key={item.id} className="flex gap-3 rounded-2xl border border-rose-100 bg-rose-50/60 px-4 py-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[10px] font-black text-slate-400 shadow-sm">
                        {(item.owner[0] || '!').toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-800">{item.action}</p>
                        <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-rose-500">{item.meta}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-6 text-sm text-slate-500">
                      No stale untouched leads right now.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          {ACTIVE_LEAD_SOURCES.map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeFilter === f 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center gap-2"
          >
            <span className="text-lg">+</span> Add Lead
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {filteredLeads.length > 0 ? (
          filteredLeads.map(lead => (
            <div key={lead.id} className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm hover:border-indigo-400 hover:shadow-xl hover:shadow-slate-200/50 transition-all group flex flex-col md:flex-row gap-5 sm:gap-6">
              <div className={`flex-shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${getSourceColor(lead.leadSource)}`}>
                {getSourceIcon(lead.leadSource)}
              </div>
              <div className="flex-1">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <h4 className="font-black text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">{lead.name}</h4>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">
                      {lead.company}
                    </p>
                  </div>
                  <div className="md:text-right">
                     <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest block mb-1">{lead.lastContacted}</span>
                     <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1 rounded-full">
                        <span className="text-[9px] font-black text-slate-400 uppercase">Owner:</span>
                        <select 
                          value={
                            isSalesUser
                              ? ((lead.assignedTo || '').trim() === currentUserName ? currentUserName : '')
                              : (salesUserNames.includes(lead.assignedTo || '') ? lead.assignedTo || '' : '')
                          }
                          onChange={async (e) => {
                            try {
                              setActionError('');
                              await onAssignLead(lead.id, e.target.value);
                            } catch (error) {
                              const message = error instanceof Error ? error.message : 'Failed to assign lead';
                              setActionError(message);
                            }
                          }}
                          className="text-[10px] font-black text-indigo-600 bg-transparent border-none focus:ring-0 p-0 cursor-pointer"
                        >
                          <option value="">Unassigned</option>
                          {getOwnerOptions(lead.assignedTo).map((owner) => (
                            owner ? <option key={owner} value={owner}>{owner}</option> : null
                          ))}
                        </select>
                     </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Name</p>
                    <p className="mt-2 text-sm font-bold text-slate-800">{lead.name || 'Not provided'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Phone No</p>
                    <p className="mt-2 text-sm font-bold text-slate-800">{lead.phone || 'Not provided'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email ID</p>
                    <p className="mt-2 text-sm font-bold text-slate-800 break-all">{lead.email || 'Not provided'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Source</p>
                    <p className="mt-2 text-sm font-bold text-slate-800">{lead.leadSource || 'Not provided'}</p>
                  </div>
                </div>
                {lead.lastMessage && (
                  <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm text-slate-600 italic leading-relaxed relative">
                    <svg className="w-8 h-8 text-slate-200 absolute -top-2 -left-2 opacity-50" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21L14.017 18C14.017 16.8954 14.9124 16 16.017 16H19.017C20.1216 16 21.017 16.8954 21.017 18V21C21.017 22.1046 20.1216 23 19.017 23H16.017C14.9124 23 14.017 22.1046 14.017 21ZM14.017 21V18M21.017 21V18M5.017 21L5.017 18C5.017 16.8954 5.91243 16 7.017 16H10.017C11.1216 16 12.017 16.8954 12.017 18V21C12.017 22.1046 11.1216 23 10.017 23H7.017C5.91243 23 5.017 22.1046 5.017 21ZM5.017 21V18M12.017 21V18"/></svg>
                    "{lead.lastMessage}"
                  </div>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
                  <div className="flex -space-x-2">
                     <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-900 flex items-center justify-center text-[10px] text-white font-black">AI</div>
                  </div>
                  <div className="h-4 w-px bg-slate-200"></div>
                  <button className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 transition-colors">Start Chat</button>
                  <button
                    type="button"
                    disabled={dealAction === `${lead.id}:pending`}
                    onClick={async () => {
                      try {
                        setActionError('');
                        setDealAction(`${lead.id}:pending`);
                        await onCreateDeal(lead, 'Lead');
                      } catch (error) {
                        const message = error instanceof Error ? error.message : 'Failed to send lead to pipeline';
                        setActionError(message);
                      } finally {
                        setDealAction('');
                      }
                    }}
                    className="rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-amber-700 transition-all hover:border-amber-300 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {dealAction === `${lead.id}:pending` ? 'Sending...' : 'Pending'}
                  </button>
                  <button
                    type="button"
                    disabled={dealAction === `${lead.id}:qualified`}
                    onClick={async () => {
                      try {
                        setActionError('');
                        setDealAction(`${lead.id}:qualified`);
                        await onCreateDeal(lead, 'Qualified');
                      } catch (error) {
                        const message = error instanceof Error ? error.message : 'Failed to qualify lead';
                        setActionError(message);
                      } finally {
                        setDealAction('');
                      }
                    }}
                    className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-emerald-700 transition-all hover:border-emerald-300 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {dealAction === `${lead.id}:qualified` ? 'Sending...' : 'Qualified'}
                  </button>
                  <button
                    type="button"
                    disabled={dealAction === `${lead.id}:not-interested`}
                    onClick={async () => {
                      try {
                        setActionError('');
                        setDealAction(`${lead.id}:not-interested`);
                        await onCreateDeal(lead, 'Not Interested');
                      } catch (error) {
                        const message = error instanceof Error ? error.message : 'Failed to move lead to not interested';
                        setActionError(message);
                      } finally {
                        setDealAction('');
                      }
                    }}
                    className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-rose-700 transition-all hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {dealAction === `${lead.id}:not-interested` ? 'Sending...' : 'Not Interested'}
                  </button>
                  <button className="sm:ml-auto text-slate-300 hover:text-slate-600">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white p-20 rounded-3xl border border-dashed border-slate-200 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <p className="text-slate-400 font-bold">No leads found for this source category.</p>
          </div>
        )}
      </div>

      {actionError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl px-6 py-4">
          <p className="text-xs font-black uppercase tracking-widest text-rose-600">{actionError}</p>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-[2rem] w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-slate-100">
              <div className="p-5 sm:p-6 lg:p-8 border-b border-slate-100 flex justify-between items-center gap-4 bg-indigo-600 text-white">
                 <div>
                    <h3 className="text-2xl font-black tracking-tight uppercase">New Lead Entry</h3>
                    <p className="text-indigo-100 text-xs font-medium">Add a prospect manually to the CRM</p>
                 </div>
                 <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                 </button>
              </div>
              <form onSubmit={handleAddSubmit} className="p-5 sm:p-6 lg:p-8 space-y-6">
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Name</label>
                       <input 
                         required
                         type="text" 
                         value={newLead.name}
                         onChange={(e) => setNewLead({...newLead, name: e.target.value})}
                         className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                         placeholder="Lead Name"
                       />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Company</label>
                       <input 
                         required
                         type="text" 
                         value={newLead.company}
                         onChange={(e) => setNewLead({...newLead, company: e.target.value})}
                         className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                         placeholder="Entity Name"
                       />
                    </div>
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Phone No</label>
                    <input
                      type="text"
                      value={newLead.phone}
                      onChange={(e) => setNewLead({...newLead, phone: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      placeholder="+91 98765 43210"
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email Address</label>
                    <input 
                      required
                      type="email" 
                      value={newLead.email}
                      onChange={(e) => setNewLead({...newLead, email: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      placeholder="client@company.com"
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Company Address</label>
                    <textarea
                      value={newLead.address}
                      onChange={(e) => setNewLead({...newLead, address: e.target.value})}
                      rows={3}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                      placeholder="Sector 91, Mohali, Punjab"
                    />
                 </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Source</label>
                       <select 
                         value={newLead.leadSource}
                         onChange={(e) => setNewLead({...newLead, leadSource: e.target.value as LeadSource})}
                         className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                       >
                          {LEAD_SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                       </select>
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Assign To</label>
                       <select 
                         value={newLead.assignedTo}
                         onChange={(e) => setNewLead({...newLead, assignedTo: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                       >
                          {addLeadOwnerOptions.length === 0 ? (
                            <option value="">No sales users found</option>
                          ) : (
                            <>
                              {addLeadOwnerOptions.map((owner, index) => (
                                <option key={`${owner || 'unassigned'}-${index}`} value={owner}>
                                  {owner || 'Unassigned'}
                                </option>
                              ))}
                            </>
                          )}
                       </select>
                    </div>
                 </div>
                 {actionError && (
                   <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                     <p className="text-xs font-black uppercase tracking-widest text-rose-600">{actionError}</p>
                   </div>
                 )}
                 <div className="pt-4 flex flex-col-reverse sm:flex-row gap-4">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-4 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                    <button type="submit" disabled={submittingLead} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95 disabled:opacity-60">{submittingLead ? 'Saving...' : 'Save Lead'}</button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};
