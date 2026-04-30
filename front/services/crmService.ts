import { AgreementDocumentData, Contact, Deal, DealStage, Demo, DemoFollowUp, DemoRecording, ProposalDocumentData, StoredPdfDocument, UserProfile } from "../types";
import { API_BASE, getAuthHeaders, handleResponse } from "./api";

type CreateContactPayload = Omit<Contact, "id">;
type UpdateContactPayload = Partial<Omit<Contact, "id">>;
type CreateDealPayload = Omit<Deal, "id">;
type UpdateDealPayload = Partial<Omit<Deal, "id">> & { stage?: DealStage };
type UpdateProfilePayload = Partial<UserProfile>;
type CreateDemoPayload = Omit<Demo, "id">;
type UpdateDemoPayload = Partial<Omit<Demo, "id">>;

export const fetchDeals = async (): Promise<Deal[]> => {
  const response = await fetch(`${API_BASE}/api/deals`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.deals || [];
};

export const createDeal = async (payload: CreateDealPayload): Promise<Deal> => {
  const response = await fetch(`${API_BASE}/api/deals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.deal;
};

export const updateDeal = async (
  dealId: string,
  payload: UpdateDealPayload,
): Promise<Deal> => {
  const response = await fetch(`${API_BASE}/api/deals/${dealId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.deal;
};

export const deleteDeal = async (dealId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/deals/${dealId}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  await handleResponse(response);
};

export const saveDealProposal = async (
  dealId: string,
  proposalDocument: ProposalDocumentData,
  nextStage: DealStage = "Proposal",
): Promise<Deal> => updateDeal(dealId, { proposalDocument, stage: nextStage });

export const saveDealAgreement = async (
  dealId: string,
  agreementDocument: AgreementDocumentData,
): Promise<Deal> => updateDeal(dealId, { agreementDocument, stage: "Negotiation" });

export const uploadDealProposalPdf = async (
  dealId: string,
  proposalPdf: StoredPdfDocument,
  nextStage: DealStage = "Proposal",
): Promise<Deal> => updateDeal(dealId, { proposalPdf, stage: nextStage });

export const uploadDealAgreementPdf = async (
  dealId: string,
  agreementPdf: StoredPdfDocument,
  nextStage: DealStage = "Negotiation",
): Promise<Deal> => updateDeal(dealId, { agreementPdf, stage: nextStage });

export const fetchContacts = async (): Promise<Contact[]> => {
  const response = await fetch(`${API_BASE}/api/contacts`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.contacts || [];
};

export const createContact = async (
  payload: CreateContactPayload,
): Promise<Contact> => {
  const response = await fetch(`${API_BASE}/api/contacts`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.contact;
};

export const updateContact = async (
  contactId: string,
  payload: UpdateContactPayload,
): Promise<Contact> => {
  const response = await fetch(`${API_BASE}/api/contacts/${contactId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.contact;
};

export const deleteContact = async (contactId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/contacts/${contactId}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  await handleResponse(response);
};

export const fetchProfile = async (): Promise<UserProfile> => {
  const response = await fetch(`${API_BASE}/api/profile`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.profile;
};

export const fetchDemos = async (): Promise<Demo[]> => {
  const response = await fetch(`${API_BASE}/api/demos`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.demos || [];
};

export const createDemo = async (payload: CreateDemoPayload): Promise<Demo> => {
  const response = await fetch(`${API_BASE}/api/demos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.demo;
};

export const updateDemo = async (demoId: string, payload: UpdateDemoPayload): Promise<Demo> => {
  const response = await fetch(`${API_BASE}/api/demos/${demoId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.demo;
};

export const addDemoFollowUp = async (demoId: string, payload: DemoFollowUp): Promise<Demo> => {
  const response = await fetch(`${API_BASE}/api/demos/${demoId}/follow-ups`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.demo;
};

export const addDemoRecording = async (demoId: string, payload: DemoRecording): Promise<Demo> => {
  const response = await fetch(`${API_BASE}/api/demos/${demoId}/recordings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.demo;
};

export const updateProfile = async (
  payload: UpdateProfilePayload,
): Promise<UserProfile> => {
  const response = await fetch(`${API_BASE}/api/profile`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.profile;
};
