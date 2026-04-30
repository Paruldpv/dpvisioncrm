import React, { useEffect, useMemo, useState } from 'react';
import { Contact, Deal, DocType, LeadSource } from '../types';
import { useAuth } from '../auth/AuthContext';
import { DocumentModal } from './DocumentModal';
import { ConfirmDialog } from './ConfirmDialog';
import { fetchUsers } from '../services/userService';

const LEAD_SOURCE_OPTIONS: LeadSource[] = ['Meta', 'WhatsApp', 'Direct'];

interface ContactListProps {
  contacts: Contact[];
  deals: Deal[];
  onCreateContact: (contact: Omit<Contact, 'id'>) => Promise<void>;
  onUpdateContact: (contact: Contact) => Promise<void>;
  onDeleteContact?: (contactId: string) => Promise<void>;
  onUploadProposalPdf?: unknown;
  onUploadAgreementPdf?: unknown;
}

const emptyContact: Contact = {
  id: '',
  name: '',
  email: '',
  phone: '',
  company: '',
  lastContacted: new Date().toISOString().split('T')[0],
  leadSource: 'Direct',
  status: 'Pending',
  lastMessage: '',
  gstNumber: '',
  address: '',
  assignedTo: '',
};

const getStageBadgeClasses = (stage?: string) => {
  switch (stage) {
    case 'Lead':
      return 'bg-amber-50 text-amber-600 border-amber-100';
    case 'Qualified':
      return 'bg-sky-50 text-sky-600 border-sky-100';
    case 'Proposal':
      return 'bg-violet-50 text-violet-600 border-violet-100';
    case 'Negotiation':
      return 'bg-indigo-50 text-indigo-600 border-indigo-100';
    case 'Closed Won':
      return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    case 'Closed Lost':
    case 'Not Interested':
      return 'bg-rose-50 text-rose-600 border-rose-100';
    case 'Active':
      return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    case 'Pending':
      return 'bg-amber-50 text-amber-600 border-amber-100';
    default:
      return 'bg-slate-50 text-slate-500 border-slate-100';
  }
};

const formatStatusLabel = (deal?: Deal | null, contact?: Contact) => deal?.stage || contact?.status || 'Pending';

const formatTouchpoint = (deal?: Deal | null, contact?: Contact) => {
  if (deal?.agreementPdf?.uploadedAt) {
    return { value: deal.agreementPdf.uploadedAt.slice(0, 10), label: 'Agreement Uploaded' };
  }
  if (deal?.proposalPdf?.uploadedAt) {
    return { value: deal.proposalPdf.uploadedAt.slice(0, 10), label: 'Quotation Uploaded' };
  }
  return { value: contact?.lastContacted || 'Not recorded', label: 'Last Contact' };
};

const openStoredPdf = (pdf?: Deal['proposalPdf'] | Deal['agreementPdf'] | null) => {
  if (!pdf?.dataUrl) return;
  window.open(pdf.dataUrl, '_blank', 'noopener,noreferrer');
};

const getDealForContact = (contact: Contact, deals: Deal[]) =>
  deals.find((deal) => deal.company === contact.company && deal.contactName === contact.name) ||
  deals.find((deal) => deal.company === contact.company) ||
  null;

