
export type DealStage = 'Lead' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost' | 'Not Interested';

export enum DealStageNew {
  NEW_LEADS    = 'New Leads',
  INTERESTED   = 'Interested',
  CATALOG_SENT = 'Catalog Sent',
  QUOTATIONS   = 'Quotations',
  SAMPLES      = 'Samples',
  VISITS       = 'Visits',
  BAD_FIT      = 'Bad Fit',
  NO_RESPONSE  = 'No Response',
}

export interface DealLog {
  id: string;
  date: string;
  message: string;
  author?: string;
}
export type LeadSource = 'Meta' | 'WhatsApp' | 'Direct';
export type DocType = 'Proposal' | 'Invoice' | 'Agreement';
export type InvoiceStatus = 'pending' | 'paid' | 'overdue' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid';
export type DemoStatus =
  | 'Scheduled'
  | 'Demo Completed'
  | 'Client Interested'
  | 'Follow-up Required'
  | 'Negotiation'
  | 'Converted to Client'
  | 'Not Interested';

export type DemoMode = 'Online' | 'Onsite' | 'Phone' | 'Hybrid';
export type DemoInterest = 'Hot Lead' | 'Warm Lead' | 'Cold Lead' | '';
export type FollowUpType = 'Call' | 'Meeting' | 'Proposal' | 'Email' | 'WhatsApp' | 'SMS' | 'Other' | '';
export type RecordingType = 'Zoom' | 'Google Meet' | 'Screen Recording' | 'Other';

export interface ProposalDocumentData {
  recipientName: string;
  recipientDesignation: string;
  clientCompany: string;
  recipientAddress: string;
  recipientEmail: string;
  recipientPhone: string;
  referenceNo: string;
  quoteDate: string;
  validTill: string;
  executiveName: string;
  executivePhone: string;
  executiveAltPhone: string;
  executiveEmail: string;
  quotationTitle: string;
  preparedFor: string;
  preparedBy: string;
  preparedDateLabel: string;
  projectOverview: string;
  scopeOfWork: string;
  costDescription: string;
  costAmount: string;
  timeline: string;
  paymentTerms: string;
  supportTerms: string;
  exclusions: string;
}

export interface AgreementDocumentData {
  agreementDate: string;
  clientName: string;
  clientAddress: string;
  clientGst: string;
  clientReferenceNo: string;
  scopeOfServices: string;
  projectExecution: string;
  feesPayment: string;
  ipRights: string;
  restrictions: string;
  confidentiality: string;
  dataProtection: string;
  warranty: string;
  limitation: string;
  indemnity: string;
  termination: string;
  forceMajeure: string;
  governingLaw: string;
  entireAgreement: string;
}

export interface StoredPdfDocument {
  fileName: string;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface Deal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage: DealStage;
  terminalSourceStage?: DealStage | null;
  referredAt?: string;
  contactName: string;
  probability: number;
  expectedClose: string;
  priority: 'Low' | 'Medium' | 'High';
  note?: string;
  score?: number;
  phone?: string;
  logs?: DealLog[];
  proposalDocument?: ProposalDocumentData | null;
  proposalSavedAt?: string;
  proposalPdf?: StoredPdfDocument | null;
  agreementDocument?: AgreementDocumentData | null;
  agreementSavedAt?: string;
  agreementPdf?: StoredPdfDocument | null;
}

export type Role = 'Super Admin' | 'Admin' | 'Sales' | 'HR' | 'User';
export type AccessKey =
  | 'profile'
  | 'dashboard'
  | 'pipeline'
  | 'demo'
  | 'contacts'
  | 'leads'
  | 'billing'
  | 'proposals'
  | 'agreements'
  | 'user-management'
  | 'hr-dashboard'
  | 'user-dashboard'
  | 'my-hub'
  | 'tasks'
  | 'it-hub'
  | 'workspace'
  | 'salary'
  | 'leave'
  | 'crm-hub'
  | 'workforce';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdBy?: string | null;
  allowedViews?: AccessKey[];
  deniedViews?: AccessKey[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  projectName?: string;
  company: string;
  lastContacted: string;
  leadSource: LeadSource;
  status: 'Active' | 'Inactive' | 'Pending';
  lastMessage?: string;
  gstNumber?: string;
  address?: string;
  assignedTo?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GeneratedDoc {
  type: DocType;
  content: string;
  date: string;
  status: 'Draft' | 'Sent' | 'Signed' | 'Paid';
}

export interface Invoice {
  _id: string;
  deal?: string | null;
  externalDealId?: string;
  company: string;
  title: string;
  amount: number;
  invoiceNumber?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientGst?: string;
  paidAmount?: number;
  gstRate?: number;
  taxMode?: 'intra' | 'inter';
  lineItems?: Array<{
    description: string;
    hsn?: string;
    amount: number;
  }>;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  advancePaymentStatus?: PaymentStatus;
  remainingPaymentStatus?: PaymentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  _id?: string;
  fullName: string;
  role: string;
  email: string;
  phone: string;
  company: string;
  location: string;
  bio: string;
  status: 'Active' | 'Inactive' | 'Away';
  photo: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DemoRecording {
  type: RecordingType;
  url?: string;
  fileName?: string;
  uploadedAt?: string;
}

export interface DemoFollowUp {
  date: string;
  time?: string;
  type: FollowUpType;
  notes?: string;
  reminder?: boolean;
}

export interface Demo {
  id: string;
  clientName: string;
  companyName: string;
  phone?: string;
  email?: string;
  industry?: string;
  location?: string;
  productDemoed?: string;
  demoDate: string;
  demoTime?: string;
  demoMode: DemoMode;
  demoDuration?: string;
  salesPerson?: string;
  requirementNotes?: string;
  modulesNeeded?: string;
  customizationRequired?: string;
  expectedBudget?: string;
  timeline?: string;
  specialFeatures?: string;
  feedback?: string;
  interestLevel?: DemoInterest;
  status: DemoStatus;
  nextFollowUpDate?: string;
  nextFollowUpTime?: string;
  nextFollowUpType?: FollowUpType;
  nextFollowUpNotes?: string;
  reminderChannels?: {
    email?: boolean;
    whatsapp?: boolean;
    sms?: boolean;
  };
  reminderOffsets?: {
    dayBefore?: boolean;
    hourBefore?: boolean;
    demoTenMinutesBefore?: boolean;
    followUpThirtyMinutesBefore?: boolean;
    followUpFiveMinutesBefore?: boolean;
  };
  meetingLink?: string;
  calendarEventId?: string;
  calendarHtmlLink?: string;
  followUps?: DemoFollowUp[];
  recordings?: DemoRecording[];
  createdAt?: string;
  updatedAt?: string;
}
