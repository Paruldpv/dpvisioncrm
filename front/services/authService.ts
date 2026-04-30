import { API_BASE, handleResponse, getAuthHeaders, getAuthToken, normalizeFetchError } from "./api";

export const login = async (email: string, password: string) => {
  try {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse(response);
  } catch (error) {
    throw normalizeFetchError(error);
  }
};

export const register = async (name: string, email: string, password: string) => {
  try {
    const response = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    return handleResponse(response);
  } catch (error) {
    throw normalizeFetchError(error);
  }
};

export const fetchMe = async () => {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { ...getAuthHeaders() },
    });
    const data = await handleResponse(response);
    return data.user || null;
  } catch (error) {
    throw normalizeFetchError(error);
  }
};

export const changePassword = async (currentPassword: string, newPassword: string) => {
  try {
    const response = await fetch(`${API_BASE}/api/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return handleResponse(response);
  } catch (error) {
    throw normalizeFetchError(error);
  }
};
