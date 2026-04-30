// server/models/deal.model.js
import mongoose from "mongoose";

const DealLogSchema = new mongoose.Schema(
  {
    id:      { type: String, default: "", trim: true },
    date:    { type: String, default: "", trim: true },
    message: { type: String, default: "", trim: true },
    author:  { type: String, default: "", trim: true },
  },
  { _id: false },
);

const ProposalDocumentSchema = new mongoose.Schema(
  {
    recipientName: { type: String, default: "", trim: true },
    recipientDesignation: { type: String, default: "", trim: true },
    clientCompany: { type: String, default: "", trim: true },
    recipientAddress: { type: String, default: "", trim: true },
    recipientEmail: { type: String, default: "", trim: true },
    recipientPhone: { type: String, default: "", trim: true },
    referenceNo: { type: String, default: "", trim: true },
    quoteDate: { type: String, default: "", trim: true },
    validTill: { type: String, default: "", trim: true },
    executiveName: { type: String, default: "", trim: true },
    executivePhone: { type: String, default: "", trim: true },
    executiveAltPhone: { type: String, default: "", trim: true },
    executiveEmail: { type: String, default: "", trim: true },
    quotationTitle: { type: String, default: "", trim: true },
    preparedFor: { type: String, default: "", trim: true },
    preparedBy: { type: String, default: "", trim: true },
    preparedDateLabel: { type: String, default: "", trim: true },
    projectOverview: { type: String, default: "", trim: true },
    scopeOfWork: { type: String, default: "", trim: true },
    costDescription: { type: String, default: "", trim: true },
    costAmount: { type: String, default: "", trim: true },
    timeline: { type: String, default: "", trim: true },
    paymentTerms: { type: String, default: "", trim: true },
    supportTerms: { type: String, default: "", trim: true },
    exclusions: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const AgreementDocumentSchema = new mongoose.Schema(
  {
    agreementDate: { type: String, default: "", trim: true },
    clientName: { type: String, default: "", trim: true },
    clientAddress: { type: String, default: "", trim: true },
    clientGst: { type: String, default: "", trim: true },
    clientReferenceNo: { type: String, default: "", trim: true },
    scopeOfServices: { type: String, default: "", trim: true },
    projectExecution: { type: String, default: "", trim: true },
    feesPayment: { type: String, default: "", trim: true },
    ipRights: { type: String, default: "", trim: true },
    restrictions: { type: String, default: "", trim: true },
    confidentiality: { type: String, default: "", trim: true },
    dataProtection: { type: String, default: "", trim: true },
    warranty: { type: String, default: "", trim: true },
    limitation: { type: String, default: "", trim: true },
    indemnity: { type: String, default: "", trim: true },
    termination: { type: String, default: "", trim: true },
    forceMajeure: { type: String, default: "", trim: true },
    governingLaw: { type: String, default: "", trim: true },
    entireAgreement: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const StoredPdfSchema = new mongoose.Schema(
  {
    fileName: { type: String, default: "", trim: true },
    mimeType: { type: String, default: "application/pdf", trim: true },
    dataUrl: { type: String, default: "", trim: true },
    uploadedAt: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const DealSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    value: {
      type: Number,
      required: true,
      min: 0,
    },
    stage: {
      type: String,
      required: true,
      enum: ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won", "Closed Lost", "Not Interested"],
    },
    terminalSourceStage: {
      type: String,
      enum: ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won", "Closed Lost", "Not Interested", null],
      default: null,
    },
    referredAt: {
      type: String,
      default: "",
      trim: true,
    },
    contactName: {
      type: String,
      default: "",
      trim: true,
    },
    probability: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    expectedClose: {
      type: String,
      default: "",
      trim: true,
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
    score: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    logs: {
      type: [DealLogSchema],
      default: [],
    },
    proposalDocument: {
      type: ProposalDocumentSchema,
      default: null,
    },
    proposalSavedAt: {
      type: String,
      default: "",
      trim: true,
    },
    proposalPdf: {
      type: StoredPdfSchema,
      default: null,
    },
    agreementDocument: {
      type: AgreementDocumentSchema,
      default: null,
    },
    agreementSavedAt: {
      type: String,
      default: "",
      trim: true,
    },
    agreementPdf: {
      type: StoredPdfSchema,
      default: null,
    },
  },
  { timestamps: true },
);

const Deal = mongoose.model("Deal", DealSchema);
export default Deal;
