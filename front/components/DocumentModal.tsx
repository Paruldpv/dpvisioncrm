import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AgreementDocumentData, Contact, Deal, DocType, ProposalDocumentData } from '../types';
import { generateDocument } from '../utils/documentGenerator';
import { INITIAL_CONTACTS, OUR_BUSINESS_DETAILS } from '../constants';
import { CompanyLogo } from './Logo';
import { saveDealAgreement, saveDealProposal } from '../services/crmService';

interface DocumentModalProps {
  deal: Deal;
  onClose: () => void;
  initialTab?: DocType;
  autoPrint?: boolean;
  readOnly?: boolean;
  onDocumentSaved?: (type: Extract<DocType, 'Proposal' | 'Agreement'>, deal: Deal) => void;
}

type ProposalFormData = ProposalDocumentData;
type AgreementFormData = AgreementDocumentData;

const buildProposalStorageKey = (dealId: string) => `dpvision:proposal:${dealId}`;

const formatLongDate = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatShortDate = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const splitLines = (value: string) =>
  value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);

const formatAgreementDate = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.getDate();
  const suffix = (() => {
    if (day >= 11 && day <= 13) return 'th';
    switch (day % 10) {
      case 1:
        return 'st';
      case 2:
        return 'nd';
      case 3:
        return 'rd';
      default:
        return 'th';
    }
  })();
  const monthYear = date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  return `${day}${suffix} day of ${monthYear}`;
};

const defaultProposalForm = (deal: Deal, client?: Contact): ProposalFormData => {
  const today = new Date();
  const validTill = new Date(today);
  validTill.setDate(today.getDate() + 5);
  const title = deal.title?.trim() || deal.company?.trim() || 'Sales & Marketing CRM System';
  const projectName = client?.projectName?.trim() || '';

  return {
    recipientName: client?.name || deal.contactName || '',
    recipientDesignation: 'Kind Attn:',
    clientCompany: client?.company || deal.company || '',
    recipientAddress: client?.address || 'Jagpur, Odisha, India',
    recipientEmail: client?.email || '',
    recipientPhone: client?.phone || '',
    referenceNo: `OMW${String(deal.id).replace(/\D/g, '').padStart(5, '0') || '14952'}`,
    quoteDate: today.toISOString().split('T')[0],
    validTill: validTill.toISOString().split('T')[0],
    executiveName: 'Sumonta Paul',
    executivePhone: '9830911368',
    executiveAltPhone: '8240797233',
    executiveEmail: 'crashbarrier@onwireproducts.in',
    quotationTitle: projectName ? `Quotation - ${projectName}` : 'Quotation -',
    preparedFor: client?.company || deal.company || '',
    preparedBy: OUR_BUSINESS_DETAILS.name,
    preparedDateLabel: formatLongDate(today.toISOString().split('T')[0]),
    projectOverview:
      `This quotation is for the development of a ${title} designed to manage customer inquiries, lead allocation, follow-ups, quotations, and invoice generation. The system will help streamline the sales pipeline and improve lead conversion efficiency.`,
    scopeOfWork: [
      'Lead Management System',
      'Lead capture from new inquiries including email',
      'Lead allocation based on product category',
      'Lead assignment to salespersons',
      'Follow-up tracking and reminders',
      'Customer inquiry tracking',
      'Quotation creation and management',
      'Proforma invoice generation',
      'Automated reminders for follow-ups and pending actions',
    ].join('\n'),
    costDescription: `${title} Development`,
    costAmount: `Rs ${deal.value.toLocaleString('en-IN')} + GST`,
    timeline: 'Total Estimated Duration: 4 - 6 Weeks',
    paymentTerms: ['50% Advance Payment', '50% Before Final Deployment'].join('\n'),
    supportTerms: ['60 Days Free Support'].join('\n'),
    exclusions: [
      'WhatsApp API charges',
      'Cloud hosting charges & Server',
      'SMS gateway fees',
      'Third-party AI API subscription costs',
      'Email charges',
    ].join('\n'),
  };
};

const defaultAgreementForm = (deal: Deal, client?: Contact): AgreementFormData => {
  const today = new Date();
  return {
    agreementDate: today.toISOString().split('T')[0],
    clientName: client?.company || deal.company || '',
    clientAddress: client?.address || '',
    clientGst: client?.gstNumber || '',
    clientReferenceNo: '',
    scopeOfServices:
      'DPVision shall provide software development, data analytics, automation, AI/ML solutions, dashboards, platforms, and related consulting services ("Services") as detailed in the approved proposal, quotation, or work order.',
    projectExecution:
      'The Client shall provide timely inputs, approvals, infrastructure access, and data. Delays attributable to the Client shall extend delivery timelines without penalty to DPVision.',
    feesPayment: [
      'Payments shall be as per the approved quotation.',
      'All fees are non-refundable.',
      'Delay in payment beyond 7 days shall attract interest at 18% per annum.',
    ].join('\n'),
    ipRights: [
      'All software, source code, algorithms, workflows, architecture, dashboards, documentation, models, APIs, frameworks, and derivative works shall remain the exclusive intellectual property of DPVision unless explicitly transferred in writing.',
      'The Client is granted a limited, non-exclusive, non-transferable, revocable license to use the software solely for its internal business purposes.',
      'The Client shall not copy, reverse engineer, decompile, sublicense, lease, sub-lease, sell, resell, assign, distribute, or commercially exploit the software without prior written consent from DPVision.',
    ].join('\n'),
    restrictions: [
      'Sell or resell DPVision software or solutions.',
      'Lease or sub-lease the software.',
      'Offer the software as SaaS / PaaS / resale offering.',
      'White-label or rebrand the solution without explicit written authorization from DPVision.',
    ].join('\n'),
    confidentiality:
      'Both parties shall maintain strict confidentiality of proprietary information, trade secrets, data, pricing, architecture, and client information.',
    dataProtection: [
      'Information Technology Act, 2000',
      'Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011',
      'Digital Personal Data Protection Act, 2023',
      'The Client shall ensure lawful usage of data and indemnify DPVision against violations.',
    ].join('\n'),
    warranty:
      'All software and services are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind.',
    limitation: "DPVision's liability shall not exceed the fees paid by the Client in the preceding 3 months.",
    indemnity:
      'The Client agrees to indemnify DPVision against claims arising from misuse, unauthorized resale, data violations, or breach of this Agreement.',
    termination:
      'DPVision may terminate this Agreement immediately upon breach, non-payment, or IP violation. No refunds shall be applicable.',
    forceMajeure: 'Neither party shall be liable for delays due to events beyond reasonable control.',
    governingLaw: 'This Agreement shall be governed by Indian laws. Courts of India shall have exclusive jurisdiction.',
    entireAgreement:
      'This Agreement constitutes the entire understanding between the parties and supersedes all prior communications.',
  };
};

