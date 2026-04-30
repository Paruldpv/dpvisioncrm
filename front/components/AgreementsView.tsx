
import React, { ChangeEvent, useRef, useState } from 'react';
import { Deal, StoredPdfDocument } from '../types';
import { DocumentModal } from './DocumentModal';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from './ConfirmDialog';

interface AgreementsViewProps {
  deals: Deal[];
  onDocumentSaved?: (deal: Deal) => void;
  onDeleteDeal?: (dealId: string) => Promise<void>;
  onUploadAgreementPdf: (dealId: string, agreementPdf: StoredPdfDocument) => Promise<Deal>;
  sidebarOpen: boolean;
}

const MAX_PDF_SIZE_BYTES = 8 * 1024 * 1024;

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read the selected PDF.'));
    reader.readAsDataURL(file);
  });

const shareAgreementViaWhatsApp = (deal: Deal) => {
  const message = encodeURIComponent(
    `Service agreement ready from DPVision Analytics\n\nClient: ${deal.company}\nProject: ${deal.title}\nValue: Rs ${deal.value.toLocaleString('en-IN')}\n\nPlease review the agreement document.`,
  );
  window.open(`https://wa.me/?text=${message}`, '_blank');
};

const shareAgreementViaEmail = (deal: Deal) => {
  const subject = encodeURIComponent(`Service Agreement - ${deal.company} - ${deal.title}`);
  const body = encodeURIComponent(
    `Hello,\n\nPlease find the agreement details below:\n\nClient: ${deal.company}\nProject: ${deal.title}\nValue: Rs ${deal.value.toLocaleString('en-IN')}\n\nRegards,\nDPVision Analytics`,
  );
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
};

