import React, { useEffect, useMemo, useState } from 'react';
import { Deal, Contact, Invoice, InvoiceStatus, PaymentStatus } from '../types';
import { OUR_BUSINESS_DETAILS } from '../constants';
import { ManualInvoiceGenerator } from './ManualInvoiceGenerator';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from './ConfirmDialog';
import {
  deleteInvoice as deleteInvoiceApi,
  fetchInvoices,
  updateInvoiceStatus as updateInvoiceStatusApi,
} from '../services/invoiceService';

interface BillingViewProps {
  deals: Deal[];
  contacts: Contact[];
  onDeleteDeal?: (dealId: string) => Promise<void>;
  initialMode?: 'deal-list' | 'manual';
  invoiceSeed?: { deal: Deal; contact?: Contact | null } | null;
  onExitManualInvoice?: () => void;
}

type ManualInvoiceSeed = {
  deal: Deal;
  contact?: Contact | null;
  invoice?: Invoice | null;
  autoOpenPreview?: boolean;
  autoDownload?: boolean;
} | null;

const BILLING_VIEW_MODE_KEY = 'dpvision_billing_view_mode';

type BillingQueueRow =
  | {
      key: string;
      kind: 'deal';
      deal: Deal;
      invoice?: Invoice;
      contact: Contact | null;
    }
  | {
      key: string;
      kind: 'manual-invoice';
      deal: Deal;
      invoice: Invoice;
      contact: Contact | null;
    };

