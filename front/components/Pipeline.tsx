
import React, { useEffect, useState } from 'react';
import { Contact, Deal, DealStage, Demo, DocType, Invoice } from '../types';
import { STAGES } from '../constants';
import { getDealInsight } from '../services/geminiService';
import { fetchInvoices } from '../services/invoiceService';
import { DocumentModal } from './DocumentModal';
import { ScheduleDemoModal } from './ScheduleDemoModal';

interface PipelineProps {
  deals: Deal[];
  contacts: Contact[];
  demos: Demo[];
  onMoveDeal: (dealId: string, newStage: DealStage) => void;
  onUpdateDeal: (dealId: string, updates: Partial<Omit<Deal, 'id'>> & { stage?: DealStage }) => Promise<Deal>;
  onUpdateContact: (contactId: string, updates: Partial<Contact>) => Promise<Contact>;
  onCreateDemo: (payload: Omit<Demo, 'id'>) => Promise<void>;
  onScheduleGoogleDemo?: (payload: Omit<Demo, 'id'>) => Promise<{ demo?: Demo; meetLink?: string; calendarHtmlLink?: string; authUrl?: string }>;
  onSyncGoogleDemo?: (demoId: string) => Promise<{ demo?: Demo; calendarHtmlLink?: string; meetLink?: string; authUrl?: string }>;
  onDocumentSaved?: (deal: Deal) => void;
  onOpenInvoice?: (deal: Deal) => void;
}