export const ContactList: React.FC<ContactListProps> = ({
  contacts,
  deals,
  onCreateContact,
  onUpdateContact,
  onDeleteContact,
}) => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [savingContact, setSavingContact] = useState(false);
  const [actionError, setActionError] = useState('');
  const [deletingContactId, setDeletingContactId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<{ deal: Deal; type: Extract<DocType, 'Proposal' | 'Agreement'> } | null>(null);
  const [salesOwners, setSalesOwners] = useState<string[]>([]);
  const canDelete = user?.role === 'Super Admin';

  useEffect(() => {
    const loadSalesUsers = async () => {
      try {
        const users = await fetchUsers();
        setSalesOwners(
          users
            .filter((entry) => entry.role === 'Sales')
            .map((entry) => entry.name)
            .sort((a, b) => a.localeCompare(b)),
        );
      } catch {
        setSalesOwners([]);
      }
    };

    void loadSalesUsers();
  }, []);

  const filteredContacts = useMemo(
    () =>
      contacts.filter(
        (contact) =>
          contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          contact.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
          contact.email.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [contacts, searchTerm],
  );

  const directoryRows = useMemo(
    () =>
      filteredContacts.map((contact) => ({
        contact,
        deal: getDealForContact(contact, deals),
      })),
    [deals, filteredContacts],
  );

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact) return;

    setSavingContact(true);
    setActionError('');

    try {
      if (editingContact.id) {
        await onUpdateContact(editingContact);
      } else {
        const { id: _id, ...newContact } = editingContact;
        await onCreateContact(newContact);
      }
      setEditingContact(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save contact';
      setActionError(message);
    } finally {
      setSavingContact(false);
    }
  };

  const openDealDocument = (deal: Deal | null, type: Extract<DocType, 'Proposal' | 'Agreement'>) => {
    if (!deal) {
      setActionError(`${type === 'Proposal' ? 'Quotation' : 'Agreement'} is not available for this lead yet.`);
      return;
    }

    if (type === 'Proposal') {
      if (deal.proposalPdf) {
        openStoredPdf(deal.proposalPdf);
        return;
      }
      if (deal.proposalDocument) {
        setSelectedDocument({ deal, type });
        return;
      }
    }

    if (type === 'Agreement') {
      if (deal.agreementPdf) {
        openStoredPdf(deal.agreementPdf);
        return;
      }
      if (deal.agreementDocument) {
        setSelectedDocument({ deal, type });
        return;
      }
    }

    setActionError(`${type === 'Proposal' ? 'Quotation' : 'Agreement'} is not available for this lead yet.`);
  };

  const handleDeleteContact = async () => {
    if (!deleteTarget || !onDeleteContact) return;
    setDeletingContactId(deleteTarget.id);
    setActionError('');
    try {
      await onDeleteContact(deleteTarget.id);
      if (editingContact?.id === deleteTarget.id) {
        setEditingContact(null);
      }
      setDeleteTarget(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete contact';
      setActionError(message);
    } finally {
      setDeletingContactId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-5 sm:px-6 lg:px-8 lg:py-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Customer Directory</h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">Manage your central customer base and their details</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
            <div className="relative flex-1 md:w-80">
              <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by name, company or email..."
                className="w-full text-sm font-bold bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-6 py-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>
            <button
              onClick={() => setEditingContact(emptyContact)}
              className="bg-indigo-600 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95 whitespace-nowrap"
            >
              Add New Contact
            </button>
          </div>
        </div>
        <div className="overflow-x-auto responsive-table">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-slate-400 text-[10px] uppercase font-black tracking-[0.2em]">
              <tr>
                <th className="px-8 py-5">Profile</th>
                <th className="px-8 py-5">Organization</th>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5">Source</th>
                <th className="px-8 py-5">Touchpoint</th>
                <th className="px-8 py-5 text-right">Actions</th>
                <th className="px-8 py-5 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {directoryRows.map(({ contact, deal }) => {
                const statusLabel = formatStatusLabel(deal, contact);
                const touchpoint = formatTouchpoint(deal, contact);

                return (
                  <tr key={contact.id} className="hover:bg-slate-50/50 transition-all cursor-default group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-sm border border-indigo-100 shadow-sm transition-transform group-hover:scale-110">
                          {contact.name.split(' ').map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-base">{contact.name}</p>
                          <p className="text-xs text-slate-400 font-medium">{contact.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-bold text-slate-600">{contact.company}</p>
                      <p className="text-[10px] text-slate-300 uppercase tracking-widest font-black mt-1">
                        {deal?.title || 'Industrial Entity'}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${getStageBadgeClasses(statusLabel)}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-slate-200"></span>
                        <p className="text-xs font-bold text-slate-500">{contact.leadSource}</p>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-xs font-bold text-slate-800">{touchpoint.value}</p>
                      <p className="text-[10px] text-slate-300 font-black uppercase mt-1">{touchpoint.label}</p>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDealDocument(deal, 'Proposal')}
                          className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white"
                        >
                          <span>Quotation</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openDealDocument(deal, 'Agreement')}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-700 transition-all hover:bg-slate-900 hover:text-white"
                        >
                          <span>Agreement</span>
                        </button>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      {canDelete && (
                        <button
                          onClick={() => setDeleteTarget(contact)}
                          disabled={deletingContactId === contact.id}
                          title={deletingContactId === contact.id ? 'Deleting contact' : 'Delete contact'}
                          className="p-1 text-rose-500 hover:text-rose-600 transition-all active:scale-95 disabled:opacity-60"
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
              {directoryRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <p className="text-slate-400 font-bold">No contacts match your current search criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {actionError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl px-6 py-4">
          <p className="text-xs font-black uppercase tracking-widest text-rose-600">{actionError}</p>
        </div>
      )}

      {editingContact && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-slate-100">
            <div className="p-5 sm:p-6 lg:p-10 border-b border-slate-100 flex items-start justify-between gap-4 bg-indigo-600 text-white">
              <div>
                <h3 className="text-2xl sm:text-3xl font-black tracking-tighter uppercase">{editingContact.id ? 'Edit Contact Profile' : 'New Contact Profile'}</h3>
                <p className="text-indigo-100 text-sm font-medium mt-1">
                  {editingContact.id ? 'Refine and update customer metadata' : 'Create a new contact record in the CRM'}
                </p>
              </div>
              <button onClick={() => setEditingContact(null)} className="p-3 hover:bg-white/10 rounded-full transition-colors">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-5 sm:p-6 lg:p-10 space-y-6 sm:space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={editingContact.name}
                    onChange={(e) => setEditingContact({ ...editingContact, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Company Entity</label>
                  <input
                    required
                    type="text"
                    value={editingContact.company}
                    onChange={(e) => setEditingContact({ ...editingContact, company: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Address</label>
                  <input
                    required
                    type="email"
                    value={editingContact.email}
                    onChange={(e) => setEditingContact({ ...editingContact, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editingContact.phone}
                    onChange={(e) => setEditingContact({ ...editingContact, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Customer Status</label>
                  <select
                    value={editingContact.status}
                    onChange={(e) => setEditingContact({ ...editingContact, status: e.target.value as Contact['status'] })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Lead Attribution</label>
                  <select
                    value={editingContact.leadSource}
                    onChange={(e) => setEditingContact({ ...editingContact, leadSource: e.target.value as LeadSource })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  >
                    {LEAD_SOURCE_OPTIONS.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Assigned To</label>
                  <select
                    value={editingContact.assignedTo || ''}
                    onChange={(e) => setEditingContact({ ...editingContact, assignedTo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  >
                    <option value="">Unassigned</option>
                    {salesOwners.map((member) => (
                      <option key={member} value={member}>
                        {member}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">GST Number</label>
                  <input
                    type="text"
                    value={editingContact.gstNumber || ''}
                    onChange={(e) => setEditingContact({ ...editingContact, gstNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 sm:pt-6 flex flex-col-reverse sm:flex-row gap-4 sm:gap-6">
                <button
                  type="button"
                  onClick={() => setEditingContact(null)}
                  className="flex-1 py-5 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="flex-1 py-5 bg-indigo-600 text-white rounded-[1.5rem] text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-2xl shadow-indigo-100 transition-all active:scale-95 disabled:opacity-60"
                >
                  {savingContact ? 'Saving...' : editingContact.id ? 'Commit Updates' : 'Create Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedDocument && (
        <DocumentModal
          deal={selectedDocument.deal}
          initialTab={selectedDocument.type}
          readOnly
          onClose={() => setSelectedDocument(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.name} from ${deleteTarget.company}?`
            : ''
        }
        confirmLabel="Yes"
        busy={Boolean(deleteTarget && deletingContactId === deleteTarget.id)}
        onClose={() => {
          if (!deletingContactId) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDeleteContact()}
      />
    </div>
  );
};