const hydrateAgreementFromProposal = (
  agreement: AgreementFormData,
  proposal?: ProposalFormData | null,
  client?: Contact,
): AgreementFormData => {
  if (!proposal) return agreement;

  const proposalPaymentTerms = splitLines(proposal.paymentTerms);
  const proposalSupportTerms = splitLines(proposal.supportTerms);
  const nextFeesPayment = proposalPaymentTerms.length
    ? proposalPaymentTerms.map((item) => item.replace(/\.$/, '')).join('\n')
    : agreement.feesPayment;

  const scopeSummary = proposal.quotationTitle?.trim() || proposal.costDescription?.trim() || proposal.projectOverview?.trim();

  return {
    ...agreement,
    clientName: proposal.clientCompany || agreement.clientName,
    clientAddress: proposal.recipientAddress || agreement.clientAddress,
    clientGst: client?.gstNumber || agreement.clientGst,
    clientReferenceNo: proposal.referenceNo || agreement.clientReferenceNo,
    scopeOfServices: scopeSummary
      ? `DPVision shall provide ${scopeSummary} and all related implementation, deployment, and support services as approved in the quotation and work order.`
      : agreement.scopeOfServices,
    projectExecution: proposal.timeline
      ? `Project execution will follow the approved quotation timeline: ${proposal.timeline}. The Client shall provide all timely approvals, content, access, and required business inputs for delivery.`
      : agreement.projectExecution,
    feesPayment: nextFeesPayment,
    confidentiality: proposal.recipientName
      ? `Both parties, including ${proposal.recipientName} and DPVision, shall maintain strict confidentiality of proprietary information, commercial terms, and implementation details.`
      : agreement.confidentiality,
    termination: proposal.validTill
      ? `DPVision may terminate this Agreement immediately upon breach, non-payment, or IP violation. Commercial validity and proposal acceptance shall align with the quotation validity up to ${formatShortDate(proposal.validTill)}.`
      : agreement.termination,
  };
};

