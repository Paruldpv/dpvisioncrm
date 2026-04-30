import { Invoice, InvoiceStatus, PaymentStatus } from "../types";
import { API_BASE, getAuthHeaders, handleResponse } from "./api";

type CreateInvoicePayload = {
  dealId: string;
  company: string;
  title: string;
  amount: number;
  dueDate: string;
  issueDate?: string;
  notes?: string;
  invoiceNumber?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientGst?: string;
  paidAmount?: number;
  gstRate?: number;
  taxMode?: "intra" | "inter";
  lineItems?: Array<{
    description: string;
    hsn?: string;
    amount: number;
  }>;
};

export const fetchInvoices = async (): Promise<Invoice[]> => {
  const response = await fetch(`${API_BASE}/api/invoices`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.invoices || [];
};

export const createInvoice = async (
  payload: CreateInvoicePayload,
): Promise<Invoice> => {
  const response = await fetch(`${API_BASE}/api/invoices`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.invoice;
};

export const updateInvoiceStatus = async (
  invoiceId: string,
  payload: {
    status?: InvoiceStatus;
    advancePaymentStatus?: PaymentStatus;
    remainingPaymentStatus?: PaymentStatus;
  },
): Promise<Invoice> => {
  const response = await fetch(`${API_BASE}/api/invoices/${invoiceId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.invoice;
};

export const updateInvoice = async (
  invoiceId: string,
  payload: CreateInvoicePayload,
): Promise<Invoice> => {
  const response = await fetch(`${API_BASE}/api/invoices/${invoiceId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.invoice;
};

export const deleteInvoice = async (invoiceId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/invoices/${invoiceId}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  await handleResponse(response);
};
