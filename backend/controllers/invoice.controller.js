import mongoose from "mongoose";
import Deal from "../models/deal.model.js";
import Invoice from "../models/invoice.model.js";
import { ROLE_SUPER_ADMIN } from "../constants/roles.js";

const normalizeDate = (value, fallbackDays = 15) => {
  if (value) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const fallback = new Date();
  fallback.setDate(fallback.getDate() + fallbackDays);
  return fallback;
};

const resolveDealByExternalId = async (dealId) => {
  let matchedDeal = null;
  if (mongoose.Types.ObjectId.isValid(dealId)) {
    matchedDeal = await Deal.findById(dealId);
  }
  if (!matchedDeal && Deal.schema.path("id")) {
    matchedDeal = await Deal.findOne({ id: dealId });
  }
  return matchedDeal;
};

const sanitizeLineItems = (lineItems) =>
  Array.isArray(lineItems)
    ? lineItems
        .map((item) => ({
          description: String(item?.description || "").trim(),
          hsn: String(item?.hsn || "").trim(),
          amount: Number(item?.amount || 0),
        }))
        .filter((item) => item.description && Number.isFinite(item.amount) && item.amount >= 0)
    : [];

const PAYMENT_STATUSES = ["pending", "paid"];
const INVOICE_STATUSES = ["pending", "paid", "overdue", "cancelled"];

const resolvePaymentStatuses = ({
  amount,
  paidAmount,
  status,
  advancePaymentStatus,
  remainingPaymentStatus,
}) => {
  const numericAmount = Number(amount) || 0;
  const numericPaidAmount = Number.isFinite(Number(paidAmount)) ? Number(paidAmount) : 0;
  const inferredAdvanceStatus = numericPaidAmount > 0 ? "paid" : "pending";
  const inferredRemainingStatus =
    numericAmount > 0 && numericPaidAmount >= numericAmount ? "paid" : "pending";

  const resolvedAdvanceStatus = PAYMENT_STATUSES.includes(advancePaymentStatus)
    ? advancePaymentStatus
    : inferredAdvanceStatus;
  const resolvedRemainingStatus = PAYMENT_STATUSES.includes(remainingPaymentStatus)
    ? remainingPaymentStatus
    : inferredRemainingStatus;

  let resolvedInvoiceStatus = INVOICE_STATUSES.includes(status) ? status : "pending";
  if (!INVOICE_STATUSES.includes(status)) {
    resolvedInvoiceStatus = resolvedRemainingStatus === "paid" ? "paid" : "pending";
  }

  return {
    resolvedAdvanceStatus,
    resolvedRemainingStatus,
    resolvedInvoiceStatus,
  };
};

const serializeInvoice = (invoice) => {
  if (!invoice) return null;
  const dealRef = invoice.deal && typeof invoice.deal === "object" ? invoice.deal : null;
  return {
    ...invoice,
    deal: dealRef?._id || invoice.deal || null,
    externalDealId: invoice.externalDealId || dealRef?.id || "",
  };
};