export const Pipeline: React.FC<PipelineProps> = ({ deals, contacts, demos, onMoveDeal, onUpdateDeal, onUpdateContact, onCreateDemo, onScheduleGoogleDemo, onSyncGoogleDemo, onDocumentSaved, onOpenInvoice }) => {
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [docConfig, setDocConfig] = useState<{ deal: Deal, type: DocType, autoPrint?: boolean } | null>(null);
  const [insight, setInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [activeStage, setActiveStage] = useState<DealStage>(STAGES[0]);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoSeed, setDemoSeed] = useState<Partial<Omit<Demo, 'id'>>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [noteEditing, setNoteEditing] = useState<Record<string, boolean>>({});
  const [noteSaving, setNoteSaving] = useState<Record<string, boolean>>({});
  const [noteErrors, setNoteErrors] = useState<Record<string, string>>({});
  const [projectDrafts, setProjectDrafts] = useState<Record<string, string>>({});
  const [projectSaving, setProjectSaving] = useState<Record<string, boolean>>({});
  const [projectErrors, setProjectErrors] = useState<Record<string, string>>({});
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const noteStages = new Set<DealStage>([
    'Lead',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Closed Won',
    'Closed Lost',
    'Not Interested',
  ]);
  const proposalStages = new Set<DealStage>(['Proposal', 'Negotiation', 'Closed Won']);
  const agreementStages = new Set<DealStage>(['Negotiation', 'Closed Won']);
  const postNegotiationStages = new Set<DealStage>(['Negotiation', 'Closed Won', 'Closed Lost', 'Not Interested']);
  const terminalStages = new Set<DealStage>(['Closed Lost', 'Not Interested']);

  useEffect(() => {
    const loadInvoices = async () => {
      try {
        const data = await fetchInvoices();
        setInvoices(data);
      } catch (error) {
        console.error('Failed to load invoices for pipeline:', error);
      }
    };

    void loadInvoices();
  }, []);

  const getStageLabel = (stage: DealStage) => {
    if (stage === 'Lead') return 'Contact Later';
    return stage;
  };

  const getStageDeals = (stage: DealStage) => deals.filter((deal) => deal.stage === stage);
  const getContactForDeal = (deal: Deal) =>
    contacts.find((contact) => contact.company === deal.company && contact.name === deal.contactName);
  const getDemoForDeal = (deal: Deal) => {
    const contact = getContactForDeal(deal);
    const clientName = contact?.name || deal.contactName;
    const matches = demos.filter(
      (demo) =>
        demo.companyName === deal.company &&
        demo.clientName === clientName,
    );
    if (!matches.length) return null;
    return matches.sort((a, b) => (a.demoDate < b.demoDate ? 1 : -1))[0];
  };
  const getInvoiceForDeal = (deal: Deal) =>
    invoices.find((invoice) => invoice.externalDealId === deal.id) || null;
  const getRenderStage = (deal: Deal, invoice?: Invoice | null): DealStage => {
    if (!terminalStages.has(deal.stage)) return deal.stage;
    if (deal.terminalSourceStage) return deal.terminalSourceStage;
    if (invoice || deal.agreementDocument || deal.agreementPdf) return 'Negotiation';
    if (deal.proposalDocument || deal.proposalPdf) return 'Proposal';
    return 'Qualified';
  };
  const formatDisplayDate = (value?: string) => {
    if (!value) return 'Not recorded';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('en-GB');
  };
  const formatTime12h = (value?: string) => {
    if (!value) return 'TBD';
    const [hour, minute] = value.split(':').map((part) => Number(part));
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const hour12 = ((hour + 11) % 12) + 1;
    return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
  };
  const isToday = (value?: string) => {
    if (!value) return false;
    const today = new Date().toISOString().split('T')[0];
    return value === today;
  };

  const fetchInsight = async (deal: Deal) => {
    setSelectedDeal(deal);
    setLoadingInsight(true);
    setInsight('Generating smart insights...');
    const result = await getDealInsight(deal);
    setInsight(result || 'No insights available.');
    setLoadingInsight(false);
  };

  const handleNextStage = (e: React.MouseEvent, deal: Deal) => {
    e.stopPropagation();
    const currentIndex = STAGES.indexOf(deal.stage);
    if (currentIndex < STAGES.length - 1) {
      onMoveDeal(deal.id, STAGES[currentIndex + 1]);
    }
  };

  const scheduleDemoFromDeal = (e: React.MouseEvent, deal: Deal) => {
    e.stopPropagation();
    const contact = getContactForDeal(deal);
    setDemoSeed({
      clientName: contact?.name || deal.contactName || '',
      companyName: deal.company,
      phone: contact?.phone || '',
      email: contact?.email || '',
      productDemoed: deal.title,
      salesPerson: contact?.assignedTo || '',
      demoDate: new Date().toISOString().split('T')[0],
      demoMode: 'Online',
      demoDuration: '45 mins',
      requirementNotes: contact?.lastMessage || '',
    });
    setShowDemoModal(true);
  };

  const startNoteEdit = (e: React.MouseEvent, deal: Deal) => {
    e.stopPropagation();
    setNoteEditing((prev) => ({ ...prev, [deal.id]: true }));
    setNoteDrafts((prev) => ({ ...prev, [deal.id]: deal.note || '' }));
    setNoteErrors((prev) => ({ ...prev, [deal.id]: '' }));
  };

  const cancelNoteEdit = (e: React.MouseEvent, dealId: string) => {
    e.stopPropagation();
    setNoteEditing((prev) => ({ ...prev, [dealId]: false }));
    setNoteDrafts((prev) => ({ ...prev, [dealId]: '' }));
    setNoteErrors((prev) => ({ ...prev, [dealId]: '' }));
  };

  const saveNote = async (e: React.MouseEvent, deal: Deal) => {
    e.stopPropagation();
    const nextNote = (noteDrafts[deal.id] ?? '').trim();
    setNoteSaving((prev) => ({ ...prev, [deal.id]: true }));
    setNoteErrors((prev) => ({ ...prev, [deal.id]: '' }));
    try {
      await onUpdateDeal(deal.id, { note: nextNote });
      setNoteEditing((prev) => ({ ...prev, [deal.id]: false }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save note';
      setNoteErrors((prev) => ({ ...prev, [deal.id]: message }));
    } finally {
      setNoteSaving((prev) => ({ ...prev, [deal.id]: false }));
    }
  };

  const removeNote = async (e: React.MouseEvent, deal: Deal) => {
    e.stopPropagation();
    setNoteSaving((prev) => ({ ...prev, [deal.id]: true }));
    setNoteErrors((prev) => ({ ...prev, [deal.id]: '' }));
    try {
      await onUpdateDeal(deal.id, { note: '' });
      setNoteEditing((prev) => ({ ...prev, [deal.id]: false }));
      setNoteDrafts((prev) => ({ ...prev, [deal.id]: '' }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove note';
      setNoteErrors((prev) => ({ ...prev, [deal.id]: message }));
    } finally {
      setNoteSaving((prev) => ({ ...prev, [deal.id]: false }));
    }
  };

  const saveProjectName = async (deal: Deal, contact?: Contact) => {
    if (!contact) return;
    const nextProjectName = (projectDrafts[deal.id] ?? contact.projectName ?? '').trim();
    setProjectSaving((prev) => ({ ...prev, [deal.id]: true }));
    setProjectErrors((prev) => ({ ...prev, [deal.id]: '' }));
    try {
      await onUpdateContact(contact.id, { projectName: nextProjectName });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save project name';
      setProjectErrors((prev) => ({ ...prev, [deal.id]: message }));
    } finally {
      setProjectSaving((prev) => ({ ...prev, [deal.id]: false }));
    }
  };

  const isProjectDirty = (deal: Deal, contact?: Contact) =>
    (projectDrafts[deal.id] ?? contact?.projectName ?? '').trim() !== (contact?.projectName ?? '').trim();

  const openDocument = (e: React.MouseEvent, deal: Deal, type: DocType) => {
    e.stopPropagation();
    setDocConfig({ deal, type });
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7 gap-4">
        {STAGES.map((stage) => (
          <div key={stage} className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">{getStageLabel(stage)}</p>
              <h3 className="mt-4 text-3xl font-black tracking-tight text-slate-900">{getStageDeals(stage).length}</h3>
              <p className="mt-1 text-xs font-medium text-slate-400">Leads in this stage</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[2.5rem] border border-slate-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap gap-3">
          {STAGES.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setActiveStage(stage)}
              className={`rounded-2xl px-5 py-3 text-xs font-black uppercase tracking-[0.2em] transition-all ${
                activeStage === stage
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {getStageLabel(stage)}
            </button>
          ))}
        </div>

        <div className="pr-1">
          {STAGES.filter((stage) => stage === activeStage).map(stage => (
            <div key={stage} className="bg-slate-100/40 rounded-3xl border border-slate-200/60 p-3 sm:p-4">
              <div className="mb-5 flex items-center justify-between gap-3 px-1 sm:px-3">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">{getStageLabel(stage)}</h3>
                <span className="bg-white text-slate-900 px-3 py-1 rounded-full text-[10px] font-black shadow-sm border border-slate-100">
                  {getStageDeals(stage).length}
                </span>
              </div>

              <div className="space-y-3">
                {getStageDeals(stage).map(deal => {
                  const isLastStage = STAGES.indexOf(deal.stage) === STAGES.length - 1;
                  const contact = getContactForDeal(deal);
                  const invoice = getInvoiceForDeal(deal);
                  const renderStage = getRenderStage(deal, invoice);
                  const scheduledDemoForRenderStage = renderStage === 'Qualified' ? getDemoForDeal(deal) : null;
                  const showProposalButton = proposalStages.has(renderStage);
                  const showAgreementButton = agreementStages.has(renderStage);
                  const showInvoiceButton = Boolean(onOpenInvoice && postNegotiationStages.has(renderStage));
                  const showAdvancePaidButton = Boolean(invoice?.advancePaymentStatus === 'paid' && showInvoiceButton);
                  
                  return (
                    <div 
                      key={deal.id}
                      className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:shadow-slate-200/40 transition-all cursor-pointer group relative hover:-translate-y-1"
                      onClick={() => fetchInsight(deal)}
                    >
                      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">{deal.title}</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">{deal.company}</p>
                        </div>
                        <div className="flex flex-wrap items-start gap-2">
                          {showAdvancePaidButton && (
                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-left text-[9px] font-black uppercase tracking-widest text-emerald-700">
                              Advance Paid
                            </div>
                          )}
                          {showInvoiceButton && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInvoice(deal);
                              }}
                              className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-left text-[9px] font-black uppercase tracking-widest text-amber-700 transition-all hover:bg-amber-500 hover:text-white"
                              title="Open invoice command center"
                            >
                              Invoice
                            </button>
                          )}
                          <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-1.5 text-right">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Logged On</p>
                            <p className="mt-1 text-xs font-black text-slate-800">{formatDisplayDate(deal.referredAt)}</p>
                          </div>
                        </div>
                      </div>

                      {contact && (
                        <div className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
                          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Name</p>
                            <p className="mt-1 text-xs font-bold text-slate-800">{contact.name}</p>
                          </div>
                          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Phone No</p>
                            <p className="mt-1 text-xs font-bold text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis">{contact.phone || 'Not provided'}</p>
                          </div>
                          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Email ID</p>
                            <p className="mt-1 text-xs font-bold text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis">{contact.email}</p>
                          </div>
                          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Source</p>
                            <p className="mt-1 text-xs font-bold text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis">{contact.leadSource}</p>
                          </div>
                        </div>
                      )}

                      <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-3">
                        <div>
                          {noteStages.has(deal.stage) ? (
                            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Note</p>
                                {!noteEditing[deal.id] && (
                                  <div className="flex items-center gap-2">
                                    {deal.note?.trim() ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={(e) => startNoteEdit(e, deal)}
                                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[9px] font-black uppercase tracking-widest text-slate-500 hover:border-indigo-200 hover:text-indigo-600 transition-colors"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => removeNote(e, deal)}
                                          disabled={noteSaving[deal.id]}
                                          className="rounded-lg border border-rose-100 bg-rose-50 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-rose-500 hover:bg-rose-600 hover:text-white transition-colors disabled:opacity-60"
                                        >
                                          {noteSaving[deal.id] ? 'Removing...' : 'Remove'}
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => startNoteEdit(e, deal)}
                                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-indigo-600 hover:bg-indigo-600 hover:text-white transition-colors"
                                      >
                                        Add Note
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {noteEditing[deal.id] ? (
                                <div className="mt-2 space-y-2">
                                  <textarea
                                    value={noteDrafts[deal.id] ?? ''}
                                    onChange={(event) => setNoteDrafts((prev) => ({ ...prev, [deal.id]: event.target.value }))}
                                    onClick={(event) => event.stopPropagation()}
                                    className="w-full resize-none rounded-xl border border-slate-200 bg-white p-2 text-xs font-semibold text-slate-700 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                    rows={2}
                                    placeholder="Add a quick note about this lead..."
                                  />
                                  {noteErrors[deal.id] && (
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-rose-500">{noteErrors[deal.id]}</p>
                                  )}
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={(e) => cancelNoteEdit(e, deal.id)}
                                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-slate-500 hover:border-slate-300 hover:text-slate-700 transition-colors"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => saveNote(e, deal)}
                                      disabled={noteSaving[deal.id]}
                                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
                                    >
                                      {noteSaving[deal.id] ? 'Saving...' : 'Save Note'}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-1 text-[11px] font-semibold text-slate-600 whitespace-pre-line line-clamp-2">
                                  {deal.note?.trim() || 'No note added yet.'}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="hidden md:block" />
                          )}
                        </div>
                        <div className="flex flex-col items-start gap-3 lg:items-end lg:justify-between">
                          <select 
                            value={deal.stage}
                            onChange={(e) => onMoveDeal(deal.id, e.target.value as DealStage)}
                            className="text-[10px] font-black uppercase tracking-widest bg-transparent border-none p-0 focus:ring-0 cursor-pointer text-slate-400 hover:text-slate-600 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {STAGES.map(s => <option key={s} value={s}>{getStageLabel(s)}</option>)}
                          </select>

                          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                            {showProposalButton && (
                              <button
                                type="button"
                                onClick={(e) => openDocument(e, deal, 'Proposal')}
                                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${
                                  deal.proposalPdf
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-600 hover:text-white'
                                    : 'bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-600 hover:text-white'
                                }`}
                                title="Open proposal"
                              >
                                Proposal
                              </button>
                            )}
                            {showAgreementButton && (
                              <button
                                type="button"
                                onClick={(e) => openDocument(e, deal, 'Agreement')}
                                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${
                                  deal.agreementPdf
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-600 hover:text-white'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-900 hover:text-white'
                                }`}
                                title="Open agreement"
                              >
                                Agreement
                              </button>
                            )}
                            {renderStage === 'Qualified' && !scheduledDemoForRenderStage && (
                              <button
                                onClick={(e) => scheduleDemoFromDeal(e, deal)}
                                className="px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all"
                                title="Schedule demo"
                              >
                                Schedule Demo
                              </button>
                            )}
                            {renderStage === 'Qualified' && scheduledDemoForRenderStage && (
                              <>
                                <div
                                  className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                    isToday(scheduledDemoForRenderStage.demoDate)
                                      ? 'bg-rose-50 text-rose-600 border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  Demo: {scheduledDemoForRenderStage.demoDate} {formatTime12h(scheduledDemoForRenderStage.demoTime)}
                                </div>
                                {!scheduledDemoForRenderStage.meetingLink && onSyncGoogleDemo && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void onSyncGoogleDemo(scheduledDemoForRenderStage.id);
                                    }}
                                    className="px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-600 hover:text-white transition-all"
                                    title="Sync Google Calendar event"
                                  >
                                    Sync Google
                                  </button>
                                )}
                              </>
                            )}
                            {!isLastStage && (
                              <button 
                                onClick={(e) => handleNextStage(e, deal)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg shadow-indigo-100 active:scale-95 group/btn"
                                title={`Move to ${getStageLabel(STAGES[STAGES.indexOf(deal.stage) + 1])}`}
                              >
                                Advance
                                <svg className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          </div>
      </div>

      {docConfig && (
        <DocumentModal 
          deal={docConfig.deal} 
          initialTab={docConfig.type}
          autoPrint={docConfig.autoPrint}
          onDocumentSaved={(_, savedDeal) => onDocumentSaved?.(savedDeal)}
          onClose={() => setDocConfig(null)} 
        />
      )}

      <ScheduleDemoModal
        open={showDemoModal}
        initialValue={demoSeed}
        onClose={() => setShowDemoModal(false)}
        onSubmit={onCreateDemo}
        onScheduleWithGoogle={onScheduleGoogleDemo}
      />

      {selectedDeal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-slate-100">
            <div className="p-5 sm:p-6 lg:p-8 border-b border-slate-100 flex justify-between items-center gap-4 bg-indigo-600 text-white">
              <div>
                <h3 className="text-2xl font-black tracking-tight uppercase">{selectedDeal.title}</h3>
                <p className="text-indigo-100 text-xs font-medium uppercase tracking-widest">{selectedDeal.company}</p>
              </div>
              <button 
                onClick={() => setSelectedDeal(null)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5 sm:p-6 lg:p-8">
              <div className="flex items-center gap-3 mb-6">
                <span className="bg-indigo-600 text-white p-2.5 rounded-2xl shadow-lg shadow-indigo-100">
                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </span>
                <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">AI Deal Intelligence</h4>
              </div>
              <div className={`p-6 rounded-3xl bg-slate-50 border border-slate-100 text-sm text-slate-700 leading-relaxed min-h-[120px] shadow-inner ${loadingInsight ? 'animate-pulse' : ''}`}>
                {insight}
              </div>
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Contact</p>
                  <p className="text-sm font-bold text-slate-800">{selectedDeal.contactName}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Date</p>
                  <p className="text-sm font-bold text-slate-800">{selectedDeal.expectedClose}</p>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={() => setSelectedDeal(null)}
                className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95"
              >
                Close Insights
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
