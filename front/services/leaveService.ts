import { API_BASE, getAuthHeaders, handleResponse } from "./api";

export interface LeaveItem {
  id: string;
  userId: string;
  userName?: string;
  type: "Casual" | "Sick" | "Paid";
  startDate: string;
  endDate: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  appliedDate: string;
  attachment?: string;
}

export type CreateLeavePayload = Omit<LeaveItem, "id" | "status" | "appliedDate">;
export type UpdateLeavePayload = Partial<Pick<LeaveItem, "status" | "reason" | "startDate" | "endDate" | "type">>;

export const fetchLeaves = async (userId?: string): Promise<LeaveItem[]> => {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const response = await fetch(`${API_BASE}/api/leaves${query}`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.leaves || [];
};

export const createLeave = async (payload: CreateLeavePayload): Promise<LeaveItem> => {
  const response = await fetch(`${API_BASE}/api/leaves`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({
      ...payload,
      appliedDate: new Date().toISOString().split("T")[0],
    }),
  });
  const data = await handleResponse(response);
  return data.leave;
};

export const updateLeave = async (id: string, payload: UpdateLeavePayload): Promise<LeaveItem> => {
  const response = await fetch(`${API_BASE}/api/leaves/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.leave;
};