export const createInvoice = async (req, res) => {
  try {
    const {
      dealId,
      amount,
      dueDate,
      issueDate,
      company,
      title,
      notes = "",
      invoiceNumber = "",
      clientEmail = "",
      clientPhone = "",
      clientAddress = "",
      clientGst = "",
      paidAmount = 0,
      gstRate = 18,
      taxMode = "intra",
      lineItems = [],
      status,
      advancePaymentStatus,
      remainingPaymentStatus,
    } = req.body;

    if (!dealId || amount === undefined || amount === null) {
      return res.status(400).json({ message: "dealId and amount are required" });
    }

    const invoiceAmount = Number(amount);
    if (!Number.isFinite(invoiceAmount) || invoiceAmount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    const matchedDeal = await resolveDealByExternalId(dealId);

    const duplicateQuery = matchedDeal
      ? { deal: matchedDeal._id }
      : { externalDealId: String(dealId) };
    const existingInvoice = await Invoice.findOne(duplicateQuery).lean();

      if (existingInvoice) {
        return res.status(409).json({
          message: "Invoice already exists for this lead",
          invoice: serializeInvoice(existingInvoice),
        });
      }
    const sanitizedLineItems = sanitizeLineItems(lineItems);
    const { resolvedAdvanceStatus, resolvedRemainingStatus, resolvedInvoiceStatus } =
      resolvePaymentStatuses({
        amount: invoiceAmount,
        paidAmount,
        status,
        advancePaymentStatus,
        remainingPaymentStatus,
      });

    const invoice = await Invoice.create({
      deal: matchedDeal?._id || null,
      externalDealId: matchedDeal?.id || String(dealId),
      company: matchedDeal?.company || company || "Unknown Company",
      title: matchedDeal?.title || title || "Untitled Deal",
      amount: invoiceAmount,
      invoiceNumber: String(invoiceNumber || ""),
      clientEmail: String(clientEmail || ""),
      clientPhone: String(clientPhone || ""),
      clientAddress: String(clientAddress || ""),
      clientGst: String(clientGst || ""),
      paidAmount: Number.isFinite(Number(paidAmount)) ? Number(paidAmount) : 0,
      gstRate: Number.isFinite(Number(gstRate)) ? Number(gstRate) : 18,
      taxMode: taxMode === "inter" ? "inter" : "intra",
      lineItems: sanitizedLineItems,
      issueDate: normalizeDate(issueDate, 0),
      dueDate: normalizeDate(dueDate, 15),
      notes: String(notes || ""),
      status: resolvedInvoiceStatus,
      advancePaymentStatus: resolvedAdvanceStatus,
      remainingPaymentStatus: resolvedRemainingStatus,
    });

    return res.status(201).json({
      message: "Invoice created successfully",
      invoice: serializeInvoice(invoice.toObject()),
      dealMatched: Boolean(matchedDeal),
    });
  } catch (error) {
    console.error("Error creating invoice:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getInvoices = async (_req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate("deal", "id")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ invoices: invoices.map(serializeInvoice) });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      dealId,
      amount,
      dueDate,
      issueDate,
      company,
      title,
      notes = "",
      invoiceNumber = "",
      clientEmail = "",
      clientPhone = "",
      clientAddress = "",
      clientGst = "",
      paidAmount = 0,
      gstRate = 18,
      taxMode = "intra",
      lineItems = [],
      status,
      advancePaymentStatus,
      remainingPaymentStatus,
    } = req.body;

    const invoiceAmount = Number(amount);
    if (!Number.isFinite(invoiceAmount) || invoiceAmount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    const existingInvoice = await Invoice.findById(id);
    if (!existingInvoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const matchedDeal = dealId ? await resolveDealByExternalId(dealId) : null;
    const { resolvedAdvanceStatus, resolvedRemainingStatus, resolvedInvoiceStatus } =
      resolvePaymentStatuses({
        amount: invoiceAmount,
        paidAmount,
        status,
        advancePaymentStatus,
        remainingPaymentStatus,
      });

    existingInvoice.deal = matchedDeal?._id || existingInvoice.deal || null;
    existingInvoice.externalDealId =
      matchedDeal?.id ||
      String(dealId || existingInvoice.externalDealId || "");
    existingInvoice.company = matchedDeal?.company || company || existingInvoice.company;
    existingInvoice.title = matchedDeal?.title || title || existingInvoice.title;
    existingInvoice.amount = invoiceAmount;
    existingInvoice.invoiceNumber = String(invoiceNumber || existingInvoice.invoiceNumber || "");
    existingInvoice.clientEmail = String(clientEmail || "");
    existingInvoice.clientPhone = String(clientPhone || "");
    existingInvoice.clientAddress = String(clientAddress || "");
    existingInvoice.clientGst = String(clientGst || "");
    existingInvoice.paidAmount = Number.isFinite(Number(paidAmount)) ? Number(paidAmount) : 0;
    existingInvoice.gstRate = Number.isFinite(Number(gstRate)) ? Number(gstRate) : 18;
    existingInvoice.taxMode = taxMode === "inter" ? "inter" : "intra";
    existingInvoice.lineItems = sanitizeLineItems(lineItems);
    existingInvoice.issueDate = normalizeDate(issueDate, 0);
    existingInvoice.dueDate = normalizeDate(dueDate, 15);
    existingInvoice.notes = String(notes || "");
    existingInvoice.status = resolvedInvoiceStatus;
    existingInvoice.advancePaymentStatus = resolvedAdvanceStatus;
    existingInvoice.remainingPaymentStatus = resolvedRemainingStatus;

    await existingInvoice.save();

    return res.status(200).json({
      message: "Invoice updated successfully",
      invoice: serializeInvoice(existingInvoice.toObject()),
      dealMatched: Boolean(matchedDeal),
    });
  } catch (error) {
    console.error("Error updating invoice:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateInvoiceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, advancePaymentStatus, remainingPaymentStatus } = req.body;

    if (
      status !== undefined &&
      !INVOICE_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${INVOICE_STATUSES.join(", ")}`,
      });
    }

    if (
      advancePaymentStatus !== undefined &&
      !PAYMENT_STATUSES.includes(advancePaymentStatus)
    ) {
      return res.status(400).json({
        message: `Invalid advance payment status. Allowed values: ${PAYMENT_STATUSES.join(", ")}`,
      });
    }

    if (
      remainingPaymentStatus !== undefined &&
      !PAYMENT_STATUSES.includes(remainingPaymentStatus)
    ) {
      return res.status(400).json({
        message: `Invalid remaining payment status. Allowed values: ${PAYMENT_STATUSES.join(", ")}`,
      });
    }

    const invoice = await Invoice.findById(id);

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    if (status !== undefined) {
      invoice.status = status;
    }

    if (advancePaymentStatus !== undefined) {
      invoice.advancePaymentStatus = advancePaymentStatus;
    }

    if (remainingPaymentStatus !== undefined) {
      invoice.remainingPaymentStatus = remainingPaymentStatus;
      if (remainingPaymentStatus === "paid") {
        invoice.advancePaymentStatus = "paid";
        invoice.status = "paid";
        invoice.paidAmount = invoice.amount;
      } else if (invoice.status === "paid") {
        invoice.status = "pending";
      }
    }

    await invoice.save();

    return res.status(200).json({
      message: "Invoice status updated",
      invoice: serializeInvoice(invoice.toObject()),
    });
  } catch (error) {
    console.error("Error updating invoice status:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteInvoice = async (req, res) => {
  try {
    const actor = req.user;
    if (!actor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (actor.role !== ROLE_SUPER_ADMIN) {
      return res.status(403).json({ message: "Only Super Admin can delete invoices" });
    }

    const { id } = req.params;
    const invoice = await Invoice.findByIdAndDelete(id);

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    return res.status(200).json({ message: "Invoice deleted" });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export default createInvoice;
