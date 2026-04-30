import { API_BASE, handleResponse, getAuthHeaders } from "./api";

export const fetchUsers = async () => {
  const response = await fetch(`${API_BASE}/api/users`, {
    headers: { ...getAuthHeaders() },
  });
  const data = await handleResponse(response);
  return data.users || [];
};

export const createUser = async (payload: {
  name: string;
  email: string;
  password: string;
  role: string;
  allowedViews?: string[];
  deniedViews?: string[];
}) => {
  const response = await fetch(`${API_BASE}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.user;
};

export const updateUser = async (
  id: string,
  payload: { name?: string; email?: string; role?: string; allowedViews?: string[]; deniedViews?: string[] },
) => {
  const response = await fetch(`${API_BASE}/api/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse(response);
  return data.user;
};

export const updateUserPassword = async (id: string, newPassword: string) => {
  const response = await fetch(`${API_BASE}/api/users/${id}/password`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ newPassword }),
  });
  const data = await handleResponse(response);
  return data;
};

export const deleteUser = async (id: string) => {
  const response = await fetch(`${API_BASE}/api/users/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};
