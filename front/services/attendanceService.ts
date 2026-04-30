import { API_BASE, getAuthHeaders, handleResponse } from "./api";

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName?: string;
  date: string;
  punchIn: string;
  punchOut: string;
  location: string;
  status: "Present" | "Absent" | "Half Day" | "WFH";
}

export const fetchAttendance = async (userId?: string): Promise<AttendanceRecord[]> => {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const response = await fetch(`${API_BASE}/api/attendance${query}`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.records || [];
};

export const punchIn = async (payload: { userId: string; userName?: string; location?: string }): Promise<AttendanceRecord> => {
  const response = await fetch(`${API_BASE}/api/attendance/punch-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.record;
};

export const punchOut = async (payload: { userId: string }): Promise<AttendanceRecord> => {
  const response = await fetch(`${API_BASE}/api/attendance/punch-out`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.record;
};
