import React, { useEffect, useMemo, useState } from 'react';
import { OUR_BUSINESS_DETAILS } from '../constants';
import { CompanyLogo } from './Logo';
import { Contact, Deal, Invoice } from '../types';
import { createInvoice as createInvoiceApi, updateInvoice as updateInvoiceApi } from '../services/invoiceService';

interface LineItem {
  id: string;
  description: string;
  hsn: string;
  amount: number;
}

const INVOICE_PREFIX = 'DPV-INV-2026-';
const START_SEQ = 998;

interface ManualInvoiceSeed {
  deal?: Deal | null;
  contact?: Contact | null;
  invoice?: Invoice | null;
  autoOpenPreview?: boolean;
  autoDownload?: boolean;
}

interface ManualInvoiceGeneratorProps {
  initialData?: ManualInvoiceSeed | null;
  onInvoiceGenerated?: (invoice: Invoice) => void;
}

export const ManualInvoiceGenerator: React.FC<ManualInvoiceGeneratorProps> = ({ initialData, onInvoiceGenerated }) => {
  const getNextSequence = () => {
    const stored = localStorage.getItem('dpv_invoice_sequence');
    return stored ? parseInt(stored, 10) : START_SEQ;
  };

  const formatInvoiceNumber = (seq: number) => `${INVOICE_PREFIX}${seq}`;
  const getDefaultFormData = () => ({
    invoiceTitle: 'TAX INVOICE',
    clientName: '',
    invoiceNumber: formatInvoiceNumber(getNextSequence()),
    clientGst: '',
    clientEmail: '',
    clientPhone: '',
    clientAddress: '',
    issueDate: new Date().toISOString().split('T')[0],
    paidAmount: 0,
    gstRate: 18,
    taxMode: 'intra' as 'intra' | 'inter',
  });

  const [vendorDetails, setVendorDetails] = useState({
    name: OUR_BUSINESS_DETAILS.name,
    address: OUR_BUSINESS_DETAILS.address,
    email: OUR_BUSINESS_DETAILS.email,
    phone: OUR_BUSINESS_DETAILS.phone,
    gstNumber: OUR_BUSINESS_DETAILS.gstNumber,
    cinNumber: OUR_BUSINESS_DETAILS.cin,
  });

  const [bankDetails, setBankDetails] = useState({
    accountName: 'DPVision Analytics OPC Pvt Ltd',
    accountNumber: '919876543210',
    bankName: 'Corporate Bank of India',
    branchName: 'Pune Tech Park Branch',
    accountType: 'Current',
    ifscCode: 'DPVA0001234',
    swiftCode: '',
    iban: '',
    routingCode: '',
    beneficiaryAddress: OUR_BUSINESS_DETAILS.address,
  });

  const [formData, setFormData] = useState(getDefaultFormData);

  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: '1', description: '', hsn: '9983', amount: 0 },
  ]);
  const [showConfig, setShowConfig] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateMessage, setGenerateMessage] = useState('');
  const [savedInvoice, setSavedInvoice] = useState<Invoice | null>(null);
  const [hasAutoDownloaded, setHasAutoDownloaded] = useState(false);

  useEffect(() => {
    const deal = initialData?.deal;
    const contact = initialData?.contact;
    const invoice = initialData?.invoice;

    if (!deal && !contact && !invoice) {
      setFormData(getDefaultFormData());
      setLineItems([{ id: '1', description: '', hsn: '9983', amount: 0 }]);
      setSavedInvoice(null);
      setGenerateMessage('');
      setHasAutoDownloaded(false);
      return;
    }

    const clientName = contact?.company || deal?.company || contact?.name || '';
    const clientEmail = contact?.email || '';
    const clientPhone = contact?.phone || '';
    const clientAddress = contact?.address || '';
    const clientGst = contact?.gstNumber || '';
    const description = deal?.title || '';
    const amount = deal?.value || 0;

    if (invoice) {
      setFormData((prev) => ({
        ...prev,
        clientName: invoice.company || clientName,
        invoiceNumber: invoice.invoiceNumber || prev.invoiceNumber,
        clientGst: invoice.clientGst || clientGst,
        clientEmail: invoice.clientEmail || clientEmail,
        clientPhone: invoice.clientPhone || clientPhone,
        clientAddress: invoice.clientAddress || clientAddress,
        issueDate: invoice.issueDate ? invoice.issueDate.split('T')[0] : prev.issueDate,
        paidAmount: invoice.paidAmount || 0,
        gstRate: invoice.gstRate || 18,
        taxMode: invoice.taxMode || 'intra',
      }));
      setLineItems(
        (invoice.lineItems?.length
          ? invoice.lineItems
          : [{ description: description, hsn: '9983', amount }]
        ).map((item, index) => ({
          id: `${invoice._id}-${index}`,
          description: item.description || '',
          hsn: item.hsn || '9983',
          amount: item.amount || 0,
        })),
      );
      setSavedInvoice(invoice);
    } else {
      setFormData((prev) => ({
        ...prev,
        clientName,
        clientGst,
        clientEmail,
        clientPhone,
        clientAddress,
      }));

      setLineItems((prev) => {
        if (!prev.length) {
          return [{ id: '1', description, hsn: '9983', amount }];
        }

        const [first, ...rest] = prev;
        return [
          {
            ...first,
            description: description || first.description,
            amount: amount || first.amount,
          },
          ...rest,
        ];
      });
      setSavedInvoice(null);
    }
    setGenerateMessage('');
    setHasAutoDownloaded(false);
  }, [initialData]);

  useEffect(() => {
    setIsPreviewOpen(Boolean(initialData?.autoOpenPreview));
  }, [initialData?.autoOpenPreview, initialData?.invoice?._id]);

  useEffect(() => {
    if (!initialData?.autoDownload || !savedInvoice || hasAutoDownloaded) return;
    setHasAutoDownloaded(true);
    setTimeout(() => {
      handleDownloadPDF();
    }, 150);
  }, [initialData?.autoDownload, savedInvoice, hasAutoDownloaded]);

  const totals = useMemo(() => {
    const subtotal = lineItems.reduce((acc, item) => acc + item.amount, 0);
    const gstAmount = (subtotal * (formData.gstRate || 0)) / 100;
    const cgstAmount = formData.taxMode === 'intra' ? gstAmount / 2 : 0;
    const sgstAmount = formData.taxMode === 'intra' ? gstAmount / 2 : 0;
    const igstAmount = formData.taxMode === 'inter' ? gstAmount : 0;
    const total = subtotal + gstAmount;

    return {
      subtotal,
      gstAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      total,
      balanceDue: Math.max(total - formData.paidAmount, 0),
    };
  }, [lineItems, formData.gstRate, formData.taxMode, formData.paidAmount]);

  const handleDownloadPDF = () => {
    setIsDownloading(true);
    const match = formData.invoiceNumber.match(/(\d+)$/);
    if (match) {
      const next = parseInt(match[1], 10) + 1;
      localStorage.setItem('dpv_invoice_sequence', next.toString());
    }
    setTimeout(() => {
      window.print();
      setIsDownloading(false);
      setIsPreviewOpen(false);
    }, 500);
  };

  const handleGenerateInvoice = async () => {
    const seedDealId = initialData?.deal?.id;
    const syntheticDealId = `manual:${formData.invoiceNumber}`;
    const resolvedDealId = seedDealId || syntheticDealId;

    if (!formData.clientName.trim()) {
      setGenerateMessage('Enter the client name before generating the invoice.');
      return;
    }

    if (lineItems.some((item) => !item.description.trim())) {
      setGenerateMessage('Each line item needs a description before generating.');
      return;
    }

    setIsGenerating(true);
    setGenerateMessage('');

    try {
      const dueDate = new Date(formData.issueDate || new Date().toISOString());
      dueDate.setDate(dueDate.getDate() + 15);

      const payload = {
        dealId: resolvedDealId,
        company: formData.clientName.trim(),
        title: lineItems[0]?.description?.trim() || initialData?.deal?.title || 'Invoice',
        amount: totals.total,
        dueDate: dueDate.toISOString(),
        issueDate: formData.issueDate,
        invoiceNumber: formData.invoiceNumber,
        clientEmail: formData.clientEmail,
        clientPhone: formData.clientPhone,
        clientAddress: formData.clientAddress,
        clientGst: formData.clientGst,
        paidAmount: formData.paidAmount,
        gstRate: formData.gstRate,
        taxMode: formData.taxMode,
        lineItems: lineItems.map((item) => ({
          description: item.description.trim(),
          hsn: item.hsn,
          amount: item.amount,
        })),
        notes: initialData?.deal?.title || '',
      };

      const invoice = savedInvoice
        ? await updateInvoiceApi(savedInvoice._id, payload)
        : await createInvoiceApi(payload);

      if (!savedInvoice) {
        const match = formData.invoiceNumber.match(/(\d+)$/);
        if (match) {
          const next = parseInt(match[1], 10) + 1;
          localStorage.setItem('dpv_invoice_sequence', next.toString());
        }
      }

      setSavedInvoice(invoice);
      setGenerateMessage(savedInvoice ? 'Invoice updated and replaced in Billing Center.' : 'Invoice generated and saved in Billing Center.');
      onInvoiceGenerated?.(invoice);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate invoice';
      setGenerateMessage(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareWhatsApp = () => {
    const phone = (formData.clientPhone || '').replace(/\D/g, '');
    if (!phone) {
      setGenerateMessage('Add the client phone number before opening WhatsApp.');
      return;
    }

    const message = encodeURIComponent(
      `Hello ${formData.clientName || 'Client'}, your invoice ${formData.invoiceNumber} for Rs ${totals.total.toLocaleString('en-IN')} has been generated by ${vendorDetails.name}.`,
    );
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  const handleShareEmail = () => {
    if (!formData.clientEmail.trim()) {
      setGenerateMessage('Add the client email before opening email draft.');
      return;
    }

    const subject = encodeURIComponent(`Invoice ${formData.invoiceNumber} from ${vendorDetails.name}`);
    const body = encodeURIComponent(
      `Hello ${formData.clientName || 'Client'},\n\nYour invoice ${formData.invoiceNumber} for Rs ${totals.total.toLocaleString('en-IN')} has been generated.\n\nRegards,\n${vendorDetails.name}`,
    );
    window.location.href = `mailto:${formData.clientEmail}?subject=${subject}&body=${body}`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'paidAmount' || name === 'gstRate') {
      setFormData((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleVendorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setVendorDetails((prev) => ({ ...prev, [name]: value }));
  };

  const handleBankChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setBankDetails((prev) => ({ ...prev, [name]: value }));
  };

  const updateLineItem = (id: string, field: keyof LineItem, value: string | number) => {
    setLineItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const addLineItem = () => {
    setLineItems((prev) => [...prev, { id: Date.now().toString(), description: '', hsn: '9983', amount: 0 }]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const InvoicePaper = ({ isScaled = false }) => (
    <div className={`bg-white p-12 min-h-[1120px] flex flex-col invoice-paper ${isScaled ? '' : 'border border-slate-200 shadow-2xl'}`}>
      <div className="flex justify-between items-start mb-12">
        <div className="space-y-4">
          <CompanyLogo className="h-20" />
          <div className="text-[10px] text-slate-500 max-w-[320px] invoice-ui-font space-y-1 leading-relaxed">
            <p className="font-medium">{vendorDetails.address}</p>
            <p className="font-medium">Contact: {vendorDetails.phone} | Email: {vendorDetails.email}</p>
            <p className="font-medium">Website: dpvisionanalytics.tech</p>
            <div className="text-slate-900 font-bold uppercase tracking-widest pt-1 border-t border-slate-100 flex flex-wrap gap-x-4">
              <span>GSTIN: {vendorDetails.gstNumber}</span>
              <span>CIN: {vendorDetails.cinNumber}</span>
            </div>
          </div>
        </div>
        <div className="text-right invoice-ui-font">
          <h2 className="text-3xl font-black text-indigo-700 uppercase tracking-[0.2em] mb-4">{formData.invoiceTitle}</h2>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Invoice Details</p>
          <p className="text-base font-black text-slate-900 tracking-tight">{formData.invoiceNumber}</p>
          <p className="text-xs font-bold text-slate-600">{new Date(formData.issueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-12 mb-12 py-8 border-t border-b border-slate-100">
        <div>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 invoice-ui-font">Bill To (Client)</p>
          <div className="space-y-1">
            <p className="text-xl font-bold text-slate-900 leading-none">{formData.clientName || 'Valued Client'}</p>
            <div className="invoice-ui-font">
              {formData.clientPhone && <p className="text-[10px] text-slate-600 font-bold">Ph: {formData.clientPhone}</p>}
              {formData.clientEmail && <p className="text-[10px] text-slate-600 font-bold">Email: {formData.clientEmail}</p>}
              <p className="text-[10px] text-slate-600 font-bold">GSTIN: {formData.clientGst || 'Not Available'}</p>
            </div>
            <p className="text-[10px] text-slate-600 font-bold">{formData.clientAddress || 'Billing address as per engagement records'}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 invoice-ui-font">Tax Structure</p>
          <div className="inline-block bg-slate-50 px-4 py-3 rounded-xl border border-slate-200 text-left min-w-[220px]">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Tax Regime</p>
            <p className="text-sm font-bold text-slate-800 uppercase invoice-ui-font">{formData.taxMode === 'inter' ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}</p>
            <p className="text-[10px] font-black text-slate-500 mt-1">GST Rate: {formData.gstRate}%</p>
          </div>
        </div>
      </div>
      <div className="flex-1">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b-2 border-slate-900 invoice-ui-font">
              <th className="py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Service Item / Description</th>
              <th className="py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right w-32">Amount (Rs)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lineItems.map((item) => (
              <tr key={item.id}>
                <td className="py-5 align-top">
                  <p className="text-base font-bold text-slate-800 leading-tight">{item.description || 'Description of services rendered'}</p>
                  <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold invoice-ui-font">Professional services as per approved scope of work</p>
                </td>
                <td className="py-5 text-base font-bold text-slate-900 text-right align-top invoice-ui-font">{item.amount.toLocaleString('en-IN')}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-slate-900">
              <td colSpan={1} className="py-5 text-right text-[10px] font-black uppercase tracking-widest text-slate-500 invoice-ui-font">
                Total
              </td>
              <td className="py-5 text-base font-black text-slate-900 text-right invoice-ui-font">
                {totals.subtotal.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-12 pt-12 border-t border-slate-200 flex justify-between items-start">
        <div className="flex-1 space-y-10 pr-12">
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 invoice-ui-font">Bank Details</p>
              <div className="text-[10px] text-slate-600 space-y-1 font-medium invoice-ui-font">
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">A/c:</span> <span className="text-slate-900 font-black">{bankDetails.accountName}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">No:</span> <span className="text-slate-900 font-black">{bankDetails.accountNumber}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">Bank:</span> <span className="text-slate-900 font-black">{bankDetails.bankName}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">Branch:</span> <span className="text-slate-900 font-black">{bankDetails.branchName || 'NA'}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">Type:</span> <span className="text-slate-900 font-black">{bankDetails.accountType || 'NA'}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">IFSC:</span> <span className="text-indigo-600 font-black tracking-widest">{bankDetails.ifscCode}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">SWIFT/BIC:</span> <span className="text-slate-900 font-black">{bankDetails.swiftCode || 'NA'}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">IBAN:</span> <span className="text-slate-900 font-black">{bankDetails.iban || 'NA'}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">Routing/ABA:</span> <span className="text-slate-900 font-black">{bankDetails.routingCode || 'NA'}</span></p>
                <p><span className="text-slate-400 uppercase font-black text-[9px] tracking-widest">Beneficiary Address:</span> <span className="text-slate-900 font-black">{bankDetails.beneficiaryAddress || 'NA'}</span></p>
              </div>
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 invoice-ui-font">Declarations</p>
              <ul className="list-disc list-outside pl- space-y-1 text-slate-400 font-black text-[10px] tracking-wide invoice-ui-font">
                <li>We hereby certify that the particulars stated above are true and correct.</li>
                <li>This invoice is system-generated and valid without physical signature.</li>
                <li>Kindly remit payment within 15 days from the date of issue.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="w-[320px] bg-slate-50 p-6 rounded-2xl border border-slate-200">
          <div className="space-y-2.5 invoice-ui-font">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-slate-400 font-black uppercase tracking-widest">Taxable Value</span>
              <span className="text-slate-800 font-black">Rs {totals.subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="space-y-1.5 py-2 border-t border-b border-slate-200/70">
              {formData.taxMode === 'intra' ? (
                <>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500 font-bold">GST ({formData.gstRate}%)</span>
                    <span className="text-slate-700 font-black">Rs {totals.gstAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500 font-bold">CGST ({(formData.gstRate / 2).toFixed(1)}%)</span>
                    <span className="text-slate-700 font-black">Rs {totals.cgstAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500 font-bold">SGST ({(formData.gstRate / 2).toFixed(1)}%)</span>
                    <span className="text-slate-700 font-black">Rs {totals.sgstAmount.toLocaleString('en-IN')}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-500 font-bold">IGST ({formData.gstRate}%)</span>
                  <span className="text-slate-700 font-black">Rs {totals.igstAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Grand Total</span>
              <span className="text-2xl font-black text-slate-900">Rs {totals.total.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center py-2 text-xs border-t border-slate-200">
              <span className="text-emerald-500 font-black uppercase tracking-widest">Amount Received</span>
              <span className="text-emerald-600 font-black">Rs {formData.paidAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center pt-4 border-t-2 border-slate-900">
              <span className="text-xs font-black text-slate-900 uppercase tracking-widest">Amount Due</span>
              <span className="text-3xl font-black text-indigo-600 tracking-tighter">Rs {totals.balanceDue.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="mt-12 text-center invoice-ui-font">
            <div className="w-full h-px bg-slate-200 mb-3"></div>
            <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Authorized Signatory</p>
            <p className="text-[10px] font-black text-slate-800 uppercase tracking-tighter">{vendorDetails.name}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-full mx-auto space-y-10 pb-20">
      <style>{`
        @media screen { .print-doc-container { display: none !important; } }
        @media print {
          .no-print { display: none !important; }
          .print-doc-container { display: block !important; background: white !important; }
          body { background: white !important; }
          .invoice-paper { border: none !important; box-shadow: none !important; padding: 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; }
          @page { size: auto; margin: 0; }
        }
      `}</style>
      <div className="print-doc-container"><InvoicePaper /></div>
      {isPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-[2.5rem] w-full max-w-5xl max-h-[95vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white">
              <div>
                <h3 className="text-xl font-bold uppercase tracking-tighter">Document Final Preview</h3>
                <p className="text-slate-400 text-sm">Review before printing {formData.invoiceNumber}</p>
              </div>
              <div className="flex items-center gap-4">
                <button onClick={handleDownloadPDF} className="bg-indigo-600 text-white px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all">Confirm & Print</button>
                <button onClick={() => setIsPreviewOpen(false)} className="p-3 hover:bg-white/10 rounded-xl transition-colors">X</button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 p-10 overflow-y-auto flex justify-center items-start">
              <div className="origin-top transform scale-[0.85] lg:scale-[0.95]"><InvoicePaper /></div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="px-10 py-8 border-b border-slate-100 flex flex-wrap justify-between items-center bg-slate-50/50 gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase leading-none">Invoice Command Center</h1>
            <p className="text-xs text-slate-400 font-bold mt-2 uppercase tracking-widest">Drafting � Distribution � Manual Creation</p>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <button onClick={() => setShowConfig(!showConfig)} className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${showConfig ? 'bg-slate-900 text-white shadow-xl' : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-50'}`}>Configure Business</button>
            <button onClick={() => setIsPreviewOpen(true)} className="bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-[2rem] text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">Full Preview</button>
            <button onClick={handleDownloadPDF} disabled={isDownloading || !formData.clientName || lineItems.some((i) => !i.description)} className={`bg-indigo-600 text-white px-10 py-4 rounded-[2rem] text-xs font-black uppercase tracking-widest transition-all ${isDownloading ? 'bg-slate-800' : 'hover:bg-indigo-700'} disabled:opacity-50`}>
              {isDownloading ? 'GENERATING...' : 'DOWNLOAD PDF'}
            </button>
            <button
              onClick={handleGenerateInvoice}
              disabled={isGenerating}
              className="bg-emerald-600 text-white px-8 py-4 rounded-[2rem] text-xs font-black uppercase tracking-widest transition-all hover:bg-emerald-700 disabled:opacity-50"
            >
              {isGenerating ? 'Saving...' : 'Generate'}
            </button>
            <button
              onClick={handleShareWhatsApp}
              disabled={!savedInvoice}
              title="Share on WhatsApp"
              className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-emerald-50 text-emerald-600 transition-all hover:bg-emerald-600 hover:text-white disabled:opacity-40"
            >
              <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.653a11.883 11.883 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
            </button>
            <button
              onClick={handleShareEmail}
              disabled={!savedInvoice}
              title="Share via Email"
              className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-indigo-50 text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white disabled:opacity-40"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            </button>
          </div>
        </div>
        {generateMessage && (
          <div className={`px-10 py-4 border-b text-[11px] font-black uppercase tracking-widest ${savedInvoice ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-rose-100 bg-rose-50 text-rose-600'}`}>
            {generateMessage}
          </div>
        )}

        {showConfig && (
          <div className="bg-slate-900 p-12 text-white grid grid-cols-1 md:grid-cols-2 gap-12 border-b border-white/5">
            <div className="space-y-8">
              <h3 className="text-xs font-black uppercase tracking-widest text-indigo-400">Vendor Profile</h3>
              <div className="grid grid-cols-3 gap-6">
                <ConfigField label="Entity Name" name="name" value={vendorDetails.name} onChange={handleVendorChange} dark />
                <ConfigField label="GST Number" name="gstNumber" value={vendorDetails.gstNumber} onChange={handleVendorChange} dark />
                <ConfigField label="CIN Number" name="cinNumber" value={vendorDetails.cinNumber} onChange={handleVendorChange} dark />
              </div>
              <ConfigField label="Full Office Address" name="address" value={vendorDetails.address} onChange={handleVendorChange} dark isTextArea />
            </div>
            <div className="space-y-8">
              <h3 className="text-xs font-black uppercase tracking-widest text-emerald-400">Financial Setup</h3>
              <div className="grid grid-cols-2 gap-6">
                <ConfigField label="Account Holder" name="accountName" value={bankDetails.accountName} onChange={handleBankChange} dark />
                <ConfigField label="A/c Number" name="accountNumber" value={bankDetails.accountNumber} onChange={handleBankChange} dark />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <ConfigField label="Bank Name" name="bankName" value={bankDetails.bankName} onChange={handleBankChange} dark />
                <ConfigField label="IFSC Code" name="ifscCode" value={bankDetails.ifscCode} onChange={handleBankChange} dark />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <ConfigField label="Branch Name" name="branchName" value={bankDetails.branchName} onChange={handleBankChange} dark />
                <ConfigField label="Account Type" name="accountType" value={bankDetails.accountType} onChange={handleBankChange} dark />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <ConfigField label="SWIFT / BIC" name="swiftCode" value={bankDetails.swiftCode} onChange={handleBankChange} dark />
                <ConfigField label="IBAN" name="iban" value={bankDetails.iban} onChange={handleBankChange} dark />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <ConfigField label="Routing / ABA" name="routingCode" value={bankDetails.routingCode} onChange={handleBankChange} dark />
                <ConfigField label="Beneficiary Address" name="beneficiaryAddress" value={bankDetails.beneficiaryAddress} onChange={handleBankChange} dark />
              </div>
            </div>
          </div>
        )}

        <div className="p-12 space-y-12 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <input name="clientName" value={formData.clientName} onChange={handleInputChange} placeholder="Client Business Name" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <input name="invoiceNumber" value={formData.invoiceNumber} onChange={handleInputChange} placeholder="Invoice Number" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <input name="clientGst" value={formData.clientGst} onChange={handleInputChange} placeholder="Client GSTIN" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <input name="clientEmail" value={formData.clientEmail} onChange={handleInputChange} placeholder="Client Email" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <input name="clientPhone" value={formData.clientPhone} onChange={handleInputChange} placeholder="Client Contact" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <select name="taxMode" value={formData.taxMode} onChange={handleInputChange} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold"><option value="intra">Intra-State (CGST+SGST)</option><option value="inter">Inter-State (IGST)</option></select>
            <input type="number" name="gstRate" value={formData.gstRate} onChange={handleInputChange} placeholder="GST %" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
            <input type="number" name="paidAmount" value={formData.paidAmount || ''} onChange={handleInputChange} placeholder="Paid Amount" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold" />
          </div>
          <textarea name="clientAddress" value={formData.clientAddress} onChange={handleInputChange} rows={3} placeholder="Registered Billing Address" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold resize-none" />

          <div className="bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm">
            <table className="w-full">
              <thead className="bg-slate-50/50 border-b border-slate-100">
                <tr>
                  <th className="text-left px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Particulars</th>
                  <th className="text-center px-4 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">HSN/SAC</th>
                  <th className="text-right px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Amount (Rs)</th>
                  <th className="w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lineItems.map((item) => (
                  <tr key={item.id} className="group hover:bg-slate-50/50 transition-all">
                    <td className="px-8 py-6"><input value={item.description} onChange={(e) => updateLineItem(item.id, 'description', e.target.value)} placeholder="Description..." className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-800" /></td>
                    <td className="px-4 py-6"><input value={item.hsn} onChange={(e) => updateLineItem(item.id, 'hsn', e.target.value)} className="w-full text-center bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-800" /></td>
                    <td className="px-8 py-6 text-right"><input type="number" value={item.amount || ''} onChange={(e) => updateLineItem(item.id, 'amount', parseFloat(e.target.value) || 0)} className="w-full text-right bg-transparent border-none focus:ring-0 text-sm font-black text-slate-900" /></td>
                    <td className="pr-4"><button onClick={() => removeLineItem(item.id)} className="text-slate-200 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all">X</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={addLineItem} className="px-8 py-6 text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-colors w-full border-t border-slate-50">+ Add Line Item</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ConfigField: React.FC<{ label: string; name: string; value: string; onChange: any; dark?: boolean; isTextArea?: boolean }> = ({ label, name, value, onChange, dark, isTextArea }) => (
  <div className="space-y-2 flex-1">
    <label className={`text-[9px] font-black uppercase tracking-[0.25em] ml-1 ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{label}</label>
    {isTextArea ? (
      <textarea name={name} value={value} onChange={onChange} rows={3} className={`w-full rounded-2xl px-6 py-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none ${dark ? 'bg-white/5 border-white/10 text-white placeholder:text-white/20' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
    ) : (
      <input type="text" name={name} value={value} onChange={onChange} className={`w-full rounded-2xl px-6 py-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all ${dark ? 'bg-white/5 border-white/10 text-white placeholder:text-white/20' : 'bg-slate-50 border-slate-200 text-slate-800'}`} />
    )}
  </div>
);
