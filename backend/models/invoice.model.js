import mongoose from "mongoose";

const InvoiceSchema = new mongoose.Schema(
  {
    deal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deal",
      default: null,
    },
    externalDealId: {
      type: String,
      default: "",
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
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
    invoiceNumber: {
      type: String,
      default: "",
      trim: true,
    },
    clientEmail: {
      type: String,
      default: "",
      trim: true,
    },
    clientPhone: {
      type: String,
      default: "",
      trim: true,
    },
    clientAddress: {
      type: String,
      default: "",
      trim: true,
    },
    clientGst: {
      type: String,
      default: "",
      trim: true,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    gstRate: {
      type: Number,
      default: 18,
      min: 0,
    },
    taxMode: {
      type: String,
      enum: ["intra", "inter"],
      default: "intra",
    },
    lineItems: {
      type: [
        {
          description: { type: String, default: "", trim: true },
          hsn: { type: String, default: "", trim: true },
          amount: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "overdue", "cancelled"],
      default: "pending",
    },
    advancePaymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
    remainingPaymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
  },
  { timestamps: true },
);

const Invoice = mongoose.model("Invoice", InvoiceSchema);
export default Invoice;