const FormInput: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  disabled?: boolean;
}> = ({ label, value, onChange, type = 'text', disabled = false }) => (
  <label className="block space-y-2">
    <span className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</span>
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition-all focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 ${
        disabled ? 'cursor-not-allowed bg-slate-100 text-slate-500' : ''
      }`}
    />
  </label>
);

const FormTextarea: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
  helper?: string;
  disabled?: boolean;
}> = ({ label, value, onChange, rows, helper, disabled = false }) => (
  <label className="block space-y-2">
    <div className="flex items-center justify-between px-1">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</span>
      {helper && <span className="text-[10px] font-bold text-slate-300">{helper}</span>}
    </div>
    <textarea
      rows={rows}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={`w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-800 outline-none transition-all focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 ${
        disabled ? 'cursor-not-allowed bg-slate-100 text-slate-500' : ''
      }`}
    />
  </label>
);

const InfoRow: React.FC<{ label: string; value: string; last?: boolean; valueClassName?: string }> = ({
  label,
  value,
  last = false,
  valueClassName = '',
}) => (
  <div className={`grid grid-cols-[0.9fr_1.4fr] ${last ? '' : 'border-b border-slate-300'}`}>
    <div className="bg-slate-100 px-4 py-3 font-black">{label}</div>
    <div
      className={`px-4 py-3 leading-6 break-words ${valueClassName}`}
      style={valueClassName.includes('whitespace-nowrap') ? undefined : { overflowWrap: 'anywhere' }}
    >
      {value || '-'}
    </div>
  </div>
);

export const DocumentModal: React.FC<DocumentModalProps> = ({
  deal,
  onClose,
  initialTab = 'Proposal',
  autoPrint = false,
  readOnly = false,
  onDocumentSaved,
}) => {
  const [activeTab, setActiveTab] = useState<DocType>(initialTab);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [client, setClient] = useState<Contact | undefined>();
  const [isEditMode, setIsEditMode] = useState(!readOnly);
  const [proposalForm, setProposalForm] = useState<ProposalFormData>(() => defaultProposalForm(deal));
  const [submittedProposal, setSubmittedProposal] = useState<ProposalFormData | null>(null);
  const [agreementForm, setAgreementForm] = useState<AgreementFormData>(() => defaultAgreementForm(deal));
  const [submittedAgreement, setSubmittedAgreement] = useState<AgreementFormData | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusTone, setStatusTone] = useState<'success' | 'error'>('success');
  const [savingProposal, setSavingProposal] = useState(false);
  const [savingAgreement, setSavingAgreement] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const didAutoPrintRef = useRef(false);
  const [exporting, setExporting] = useState(false);
  const proposalStorageKey = useMemo(() => buildProposalStorageKey(deal.id), [deal.id]);
  const agreementStorageKey = useMemo(() => `dpvision:agreement:${deal.id}`, [deal.id]);

  useEffect(() => {
    const found = INITIAL_CONTACTS.find((contact) => contact.name === deal.contactName || contact.company === deal.company);
    setClient(found);
  }, [deal]);

  useEffect(() => {
    const baseProposal = defaultProposalForm(deal, client);
    let nextProposal = baseProposal;
    const baseAgreement = defaultAgreementForm(deal, client);
    let nextAgreement = baseAgreement;

    if (deal.proposalDocument) {
      nextProposal = { ...baseProposal, ...deal.proposalDocument };
    } else if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(proposalStorageKey);
      if (stored) {
        try {
          nextProposal = { ...baseProposal, ...JSON.parse(stored) };
        } catch {
          nextProposal = baseProposal;
        }
      }
    }

    if (deal.agreementDocument) {
      nextAgreement = { ...baseAgreement, ...deal.agreementDocument };
    } else if (typeof window !== 'undefined') {
      const storedAgreement = window.localStorage.getItem(agreementStorageKey);
      if (storedAgreement) {
        try {
          nextAgreement = { ...baseAgreement, ...JSON.parse(storedAgreement) };
        } catch {
          nextAgreement = baseAgreement;
        }
      }
    }

    nextAgreement = hydrateAgreementFromProposal(nextAgreement, nextProposal, client);

    setProposalForm(nextProposal);
    setSubmittedProposal(deal.proposalDocument ? nextProposal : initialTab === 'Proposal' && autoPrint ? nextProposal : null);
    setAgreementForm(nextAgreement);
    setSubmittedAgreement(deal.agreementDocument ? nextAgreement : initialTab === 'Agreement' && autoPrint ? nextAgreement : null);
    setActiveTab(initialTab);
    setContent('');
    setIsEditMode(!readOnly);
    setStatusMessage('');
    didAutoPrintRef.current = false;
  }, [deal, client, proposalStorageKey, agreementStorageKey, initialTab, autoPrint, readOnly]);

  useEffect(() => {
    if (activeTab === 'Agreement') {
      setAgreementForm((prev) => hydrateAgreementFromProposal(prev, submittedProposal || proposalForm, client));
    }
  }, [activeTab, submittedProposal, proposalForm, client]);

  useEffect(() => {
    if (!statusMessage) return;
    const timeoutId = window.setTimeout(() => setStatusMessage(''), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [statusMessage]);

  useEffect(() => {
    if (autoPrint && activeTab === 'Proposal' && submittedProposal && !didAutoPrintRef.current) {
      didAutoPrintRef.current = true;
      window.setTimeout(() => window.print(), 500);
    }
  }, [activeTab, autoPrint, submittedProposal]);

  useEffect(() => {
    if (autoPrint && activeTab === 'Agreement' && submittedAgreement && !didAutoPrintRef.current) {
      didAutoPrintRef.current = true;
      window.setTimeout(() => window.print(), 500);
    }
    if (autoPrint && activeTab === 'Invoice' && content && !loading && !didAutoPrintRef.current) {
      didAutoPrintRef.current = true;
      window.setTimeout(() => window.print(), 500);
    }
  }, [activeTab, autoPrint, content, loading, submittedAgreement]);

  useEffect(() => {
    const adjustHeight = () => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
      }
    };

    const timeoutId = window.setTimeout(adjustHeight, 0);
    return () => window.clearTimeout(timeoutId);
  }, [content, activeTab, isEditMode]);

  const handleProposalInputChange = (field: keyof ProposalFormData, value: string) => {
    setProposalForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleProposalSubmit = async () => {
    setSavingProposal(true);
    setStatusMessage('');
    try {
      const nextStage = submittedAgreement || deal.agreementDocument || deal.agreementPdf ? 'Negotiation' : 'Proposal';
      const savedDeal = await saveDealProposal(deal.id, proposalForm, nextStage);
      setSubmittedProposal(proposalForm);
      setAgreementForm((prev) => hydrateAgreementFromProposal(prev, proposalForm, client));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(proposalStorageKey, JSON.stringify(proposalForm));
      }
      setStatusTone('success');
      setStatusMessage('The quotation is successfully saved.');
      onDocumentSaved?.('Proposal', savedDeal);
    } catch (error) {
      setStatusTone('error');
      setStatusMessage(error instanceof Error ? error.message : 'Failed to save quotation.');
    } finally {
      setSavingProposal(false);
    }
  };

  const handleAgreementInputChange = (field: keyof AgreementFormData, value: string) => {
    setAgreementForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAgreementSubmit = async () => {
    const preparedAgreement = hydrateAgreementFromProposal(agreementForm, submittedProposal || proposalForm, client);
    setSavingAgreement(true);
    setStatusMessage('');
    try {
      const savedDeal = await saveDealAgreement(deal.id, preparedAgreement);
      setAgreementForm(preparedAgreement);
      setSubmittedAgreement(preparedAgreement);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(agreementStorageKey, JSON.stringify(preparedAgreement));
      }
      setStatusTone('success');
      setStatusMessage('The agreement is successfully saved.');
      onDocumentSaved?.('Agreement', savedDeal);
    } catch (error) {
      setStatusTone('error');
      setStatusMessage(error instanceof Error ? error.message : 'Failed to save agreement.');
    } finally {
      setSavingAgreement(false);
    }
  };

  const handleGenerate = async () => {
    if (activeTab === 'Proposal') {
      await handleProposalSubmit();
      return;
    }

    setLoading(true);
    const result = await generateDocument(activeTab, deal, client);
    setContent(result || '');
    setLoading(false);
    setIsEditMode(!readOnly);
  };

  const loadTemplate = () => {
    if (activeTab === 'Proposal') {
      const baseProposal = defaultProposalForm(deal, client);
      setProposalForm(baseProposal);
      setSubmittedProposal(null);
      return;
    }
    if (activeTab === 'Agreement') {
      const baseAgreement = defaultAgreementForm(deal, client);
      setAgreementForm(baseAgreement);
      setSubmittedAgreement(null);
      return;
    }

    let template = '';
    if (activeTab === 'Invoice') {
      template = `
Key Features:
• Barcode-based Billing Software (Retail & Wholesale)
• Normal Discount & Family Discount Pricing
• WhatsApp Integration for Invoices & Follow-ups
• Up to 5 User Logins with Role-Based Access
• Customer & Vendor Data Management (Downloadable)
• Staff Management with Attendance, Commission & Salary Slip Generator
• Stock & Inventory Management with Low Stock Alerts
• Task Management with Follow-up Tracking
• Lead Management from Facebook, Instagram, Website & WhatsApp
• Lifetime Access to the Application

Demo & Model Access:
• CRM Core Demo: https://dp-crm-sample.vercel.app/
• Sales Pipeline Model: https://dp-crm-sample.vercel.app/pipeline

Commercials:
Description: ${deal.title}
Amount (INR): Rs ${deal.value.toLocaleString('en-IN')}
GST (18%): Rs ${(deal.value * 0.18).toLocaleString('en-IN')}
Total Payable Amount: Rs ${(deal.value * 1.18).toLocaleString('en-IN')}

Key Terms:
• One-time setup cost only. No recurring license charges.
• Lifetime access to the application is provided.
• Technical support will be provided post deployment.
• Third-party API charges are payable directly by the client.
      `.trim();
    }

    setContent(template);
    setIsEditMode(!readOnly);
    window.setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const buildExportFileName = () => {
    const proposal = submittedProposal || proposalForm;
    const baseName = activeTab === 'Proposal' ? proposal.clientCompany || deal.company : deal.company;
    const title = activeTab === 'Proposal' ? 'Quotation' : activeTab;
    const dateStamp = activeTab === 'Proposal' ? proposal.quoteDate : new Date().toISOString().split('T')[0];
    const raw = `${title}-${baseName}-${dateStamp}`.trim();
    const safe = raw.replace(/[^a-z0-9-_]+/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    return `${safe || 'document'}.pdf`;
  };

  const handlePrint = async () => {
    if (!exportRef.current || !canExport || exporting) return;
    setExporting(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const element = exportRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });

      const pdf = new jsPDF({ orientation: 'p', unit: 'px', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const marginTop = 40;
      const marginBottom = 40;
      const marginLeft = 36;
      const marginRight = 36;
      const usableWidth = pageWidth - marginLeft - marginRight;
      const scale = usableWidth / canvas.width;
      const maxSliceHeight = (pageHeight - marginTop - marginBottom) / scale;
      const pageCanvas = document.createElement('canvas');
      const pageContext = pageCanvas.getContext('2d');
      pageCanvas.width = canvas.width;

      const elementRect = element.getBoundingClientRect();
      const footerRect = footerRef.current?.getBoundingClientRect();
      const canvasScale = canvas.width / elementRect.width;
      const footerTop = footerRect ? (footerRect.top - elementRect.top) * canvasScale : null;
      const footerBottom = footerRect ? (footerRect.bottom - elementRect.top) * canvasScale : null;

      let pageIndex = 0;
      let currentY = 0;
      while (currentY < canvas.height) {
        let nextY = Math.min(currentY + maxSliceHeight, canvas.height);
        if (
          footerTop !== null &&
          footerBottom !== null &&
          currentY < footerTop &&
          nextY > footerTop &&
          nextY < footerBottom
        ) {
          nextY = footerTop;
        }

        const sliceHeight = Math.max(1, nextY - currentY);
        if (!pageContext) break;

        pageCanvas.height = sliceHeight;
        pageContext.clearRect(0, 0, pageCanvas.width, sliceHeight);
        pageContext.fillStyle = '#ffffff';
        pageContext.fillRect(0, 0, pageCanvas.width, sliceHeight);
        pageContext.drawImage(
          canvas,
          0,
          currentY,
          canvas.width,
          sliceHeight,
          0,
          0,
          pageCanvas.width,
          sliceHeight,
        );

        const imgData = pageCanvas.toDataURL('image/png');
        if (pageIndex > 0) pdf.addPage();
        const imgHeight = sliceHeight * scale;
        pdf.addImage(imgData, 'PNG', marginLeft, marginTop, usableWidth, imgHeight);

        currentY = nextY;
        pageIndex += 1;
      }

      pdf.save(buildExportFileName());
    } finally {
      setExporting(false);
    }
  };

  const canExport =
    activeTab === 'Proposal'
      ? Boolean(proposalForm)
      : activeTab === 'Agreement'
        ? Boolean(agreementForm)
        : Boolean(content);

  const shareViaWhatsApp = () => {
    const proposal = submittedProposal || proposalForm;
    const text =
      activeTab === 'Proposal'
        ? encodeURIComponent(
            `Quotation from ${OUR_BUSINESS_DETAILS.name}\n\nTitle: ${proposal.quotationTitle}\nClient: ${proposal.clientCompany}\nReference: ${proposal.referenceNo}\nDate: ${formatShortDate(proposal.quoteDate)}`,
          )
        : encodeURIComponent(
            `${activeTab} from ${OUR_BUSINESS_DETAILS.name}\n\nRegarding: ${deal.title}\nEntity: ${deal.company}\n\nPlease review the attached document for details.`,
          );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const shareViaEmail = () => {
    if (activeTab === 'Proposal') {
      const proposal = submittedProposal || proposalForm;
      const subject = encodeURIComponent(`${proposal.quotationTitle} - ${proposal.clientCompany}`);
      const body = encodeURIComponent(
        `Dear Team,\n\nPlease find the quotation details below:\nReference No: ${proposal.referenceNo}\nDate: ${formatShortDate(proposal.quoteDate)}\nValid Till: ${formatShortDate(proposal.validTill)}\n\nRegards,\n${proposal.executiveName}\n${OUR_BUSINESS_DETAILS.name}`,
      );
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      return;
    }

    const subject = encodeURIComponent(`${activeTab} - ${deal.company} - ${deal.title}`);
    const body = encodeURIComponent(
      `Dear Team,\n\nPlease find the ${activeTab} document for ${deal.title} attached for your review.\n\nRegards,\n${OUR_BUSINESS_DETAILS.name}`,
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const proposalPreview = proposalForm;
  const agreementPreview = hydrateAgreementFromProposal(agreementForm, submittedProposal || proposalForm, client);
  const scopeItems = splitLines(proposalPreview?.scopeOfWork || '');
  const paymentItems = splitLines(proposalPreview?.paymentTerms || '');
  const supportItems = splitLines(proposalPreview?.supportTerms || '');
  const exclusionItems = splitLines(proposalPreview?.exclusions || '');
  const recipientLines = splitLines(proposalPreview?.recipientAddress || '');
  const agreementFees = splitLines(agreementPreview?.feesPayment || '');
  const agreementIpRights = splitLines(agreementPreview?.ipRights || '');
  const agreementRestrictions = splitLines(agreementPreview?.restrictions || '');
  const agreementDataProtection = splitLines(agreementPreview?.dataProtection || '');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="relative flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl no-print">
        {statusMessage && (
          <div className="pointer-events-none absolute left-1/2 top-8 z-[110] -translate-x-1/2">
            <div
              className={`rounded-2xl border px-5 py-3 text-[11px] font-black uppercase tracking-widest shadow-2xl ${
                statusTone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-600'
              }`}
            >
              {statusMessage}
            </div>
          </div>
        )}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 p-6 text-white">
          <div className="flex items-center gap-4">
            <CompanyLogo variant="icon-only" className="h-10" />
            <div>
              <h3 className="text-xl font-bold uppercase tracking-tighter">Drafting Studio</h3>
              <p className="text-sm text-slate-400">Refining documents for {deal.company}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {activeTab !== 'Proposal' && content && (
              <button
                onClick={() => setIsEditMode(!isEditMode)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest transition-all ${
                  isEditMode ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                {isEditMode ? 'Editing Enabled' : 'Enable Editing'}
              </button>
            )}
            <button onClick={onClose} className="rounded-full p-2 transition-colors hover:bg-white/10">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-[360px] overflow-y-auto border-r border-slate-100 bg-slate-50 p-8 no-print">
            <div className="space-y-3">
              <p className="px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Document Category</p>
              {(['Proposal', 'Invoice', 'Agreement'] as DocType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    setActiveTab(type);
                    setContent('');
                    didAutoPrintRef.current = false;
                  }}
                  className={`w-full rounded-2xl px-5 py-3.5 text-left text-xs font-black uppercase tracking-widest transition-all ${
                    activeTab === type ? 'translate-x-1 bg-indigo-600 text-white shadow-xl shadow-indigo-200' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {type === 'Proposal' ? 'Quotation Letter' : type === 'Agreement' ? 'Service Agreement' : 'Invoice'}
                </button>
              ))}
            </div>

            {activeTab === 'Proposal' ? (
              <div className="mt-8 space-y-6 border-t border-slate-200 pt-8">
                <div className="space-y-4">
                  <p className="px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Quotation Form</p>
                  <FormInput label="Recipient Name" value={proposalForm.recipientName} onChange={(value) => handleProposalInputChange('recipientName', value)} disabled={readOnly} />
                  <FormInput label="Client Company" value={proposalForm.clientCompany} onChange={(value) => handleProposalInputChange('clientCompany', value)} disabled={readOnly} />
                  <FormTextarea label="Client Address" rows={3} value={proposalForm.recipientAddress} onChange={(value) => handleProposalInputChange('recipientAddress', value)} disabled={readOnly} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput label="Client Email" value={proposalForm.recipientEmail} onChange={(value) => handleProposalInputChange('recipientEmail', value)} disabled={readOnly} />
                    <FormInput label="Client Phone" value={proposalForm.recipientPhone} onChange={(value) => handleProposalInputChange('recipientPhone', value)} disabled={readOnly} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput label="Reference No" value={proposalForm.referenceNo} onChange={(value) => handleProposalInputChange('referenceNo', value)} disabled={readOnly} />
                    <FormInput type="date" label="Date" value={proposalForm.quoteDate} onChange={(value) => handleProposalInputChange('quoteDate', value)} disabled={readOnly} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput type="date" label="Valid Till" value={proposalForm.validTill} onChange={(value) => handleProposalInputChange('validTill', value)} disabled={readOnly} />
                    <FormInput label="Executive" value={proposalForm.executiveName} onChange={(value) => handleProposalInputChange('executiveName', value)} disabled={readOnly} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput label="Executive Phone" value={proposalForm.executivePhone} onChange={(value) => handleProposalInputChange('executivePhone', value)} disabled={readOnly} />
                    <FormInput label="Alt Phone" value={proposalForm.executiveAltPhone} onChange={(value) => handleProposalInputChange('executiveAltPhone', value)} disabled={readOnly} />
                  </div>
                  <FormInput label="Executive Email" value={proposalForm.executiveEmail} onChange={(value) => handleProposalInputChange('executiveEmail', value)} disabled={readOnly} />
                  <FormInput label="Quotation Title" value={proposalForm.quotationTitle} onChange={(value) => handleProposalInputChange('quotationTitle', value)} disabled={readOnly} />
                  <FormInput label="Prepared For" value={proposalForm.preparedFor} onChange={(value) => handleProposalInputChange('preparedFor', value)} disabled={readOnly} />
                  <FormInput label="Prepared By" value={proposalForm.preparedBy} onChange={(value) => handleProposalInputChange('preparedBy', value)} disabled={readOnly} />
                  <FormInput label="Prepared Date Text" value={proposalForm.preparedDateLabel} onChange={(value) => handleProposalInputChange('preparedDateLabel', value)} disabled={readOnly} />
                  <FormTextarea label="Project Overview" rows={5} value={proposalForm.projectOverview} onChange={(value) => handleProposalInputChange('projectOverview', value)} disabled={readOnly} />
                  <FormTextarea label="Scope of Work" helper="One point per line" rows={7} value={proposalForm.scopeOfWork} onChange={(value) => handleProposalInputChange('scopeOfWork', value)} disabled={readOnly} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput label="Cost Description" value={proposalForm.costDescription} onChange={(value) => handleProposalInputChange('costDescription', value)} disabled={readOnly} />
                    <FormInput label="Amount" value={proposalForm.costAmount} onChange={(value) => handleProposalInputChange('costAmount', value)} disabled={readOnly} />
                  </div>
                  <FormTextarea label="Timeline" rows={2} value={proposalForm.timeline} onChange={(value) => handleProposalInputChange('timeline', value)} disabled={readOnly} />
                  <FormTextarea label="Payment Terms" helper="One point per line" rows={4} value={proposalForm.paymentTerms} onChange={(value) => handleProposalInputChange('paymentTerms', value)} disabled={readOnly} />
                  <FormTextarea label="Support & AMC" helper="One point per line" rows={5} value={proposalForm.supportTerms} onChange={(value) => handleProposalInputChange('supportTerms', value)} disabled={readOnly} />
                  <FormTextarea label="Exclusions" helper="One point per line" rows={5} value={proposalForm.exclusions} onChange={(value) => handleProposalInputChange('exclusions', value)} disabled={readOnly} />
                </div>

                {!readOnly && (
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <button
                      onClick={() => void handleProposalSubmit()}
                      disabled={savingProposal}
                      className="w-full rounded-2xl bg-indigo-600 px-6 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingProposal ? 'Saving...' : 'Submit Proposal'}
                    </button>
                    <button
                      onClick={loadTemplate}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-900 transition-all hover:bg-slate-100 active:scale-95"
                    >
                      Reset Form
                    </button>
                  </div>
                )}
              </div>
            ) : activeTab === 'Agreement' ? (
              <div className="mt-8 space-y-6 border-t border-slate-200 pt-8">
                <div className="space-y-4">
                  <p className="px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Agreement Details</p>
                  <FormInput type="date" label="Agreement Date" value={agreementForm.agreementDate} onChange={(value) => handleAgreementInputChange('agreementDate', value)} disabled={readOnly} />
                  <FormInput label="Client Name" value={agreementForm.clientName} onChange={(value) => handleAgreementInputChange('clientName', value)} disabled={readOnly} />
                  <FormTextarea label="Client Address" rows={3} value={agreementForm.clientAddress} onChange={(value) => handleAgreementInputChange('clientAddress', value)} disabled={readOnly} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormInput label="Client GST" value={agreementForm.clientGst} onChange={(value) => handleAgreementInputChange('clientGst', value)} disabled={readOnly} />
                    <FormInput label="Reference No" value={agreementForm.clientReferenceNo} onChange={(value) => handleAgreementInputChange('clientReferenceNo', value)} disabled={readOnly} />
                  </div>
                  <FormTextarea label="Scope of Services" rows={4} value={agreementForm.scopeOfServices} onChange={(value) => handleAgreementInputChange('scopeOfServices', value)} disabled={readOnly} />
                  <FormTextarea label="Project Execution" rows={3} value={agreementForm.projectExecution} onChange={(value) => handleAgreementInputChange('projectExecution', value)} disabled={readOnly} />
                  <FormTextarea label="Fees & Payment Terms" helper="One point per line" rows={4} value={agreementForm.feesPayment} onChange={(value) => handleAgreementInputChange('feesPayment', value)} disabled={readOnly} />
                  <FormTextarea label="Intellectual Property Rights" helper="One point per line" rows={5} value={agreementForm.ipRights} onChange={(value) => handleAgreementInputChange('ipRights', value)} disabled={readOnly} />
                  <FormTextarea label="Restrictions" helper="One point per line" rows={4} value={agreementForm.restrictions} onChange={(value) => handleAgreementInputChange('restrictions', value)} disabled={readOnly} />
                  <FormTextarea label="Confidentiality" rows={2} value={agreementForm.confidentiality} onChange={(value) => handleAgreementInputChange('confidentiality', value)} disabled={readOnly} />
                  <FormTextarea label="Data Protection & IT Law" helper="One point per line" rows={4} value={agreementForm.dataProtection} onChange={(value) => handleAgreementInputChange('dataProtection', value)} disabled={readOnly} />
                  <FormTextarea label="Warranty Disclaimer" rows={2} value={agreementForm.warranty} onChange={(value) => handleAgreementInputChange('warranty', value)} disabled={readOnly} />
                  <FormTextarea label="Limitation of Liability" rows={2} value={agreementForm.limitation} onChange={(value) => handleAgreementInputChange('limitation', value)} disabled={readOnly} />
                  <FormTextarea label="Indemnity" rows={2} value={agreementForm.indemnity} onChange={(value) => handleAgreementInputChange('indemnity', value)} disabled={readOnly} />
                  <FormTextarea label="Termination" rows={2} value={agreementForm.termination} onChange={(value) => handleAgreementInputChange('termination', value)} disabled={readOnly} />
                  <FormTextarea label="Force Majeure" rows={2} value={agreementForm.forceMajeure} onChange={(value) => handleAgreementInputChange('forceMajeure', value)} disabled={readOnly} />
                  <FormTextarea label="Governing Law" rows={2} value={agreementForm.governingLaw} onChange={(value) => handleAgreementInputChange('governingLaw', value)} disabled={readOnly} />
                  <FormTextarea label="Entire Agreement" rows={2} value={agreementForm.entireAgreement} onChange={(value) => handleAgreementInputChange('entireAgreement', value)} disabled={readOnly} />
                </div>

                {!readOnly && (
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <button
                      onClick={() => void handleAgreementSubmit()}
                      disabled={savingAgreement}
                      className="w-full rounded-2xl bg-indigo-600 px-6 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingAgreement ? 'Saving...' : 'Submit Agreement'}
                    </button>
                    <button
                      onClick={loadTemplate}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-900 transition-all hover:bg-slate-100 active:scale-95"
                    >
                      Reset Form
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-8 space-y-4 border-t border-slate-200 pt-8">
                <p className="mb-1 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Creation Tools</p>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Drafting...' : 'AI Magic Draft'}
                </button>
                <button
                  onClick={loadTemplate}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-900 shadow-sm transition-all hover:bg-slate-100 active:scale-95"
                >
                  Start from Template
                </button>
              </div>
            )}

            {canExport && (
              <div className="mt-8 space-y-3 border-t border-slate-200 pt-8">
                <p className="px-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Export & Share</p>
                <button
                  onClick={handlePrint}
                  disabled={!canExport || exporting}
                  className={`flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-[10px] font-black uppercase tracking-widest shadow-lg transition-all active:scale-95 ${
                    canExport && !exporting ? 'bg-slate-900 text-white hover:bg-slate-800' : 'cursor-not-allowed bg-slate-200 text-slate-400'
                  }`}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  {exporting ? 'Exporting...' : 'Print / Export PDF'}
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={shareViaWhatsApp}
                    className="rounded-2xl border border-emerald-100 bg-emerald-50 py-3.5 text-[10px] font-black uppercase tracking-widest text-emerald-600 transition-all hover:bg-emerald-600 hover:text-white"
                  >
                    WhatsApp
                  </button>
                  <button
                    onClick={shareViaEmail}
                    className="rounded-2xl border border-indigo-100 bg-indigo-50 py-3.5 text-[10px] font-black uppercase tracking-widest text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white"
                  >
                    Email
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-1 items-start justify-center overflow-y-auto bg-slate-200/50 p-10">
            <div
              ref={exportRef}
              className={`invoice-paper relative flex min-h-[1120px] w-full max-w-[900px] flex-col border border-slate-300 bg-white shadow-2xl ${loading ? 'pointer-events-none opacity-50' : ''}`}
            >
              {activeTab === 'Proposal' ? (
                proposalPreview ? (
                  <>
                    <div className="min-h-[1120px] border-b border-dashed border-slate-300 px-14 pt-10 pb-12">
                      <div className="mb-10 flex justify-center">
                        <div className="flex flex-col items-center text-center">
                          <div className="mb-2">
                            <CompanyLogo variant="icon-only" className="h-24" />
                          </div>
                          <span className="text-5xl font-black leading-none tracking-tight text-[#005B64]">DP Vision</span>
                          <span className="mt-3 mr-[-0.5em] text-2xl font-black uppercase tracking-[0.5em] text-[#F5821F]">Analytics</span>
                          <span className="mt-2 border-b-2 border-[#4B46D9] pb-2 text-[18px] font-black uppercase tracking-[0.28em] text-[#4B46D9]">
                            Official Quotation
                          </span>
                          <span className="mt-4 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">
                            Where Data & Automation Meets Vision.
                          </span>
                        </div>
                      </div>

                      <div className="mb-10 h-[2px] w-full bg-[#F5821F]" />

                      <div className="mx-auto mb-10 max-w-[760px] space-y-5 text-center">
                        <div className="space-y-3">
                          <h2 className="text-[20px] font-black text-slate-900">{proposalPreview.quotationTitle}</h2>
                          <p className="text-[18px] font-black text-slate-900">
                            Prepared For: <span className="bg-slate-100 px-1 text-[#24406B]">{proposalPreview.preparedFor}</span>
                          </p>
                        </div>
                        <p className="text-[18px] font-black text-slate-900">Prepared By: {proposalPreview.preparedBy}</p>
                        <p className="text-[18px] font-black text-slate-900">Date: {proposalPreview.preparedDateLabel}</p>
                      </div>

                      <div className="mb-10 flex items-start justify-between gap-6">
                        <div className="max-w-[58%] space-y-3 border border-slate-300 px-5 py-4 text-[15px] leading-7 text-slate-900">
                          <p className="font-black">Prepared For:</p>
                          <p>
                            {proposalPreview.recipientName}
                          </p>
                          <p>{proposalPreview.clientCompany}</p>
                          {recipientLines.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                          <div className="pt-3">
                            <p>Email: {proposalPreview.recipientEmail || '-'}</p>
                            <p>Phone: {proposalPreview.recipientPhone || '-'}</p>
                          </div>
                        </div>

                        <div className="w-[42%] border border-slate-300 text-[15px]">
                          <InfoRow
                            label="Reference No"
                            value={proposalPreview.referenceNo}
                            valueClassName="whitespace-nowrap text-[13px] tracking-tight"
                          />
                          <InfoRow label="Date" value={formatShortDate(proposalPreview.quoteDate)} />
                          <InfoRow label="Valid Till" value={formatShortDate(proposalPreview.validTill)} />
                          <InfoRow label="Phone" value={[proposalPreview.executivePhone, proposalPreview.executiveAltPhone].filter(Boolean).join(', ')} />
                          <InfoRow
                            label="Email"
                            value={proposalPreview.executiveEmail}
                            valueClassName="whitespace-nowrap text-[13px] tracking-tight"
                            last
                          />
                        </div>
                      </div>

                      <div className="space-y-8 text-[16px] leading-8 text-slate-900">
                        <section>
                          <h3 className="mb-2 text-[20px] font-black">Project Overview</h3>
                          <p className="max-w-[720px] whitespace-pre-line">{proposalPreview.projectOverview}</p>
                        </section>

                        <section>
                          <h3 className="mb-3 text-[20px] font-black">Scope of Work</h3>
                          <ul className="list-disc space-y-1 pl-8">
                            {scopeItems.map((item) => (
                              <li
                                key={item}
                                className="leading-8"
                                style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </section>
                      </div>
                    </div>

                    <div className="px-14 py-12 text-[16px] leading-8 text-slate-900">
                      <div className="mx-auto max-w-[720px] space-y-10">
                        <div className="border border-slate-300">
                          <div className="border-b border-slate-300 bg-slate-100 px-4 py-3 text-[18px] font-black">Project Cost</div>
                          <div className="grid grid-cols-[1.2fr_1fr] border-b border-slate-300">
                            <div className="border-r border-slate-300 px-4 py-3 font-semibold">Description</div>
                            <div className="px-4 py-3 font-semibold">Amount</div>
                          </div>
                          <div className="grid grid-cols-[1.2fr_1fr]">
                            <div className="border-r border-slate-300 px-4 py-3 leading-7">{proposalPreview.costDescription}</div>
                            <div className="px-4 py-3 leading-7">{proposalPreview.costAmount}</div>
                          </div>
                        </div>

                        <section>
                          <h3 className="mb-2 text-[20px] font-black">Project Timeline</h3>
                          <p className="whitespace-pre-line">{proposalPreview.timeline}</p>
                        </section>

                        <section>
                          <h3 className="mb-2 text-[20px] font-black">Payment Terms</h3>
                          <ul className="list-disc space-y-1 pl-6">
                            {paymentItems.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </section>

                        <section>
                          <h3 className="mb-2 text-[20px] font-black">Support & AMC</h3>
                          <ul className="list-disc space-y-1 pl-6">
                            {supportItems.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </section>

                        <section>
                          <h3 className="mb-2 text-[20px] font-black">7. Exclusions</h3>
                          <ul className="list-disc space-y-1 pl-6">
                            {exclusionItems.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </section>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex min-h-[1120px] flex-col items-center justify-center px-12 text-center">
                    <CompanyLogo variant="document" />
                    <div className="mt-12 max-w-md rounded-[2rem] border border-dashed border-slate-300 bg-slate-50 p-8">
                      <h4 className="text-lg font-black uppercase tracking-tight text-slate-900">Quotation Preview</h4>
                      <p className="mt-3 text-sm leading-7 text-slate-500">
                        Fill the form on the left and click <span className="font-black text-slate-900">Submit Proposal</span>. The quotation will render here in the same print layout.
                      </p>
                    </div>
                  </div>
                )
              ) : activeTab === 'Agreement' ? (
                agreementPreview ? (
                  <div className="min-h-[1120px] px-14 pt-10 pb-12 text-[12px] leading-6 text-slate-800">
                    <div className="mb-8">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 space-y-1">
                          <div className="h-[2px] w-24 bg-[#612B52]" />
                          <div className="h-[2px] w-20 bg-[#612B52]" />
                          <div className="h-[2px] w-16 bg-[#612B52]" />
                        </div>
                        <CompanyLogo variant="icon-only" className="h-12" />
                        <div className="flex-1">
                          <div className="h-[2px] w-full bg-[#F5821F]" />
                        </div>
                      </div>
                      <div className="mt-4 text-center">
                        <p className="text-[13px] font-black uppercase tracking-[0.15em] text-[#005B64]">
                          DPVISION ANALYTICS (OPC) PVT. LTD.
                        </p>
                        <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-slate-500">
                          WHERE DATA & AUTOMATION MEETS VISION
                        </p>
                        <p className="mt-4 inline-block border-b-2 border-indigo-600 pb-1 text-[12px] font-black uppercase tracking-[0.35em] text-indigo-700">
                          CLIENT SERVICE AGREEMENT
                        </p>
                      </div>
                    </div>

                    <p>
                      This Client Service Agreement (&quot;Agreement&quot;) is entered into on this {formatAgreementDate(agreementPreview.agreementDate)},
                    </p>
                    <p className="mt-3 text-center font-black uppercase tracking-[0.2em]">BETWEEN</p>
                    <p className="mt-3">
                      <span className="font-black">DPVision Analytics (OPC) Private Limited</span>, a company incorporated under the Companies Act, 2013,
                      having its registered office in India (hereinafter referred to as &quot;DPVision&quot; or &quot;Service Provider&quot;, which expression
                      shall unless repugnant to the context mean and include its successors and permitted assigns);
                    </p>
                    <p className="mt-3 text-center font-black uppercase tracking-[0.2em]">AND</p>
                    <p className="mt-3">
                      <span className="font-black">{agreementPreview.clientName || 'Client'}</span>
                      {agreementPreview.clientAddress ? `, Registered Office: ${agreementPreview.clientAddress}` : ''}.
                      {agreementPreview.clientGst ? ` (GST No ${agreementPreview.clientGst})` : ''}
                      {agreementPreview.clientReferenceNo ? `, Reference: ${agreementPreview.clientReferenceNo}` : ''} (Hereinafter referred to as the
                      &quot;Receiving Party&quot;) in the applicable Work Order / Quotation (hereinafter referred to as &quot;{agreementPreview.clientName || 'Client'}&quot;,
                      which expression shall unless repugnant to the context mean and include its successors and permitted assigns).
                    </p>

                    <div className="mt-6 space-y-4">
                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">1.</div>
                        <div>
                          <p className="font-black uppercase">Scope of Services</p>
                          <p className="mt-1">{agreementPreview.scopeOfServices}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">2.</div>
                        <div>
                          <p className="font-black uppercase">Project Execution &amp; Client Obligations</p>
                          <p className="mt-1">{agreementPreview.projectExecution}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">3.</div>
                        <div>
                          <p className="font-black uppercase">Fees &amp; Payment Terms</p>
                          <ul className="mt-1 list-disc space-y-1 pl-5">
                            {agreementFees.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">4.</div>
                        <div>
                          <p className="font-black uppercase">Intellectual Property Rights</p>
                          <div className="mt-1 space-y-1">
                            {agreementIpRights.map((item, index) => (
                              <p key={item}>
                                {`4.${index + 1} `}{item}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">5.</div>
                        <div>
                          <p className="font-black uppercase">Restrictions on Sale, Leasing &amp; Transfer</p>
                          <p className="mt-1">The Client shall not:</p>
                          <ul className="mt-1 list-disc space-y-1 pl-5">
                            {agreementRestrictions.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">6.</div>
                        <div>
                          <p className="font-black uppercase">Confidentiality</p>
                          <p className="mt-1">{agreementPreview.confidentiality}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">7.</div>
                        <div>
                          <p className="font-black uppercase">Data Protection &amp; IT Law Compliance</p>
                          <p className="mt-1 font-semibold">This Agreement shall comply with:</p>
                          <ul className="mt-1 list-disc space-y-1 pl-5">
                            {agreementDataProtection.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">8.</div>
                        <div>
                          <p className="font-black uppercase">Warranty Disclaimer</p>
                          <p className="mt-1">{agreementPreview.warranty}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">9.</div>
                        <div>
                          <p className="font-black uppercase">Limitation of Liability</p>
                          <p className="mt-1">{agreementPreview.limitation}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">10.</div>
                        <div>
                          <p className="font-black uppercase">Indemnity</p>
                          <p className="mt-1">{agreementPreview.indemnity}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">11.</div>
                        <div>
                          <p className="font-black uppercase">Termination</p>
                          <p className="mt-1">{agreementPreview.termination}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">12.</div>
                        <div>
                          <p className="font-black uppercase">Force Majeure</p>
                          <p className="mt-1">{agreementPreview.forceMajeure}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">13.</div>
                        <div>
                          <p className="font-black uppercase">Governing Law &amp; Jurisdiction</p>
                          <p className="mt-1">{agreementPreview.governingLaw}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[28px_1fr] gap-2">
                        <div className="font-black">14.</div>
                        <div>
                          <p className="font-black uppercase">Entire Agreement</p>
                          <p className="mt-1">{agreementPreview.entireAgreement}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 space-y-4">
                      <p>IN WITNESS WHEREOF, the parties have executed this Agreement.</p>
                      <div className="grid grid-cols-2 gap-8 pt-4">
                        <div className="space-y-8">
                          <p className="font-black">For DPVision Analytics (OPC) Private Limited</p>
                          <p>Authorized Signatory: _________________________</p>
                          <p>Name: _________________________</p>
                          <p>Signature: _________________________</p>
                          <p>Date: _________________________</p>
                        </div>
                        <div className="space-y-8">
                          <p className="font-black">For Client</p>
                          <p>Name: _________________________</p>
                          <p>Signature: _________________________</p>
                          <p>Date: _________________________</p>
                          <p>Authorized Signatory: _________________________</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[1120px] flex-col items-center justify-center px-12 text-center">
                    <CompanyLogo variant="document" />
                    <div className="mt-12 max-w-md rounded-[2rem] border border-dashed border-slate-300 bg-slate-50 p-8">
                      <h4 className="text-lg font-black uppercase tracking-tight text-slate-900">Service Agreement Preview</h4>
                      <p className="mt-3 text-sm leading-7 text-slate-500">
                        Fill the form on the left and click <span className="font-black text-slate-900">Submit Agreement</span>. The agreement will render here in the same print layout.
                      </p>
                    </div>
                  </div>
                )
              ) : (
                <>
                  <div className="border-b-2 border-slate-100 bg-slate-50/20 p-16 pb-12">
                    <div className="flex flex-col items-center">
                      <CompanyLogo variant="document" />
                    </div>
                    <div className="mt-12 text-center">
                      <h2 className="invoice-ui-font inline-block border-b-2 border-indigo-600 pb-1 text-2xl font-black uppercase tracking-[0.2em] text-indigo-700">
                        Tax Invoice
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-16 pt-10 text-sm leading-relaxed text-slate-800">
                    {content && (
                      <div className="group relative flex flex-1 flex-col">
                        <textarea
                          ref={textareaRef}
                          value={content}
                          readOnly={!isEditMode}
                          onChange={(event) => setContent(event.target.value)}
                          className={`-m-2 flex-1 resize-none overflow-hidden rounded-lg border-none bg-transparent p-2 text-base leading-relaxed text-slate-800 outline-none transition-all selection:bg-indigo-100 focus:ring-2 focus:ring-indigo-100 ${
                            isEditMode ? 'cursor-text hover:bg-slate-50/50' : 'cursor-default'
                          }`}
                          placeholder="Type or edit document body here..."
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'Agreement' ? (
                <div ref={footerRef} className="mt-auto border border-slate-200 bg-white px-8 py-6">
                  <div className="mb-3 h-[2px] w-full bg-[#F5821F]" />
                  <div className="space-y-1.5 text-center text-[10px] leading-tight text-slate-600">
                    <p className="font-black uppercase tracking-widest text-slate-800">{OUR_BUSINESS_DETAILS.name}</p>
                    <p className="font-medium italic">{OUR_BUSINESS_DETAILS.address}</p>
                    <p className="font-bold">
                      Mobile No. <span className="text-slate-900">{OUR_BUSINESS_DETAILS.phone}</span> &bull; e:{' '}
                      <span className="text-indigo-600">{OUR_BUSINESS_DETAILS.email}</span>
                    </p>
                    <div className="flex justify-center gap-6 pt-2">
                      <p className="font-black uppercase text-slate-900">CIN No. {OUR_BUSINESS_DETAILS.cin}</p>
                      <p className="font-black uppercase text-indigo-600">w: {OUR_BUSINESS_DETAILS.website}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div ref={footerRef} className="mt-auto border-t-2 border-[#F5821F] bg-slate-50/50 p-12 pt-8">
                  <div className="invoice-ui-font space-y-1.5 text-center text-[10px] leading-tight text-slate-500">
                    <p className="mb-1 font-black uppercase tracking-widest text-slate-800">{OUR_BUSINESS_DETAILS.name}</p>
                    <p className="font-medium italic">{OUR_BUSINESS_DETAILS.address}</p>
                    <p className="font-bold">
                      Mobile No. <span className="text-slate-900">{OUR_BUSINESS_DETAILS.phone}</span> &bull; e:{' '}
                      <span className="text-indigo-600">{OUR_BUSINESS_DETAILS.email}</span>
                    </p>
                    <div className="flex justify-center gap-6 pt-2">
                      <p className="font-black uppercase text-slate-900">CIN No. {OUR_BUSINESS_DETAILS.cin}</p>
                      <p className="font-black uppercase text-indigo-600">w: {OUR_BUSINESS_DETAILS.website}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