export const BillingView: React.FC<BillingViewProps> = ({
  deals,
  contacts,
  onDeleteDeal,
  initialMode = 'deal-list',
  invoiceSeed = null,
  onExitManualInvoice,
}) => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'deal-list' | 'manual'>(() => {
    const savedMode = localStorage.getItem(BILLING_VIEW_MODE_KEY);
    return savedMode === 'manual' ? 'manual' : initialMode;
  });
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(true);
  const [manualSeed, setManualSeed] = useState<ManualInvoiceSeed>(invoiceSeed);
  const [deletingDealId, setDeletingDealId] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<BillingQueueRow | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const canDelete = user?.role === 'Super Admin';

  const loadInvoices = async () => {
    setLoadingInvoices(true);
    setErrorMessage('');
    try {
      const data = await fetchInvoices();
      setInvoices(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load invoices';
      setErrorMessage(message);
    } finally {
      setLoadingInvoices(false);
    }
  };

  useEffect(() => {
    void loadInvoices();
  }, []);

  useEffect(() => {
    if (invoiceSeed) {
      setManualSeed(invoiceSeed);
      setViewMode('manual');
      return;
    }

    if (initialMode === 'manual') {
      setViewMode('manual');
      return;
    }

    setManualSeed(null);
  }, [initialMode, invoiceSeed]);

  useEffect(() => {
    localStorage.setItem(BILLING_VIEW_MODE_KEY, viewMode);
  }, [viewMode]);

  const totalInvoiced = useMemo(
    () => invoices.reduce((acc, invoice) => acc + invoice.amount, 0),
    [invoices],
  );

  const paidAmount = useMemo(
    () => invoices
      .filter((invoice) => invoice.status === 'paid')
      .reduce((acc, invoice) => acc + invoice.amount, 0),
    [invoices],
  );

  const outstanding = Math.max(totalInvoiced - paidAmount, 0);

  const invoiceByExternalDealId = useMemo(() => {
    const map = new Map<string, Invoice>();
    for (const invoice of invoices) {
      if (invoice.externalDealId && !map.has(invoice.externalDealId)) {
        map.set(invoice.externalDealId, invoice);
      }
    }
    return map;
  }, [invoices]);

  const getInvoiceBreakdown = (invoice?: Invoice) => {
    const projectPrice = invoice?.lineItems?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const totalValue = invoice?.amount || 0;
    const advancePaid = invoice?.paidAmount || 0;
    const gstAmount = Math.max(totalValue - projectPrice, 0);
    const remaining = Math.max(totalValue - advancePaid, 0);

    return {
      projectPrice,
      gstAmount,
      totalValue,
      advancePaid,
      remaining,
    };
  };

  const getPaymentSelectClass = (status: PaymentStatus) =>
    status === 'paid'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-amber-200 bg-amber-50 text-amber-700';

  const getContactForDeal = (deal: Deal) =>
    contacts.find((item) => item.company === deal.company && item.name === deal.contactName) ||
    contacts.find((item) => item.company === deal.company) ||
    null;

  const openInvoiceEditor = (
    deal: Deal,
    invoice?: Invoice | null,
    autoOpenPreview = false,
    autoDownload = false,
  ) => {
    setManualSeed({
      deal,
      contact: getContactForDeal(deal),
      invoice: invoice || null,
      autoOpenPreview,
      autoDownload,
    });
    setViewMode('manual');
  };

  const handleStatusChange = async (
    invoiceId: string,
    payload: {
      status?: InvoiceStatus;
      advancePaymentStatus?: PaymentStatus;
      remainingPaymentStatus?: PaymentStatus;
    },
  ) => {
    try {
      const updated = await updateInvoiceStatusApi(invoiceId, payload);
      setInvoices((prev) => prev.map((invoice) => (invoice._id === invoiceId ? updated : invoice)));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update invoice status';
      setErrorMessage(message);
    }
  };

  const handleDeleteDeal = async () => {
    if (!deleteTarget) return;
    setDeletingDealId(deleteTarget.key);
    setErrorMessage('');
    try {
      if (deleteTarget.kind === 'manual-invoice') {
        await deleteInvoiceApi(deleteTarget.invoice._id);
        setInvoices((prev) => prev.filter((invoice) => invoice._id !== deleteTarget.invoice._id));
      } else if (onDeleteDeal) {
        await onDeleteDeal(deleteTarget.deal.id);
      }
      setDeleteTarget(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete lead';
      setErrorMessage(message);
    } finally {
      setDeletingDealId('');
    }
  };

  const shareViaWhatsApp = (row: BillingQueueRow) => {
    const title = row.invoice?.title || row.deal.title;
    const company = row.invoice?.company || row.deal.company;
    const amount = row.invoice?.amount || row.deal.value;
    const text = encodeURIComponent(
      `Invoice Notification: ${OUR_BUSINESS_DETAILS.name}\n\nClient: ${company}\nProject: ${title}\nAmount: Rs ${amount.toLocaleString('en-IN')}\n\nPlease check your email for the official tax invoice document.`,
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const shareViaEmail = (row: BillingQueueRow) => {
    const title = row.invoice?.title || row.deal.title;
    const company = row.invoice?.company || row.deal.company;
    const amount = row.invoice?.amount || row.deal.value;
    const subject = encodeURIComponent(`Tax Invoice - ${company} - ${title}`);
    const body = encodeURIComponent(
      `Dear ${company} Team,\n\nPlease find the details of your invoice for ${title}.\n\nInvoice Amount: Rs ${amount.toLocaleString('en-IN')}\n\nThe official document is attached or available for download in your client portal.\n\nRegards,\nAccounts Team\n${OUR_BUSINESS_DETAILS.name}`,
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const getSyntheticDealFromInvoice = (invoice: Invoice): Deal => ({
    id: invoice.externalDealId || `invoice:${invoice._id}`,
    title: invoice.title,
    company: invoice.company,
    value: invoice.amount,
    stage: 'Proposal',
    referredAt: invoice.issueDate || invoice.createdAt,
    contactName: invoice.company,
    probability: 100,
    expectedClose: invoice.dueDate || invoice.issueDate || invoice.createdAt,
    priority: 'Medium',
  });

  const queueRows = useMemo<BillingQueueRow[]>(() => {
    const dealRows: BillingQueueRow[] = deals.map((deal) => ({
      key: `deal:${deal.id}`,
      kind: 'deal',
      deal,
      invoice: invoiceByExternalDealId.get(deal.id),
      contact: getContactForDeal(deal),
    }));

    const standaloneInvoiceRows: BillingQueueRow[] = invoices
      .filter((invoice) => !dealRows.some((row) => row.invoice?._id === invoice._id))
      .map((invoice) => ({
        key: `invoice:${invoice._id}`,
        kind: 'manual-invoice',
        invoice,
        deal: getSyntheticDealFromInvoice(invoice),
        contact: contacts.find((item) => item.company === invoice.company) || null,
      }));

    return [...dealRows, ...standaloneInvoiceRows];
  }, [contacts, deals, invoices, invoiceByExternalDealId]);

  const filteredQueueRows = useMemo(() => {
    if (statusFilter === 'all') return queueRows;
    return queueRows.filter((row) => row.invoice?.status === statusFilter);
  }, [queueRows, statusFilter]);

  if (viewMode === 'manual') {
    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setViewMode('deal-list');
            onExitManualInvoice?.();
          }}
          className="flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-widest hover:translate-x-[-4px] transition-transform"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
          Back to Deal Queue
        </button>
        <ManualInvoiceGenerator
          initialData={manualSeed}
          onInvoiceGenerated={(invoice) => {
            setInvoices((prev) => {
              const existingIndex = prev.findIndex((item) => item._id === invoice._id);
              if (existingIndex >= 0) {
                return prev.map((item) => (item._id === invoice._id ? invoice : item));
              }
              return [invoice, ...prev];
            });
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Aggregate Value</p>
          <h3 className="text-3xl font-black text-slate-900">Rs {totalInvoiced.toLocaleString('en-IN')}</h3>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-emerald-500 uppercase">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M5 10l7-7m0 0l7 7m-7-7v18" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Healthy Pipeline
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Balance Outstanding</p>
          <h3 className="text-3xl font-black text-rose-500">Rs {outstanding.toLocaleString('en-IN')}</h3>
          <p className="mt-4 text-[10px] font-black text-slate-400 uppercase">Follow-up Recommended</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-[2rem] text-white col-span-1 md:col-span-2 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center overflow-hidden relative">
          <div className="relative z-10">
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-2">Corporate Profile</p>
            <h3 className="text-lg font-black tracking-tight">{OUR_BUSINESS_DETAILS.name}</h3>
            <div className="mt-3 flex flex-wrap gap-3 sm:gap-4 text-[10px] font-black uppercase text-slate-400">
              <span>GST: {OUR_BUSINESS_DETAILS.gstNumber}</span>
              <span>CIN: {OUR_BUSINESS_DETAILS.cin}</span>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-5 sm:px-6 lg:px-10 lg:py-8 border-b border-slate-100 flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center bg-slate-50/50">
          <div>
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Billing Queue</h3>
            <p className="text-xs text-slate-400 font-medium">Manage and distribute invoices to clients</p>
          </div>
          <div className="flex w-full gap-4 sm:w-auto">
            <button
              onClick={() => {
                setManualSeed(null);
                setViewMode('manual');
              }}
              className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-3"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
              Manual Invoice
            </button>
          </div>
        </div>

        {/* ── Status filter bar ── */}
        <div className="px-6 lg:px-10 py-3 border-b border-slate-100 flex items-center gap-2 flex-wrap bg-white">
          {(['all', 'pending', 'paid', 'overdue', 'cancelled'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                statusFilter === s
                  ? 'bg-[#005F6B] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-500 hover:border-[#005F6B] hover:text-[#005F6B]'
              }`}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              {s !== 'all' && (
                <span className="ml-1.5 opacity-70">
                  ({queueRows.filter((r) => r.invoice?.status === s).length})
                </span>
              )}
              {s === 'all' && <span className="ml-1.5 opacity-70">({queueRows.length})</span>}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto responsive-table">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/50 text-slate-400 text-[10px] uppercase font-black tracking-[0.2em]">
              <tr>
                <th className="px-10 py-6 border-b border-slate-100">Client / Project Entity</th>
                <th className="px-8 py-6 border-b border-slate-100">Tax Identity</th>
                <th className="px-8 py-6 border-b border-slate-100">Project Price</th>
                <th className="px-8 py-6 border-b border-slate-100">GST</th>
                <th className="px-8 py-6 border-b border-slate-100">Deal Worth</th>
                <th className="px-8 py-6 border-b border-slate-100">Advance Paid</th>
                <th className="px-8 py-6 border-b border-slate-100">Remaining</th>
                <th className="px-8 py-6 border-b border-slate-100">Invoice Status</th>
                <th className="px-8 py-6 border-b border-slate-100 text-right">Actions</th>
                <th className="px-8 py-6 border-b border-slate-100 text-center">Sent</th>
                <th className="px-8 py-6 border-b border-slate-100 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQueueRows.map((row) => {
                const deal = row.deal;
                const client = row.contact;
                const invoice = row.invoice;
                const breakdown = getInvoiceBreakdown(invoice);
                const taxIdentity = invoice?.clientGst?.trim() || client?.gstNumber || '';
                const advanceStatus = invoice?.advancePaymentStatus || (breakdown.advancePaid > 0 ? 'paid' : 'pending');
                const remainingStatus = invoice?.remainingPaymentStatus || (breakdown.remaining <= 0 && invoice ? 'paid' : 'pending');
                const isFullyPaid = Boolean(invoice && remainingStatus === 'paid');

                return (
                  <tr
                    key={row.key}
                    className={`group transition-all ${
                      isFullyPaid ? 'bg-emerald-50/80 hover:bg-emerald-50' : 'hover:bg-indigo-50/30'
                    }`}
                  >
                    <td className="px-10 py-6">
                      <p className="font-black text-slate-800 text-base">{deal.company}</p>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        {deal.title}
                        {row.kind === 'manual-invoice' ? ' • Manual Invoice' : ''}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      {taxIdentity ? (
                        <div className="inline-flex flex-col">
                          <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1 flex items-center gap-1">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                            GST Registered
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
                            {taxIdentity}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Unregistered Client</span>
                      )}
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-slate-900 text-lg">Rs {breakdown.projectPrice.toLocaleString('en-IN')}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-slate-900 text-lg">Rs {breakdown.gstAmount.toLocaleString('en-IN')}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-slate-900 text-lg">Rs {(invoice ? breakdown.totalValue : deal.value).toLocaleString('en-IN')}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p
                        className={`text-lg font-black ${
                          advanceStatus === 'paid' ? 'text-emerald-600' : 'text-slate-900'
                        }`}
                      >
                        Rs {breakdown.advancePaid.toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-amber-600 text-lg">Rs {breakdown.remaining.toLocaleString('en-IN')}</p>
                    </td>
                    <td className="px-8 py-6 min-w-[220px]">
                      {invoice ? (
                        <div className="space-y-3">
                          <select
                            value={advanceStatus}
                            onChange={(e) =>
                              handleStatusChange(invoice._id, {
                                advancePaymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className={`block w-full rounded-xl border px-3 py-2 text-xs font-black ${getPaymentSelectClass(advanceStatus)}`}
                          >
                            <option value="pending">Advance Pending</option>
                            <option value="paid">Advance Paid</option>
                          </select>
                          <select
                            value={remainingStatus}
                            onChange={(e) =>
                              handleStatusChange(invoice._id, {
                                remainingPaymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className={`block w-full rounded-xl border px-3 py-2 text-xs font-black ${getPaymentSelectClass(remainingStatus)}`}
                          >
                            <option value="pending">Remaining Pending</option>
                            <option value="paid">Remaining Paid</option>
                          </select>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Not Created</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openInvoiceEditor(deal, invoice)}
                          title={invoice ? 'Edit Invoice' : 'Create Invoice'}
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white transition-all hover:bg-indigo-700 disabled:opacity-50 shadow-lg"
                        >
                          {invoice ? (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5h2m-7 14h12a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-4.414-4.414A1 1 0 0014.586 4H6a2 2 0 00-2 2v12a2 2 0 002 2zm7-13l-8 8m0 0H9m-2 2l-1 4 4-1" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          )}
                        </button>
                        <button
                          onClick={() => openInvoiceEditor(deal, invoice, true)}
                          title="Preview"
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white transition-all hover:bg-black shadow-lg"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </button>
                        {invoice && (
                          <button
                            onClick={() => openInvoiceEditor(deal, invoice, false, true)}
                            title="Download invoice"
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-all hover:bg-slate-900 hover:text-white shadow-sm active:scale-90"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => shareViaWhatsApp(row)}
                          title="Share via WhatsApp"
                          className="p-3 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm active:scale-90"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.653a11.883 11.883 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                        </button>
                        <button
                          onClick={() => shareViaEmail(row)}
                          title="Share via Email"
                          className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-90"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        </button>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      {canDelete && (
                        <button
                          onClick={() => setDeleteTarget(row)}
                          title="Delete lead"
                          disabled={deletingDealId === row.key}
                          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-500 hover:bg-rose-500 hover:text-white transition-all active:scale-90 disabled:opacity-60"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-4 sm:px-6 lg:px-10 border-t border-slate-100">
          {loadingInvoices && (
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading invoices...</p>
          )}
          {!loadingInvoices && errorMessage && (
            <p className="text-xs font-bold text-rose-500 uppercase tracking-widest">{errorMessage}</p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Billing Lead"
        message={deleteTarget ? `Are you sure you want to delete the billing entry for ${deleteTarget.deal.company}?` : ''}
        confirmLabel="Yes"
        busy={Boolean(deleteTarget && deletingDealId === deleteTarget.key)}
        onClose={() => {
          if (!deletingDealId) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDeleteDeal()}
      />
    </div>
  );
};
