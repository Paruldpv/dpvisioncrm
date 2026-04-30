import { API_BASE, getAuthHeaders, handleResponse } from "./api";

export interface ITRequestItem {
  id: string;
  userId: string;
  userName?: string;
  type: "Service Request" | "Equipment Request";
  subject: string;
  description: string;
  status: "Open" | "Resolved" | "Pending Approval";
  priority: "Urgent" | "Standard" | "Low";
  createdAt?: string;
}

export type CreateITRequestPayload = Omit<ITRequestItem, "id" | "status" | "createdAt">;
export type UpdateITRequestPayload = Partial<Pick<ITRequestItem, "status" | "subject" | "description" | "priority">>;

export const fetchITRequests = async (userId?: string): Promise<ITRequestItem[]> => {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const response = await fetch(`${API_BASE}/api/it-requests${query}`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.requests || [];
};

export const createITRequest = async (payload: CreateITRequestPayload): Promise<ITRequestItem> => {
  const response = await fetch(`${API_BASE}/api/it-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.request;
};

export const updateITRequest = async (id: string, payload: UpdateITRequestPayload): Promise<ITRequestItem> => {
  const response = await fetch(`${API_BASE}/api/it-requests/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.request;
};