export const AgreementsView: React.FC<AgreementsViewProps> = ({ deals, onDocumentSaved, onDeleteDeal, onUploadAgreementPdf, sidebarOpen }) => {
  const { user } = useAuth();
  const [selectedDeal, setSelectedDeal] = useState<{ deal: Deal; mode: 'view' | 'edit' } | null>(null);
  const [deletingDealId, setDeletingDealId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [uploadingDealId, setUploadingDealId] = useState('');
  const [actionError, setActionError] = useState('');
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  
  const agreementDeals = deals.filter(d => d.stage === 'Negotiation' || d.stage === 'Closed Won' || Boolean(d.agreementDocument) || Boolean(d.agreementPdf));
  const canDelete = user?.role === 'Super Admin';

  const handleDelete = async () => {
    if (!onDeleteDeal || !deleteTarget) return;
    setDeletingDealId(deleteTarget.id);
    try {
      await onDeleteDeal(deleteTarget.id);
      if (selectedDeal?.deal.id === deleteTarget.id) {
        setSelectedDeal(null);
      }
      setDeleteTarget(null);
    } finally {
      setDeletingDealId('');
    }
  };

  const triggerUpload = (dealId: string) => {
    inputRefs.current[dealId]?.click();
  };

  const handlePdfSelected = async (event: ChangeEvent<HTMLInputElement>, deal: Deal) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setActionError('');

    if (file.type !== 'application/pdf') {
      setActionError('Please upload a PDF file only.');
      return;
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      setActionError('Please upload a PDF smaller than 8 MB.');
      return;
    }

    setUploadingDealId(deal.id);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const pdfPayload: StoredPdfDocument = {
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        dataUrl,
        uploadedAt: new Date().toISOString(),
      };
      const savedDeal = await onUploadAgreementPdf(deal.id, pdfPayload);
      onDocumentSaved?.(savedDeal);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to upload agreement PDF.');
    } finally {
      setUploadingDealId('');
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Legal Agreements</h3>
          <p className="text-xs text-slate-400 font-medium">Manage master service agreements and legal contracts</p>
        </div>
        <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100 flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">In Contract</p>
            <p className="text-sm font-black text-emerald-600">{agreementDeals.length} Active</p>
          </div>
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs font-black uppercase tracking-widest text-rose-600">
          {actionError}
        </div>
      )}

      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${sidebarOpen ? 'xl:grid-cols-4' : 'xl:grid-cols-5'}`}>
        {agreementDeals.map(deal => (
          <div key={deal.id} className="relative bg-white rounded-[1.5rem] border border-slate-200 p-4 pt-16 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 transition-all group">
            <input
              ref={(node) => {
                inputRefs.current[deal.id] = node;
              }}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(event) => void handlePdfSelected(event, deal)}
            />
            <div className="absolute left-4 top-4 flex items-center gap-3">
              <button
                onClick={() => shareAgreementViaWhatsApp(deal)}
                title="Send agreement on WhatsApp"
                className="text-emerald-500 transition-all hover:text-emerald-600 active:scale-95"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.653a11.883 11.883 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
              </button>
              <button
                onClick={() => shareAgreementViaEmail(deal)}
                title="Send agreement on email"
                className="text-slate-500 transition-all hover:text-indigo-600 active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
            <div className="absolute right-4 top-4 flex items-center gap-3">
              <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg border ${
                deal.stage === 'Closed Won' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'
              }`}>
                {deal.stage}
              </span>
              {canDelete && (
                <button
                  onClick={() => setDeleteTarget(deal)}
                  disabled={deletingDealId === deal.id}
                  title={deletingDealId === deal.id ? 'Deleting agreement lead' : 'Delete agreement lead'}
                  className="text-rose-500 transition-all hover:text-rose-600 active:scale-95 disabled:opacity-60"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>

            <h4 className="font-black text-slate-800 text-base mb-1 leading-tight line-clamp-2">{deal.title}</h4>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.18em] mb-4 line-clamp-2">{deal.company}</p>

            <div className="space-y-3">
              <div className={`grid gap-3 ${deal.agreementPdf ? 'grid-cols-2' : 'grid-cols-3'}`}>
                <button
                  onClick={() => (deal.agreementPdf ? window.open(deal.agreementPdf.dataUrl, '_blank', 'noopener,noreferrer') : setSelectedDeal({ deal, mode: 'view' }))}
                  title="View agreement"
                  className={`w-full py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                    deal.agreementPdf
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-600 hover:text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </button>
                <button
                  onClick={() => (deal.agreementPdf ? triggerUpload(deal.id) : setSelectedDeal({ deal, mode: 'edit' }))}
                  disabled={uploadingDealId === deal.id}
                  title={uploadingDealId === deal.id ? 'Uploading agreement' : 'Edit agreement'}
                  className={`w-full py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                    deal.agreementPdf
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-100'
                      : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-100'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                </button>
                {!deal.agreementPdf && (
                  <button
                    onClick={() => triggerUpload(deal.id)}
                    disabled={uploadingDealId === deal.id}
                    className="w-full py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-60 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-900 hover:text-white"
                  >
                    {uploadingDealId === deal.id ? 'Uploading...' : 'Upload'}
                  </button>
                )}
              </div>

            </div>
          </div>
        ))}

        {agreementDeals.length === 0 && (
          <div className="col-span-full py-32 bg-white rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-300">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">No Agreements to Draft</h4>
            <p className="text-slate-400 mt-2 max-w-sm">Deals in 'Negotiation' or 'Won' stages will appear here for contract generation.</p>
          </div>
        )}
      </div>

      {selectedDeal && (
        <DocumentModal
          deal={selectedDeal.deal}
          initialTab="Agreement"
          readOnly={selectedDeal.mode === 'view'}
          onDocumentSaved={(_, savedDeal) => onDocumentSaved?.(savedDeal)}
          onClose={() => setSelectedDeal(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Agreement Lead"
        message={deleteTarget ? `Are you sure you want to delete the agreement lead for ${deleteTarget.company}?` : ''}
        confirmLabel="Yes"
        busy={Boolean(deleteTarget && deletingDealId === deleteTarget.id)}
        onClose={() => {
          if (!deletingDealId) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
