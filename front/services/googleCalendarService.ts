import type { Demo } from "../types";
import { API_BASE, getAuthHeaders } from "./api";

type ScheduleDemoPayload = Omit<Demo, "id">;
type GoogleActionResponse = {
  demo?: Demo;
  meetLink?: string;
  calendarHtmlLink?: string;
  authUrl?: string;
  message?: string;
};

export const redirectToGoogleAuthIfNeeded = (result: GoogleActionResponse): boolean => {
  if (typeof window === "undefined") return false;
  if (!result?.authUrl) return false;
  window.location.href = result.authUrl;
  return true;
};

const getReturnTo = () => {
  if (typeof window === "undefined") return "";
  return window.location.href || "";
};

const parseGoogleResponse = async (response: Response): Promise<GoogleActionResponse> => {
  const data = (await response.json().catch(() => ({}))) as GoogleActionResponse;

  if (response.ok) {
    return data;
  }

  if (response.status === 401 && data.authUrl) {
    return { authUrl: data.authUrl, demo: data.demo };
  }

  throw new Error(data.message || "Request failed");
};

export const getGoogleAuthUrl = async (): Promise<string> => {
  const returnTo = getReturnTo();
  const url = new URL(`${API_BASE}/api/google/auth-url`);
  if (returnTo) {
    url.searchParams.set("returnTo", returnTo);
  }
  const response = await fetch(url.toString(), {
    headers: { ...getAuthHeaders() },
  });
  const data = await parseGoogleResponse(response);
  if (!data.authUrl) {
    throw new Error("Auth URL not received");
  }
  return data.authUrl;
};

export const scheduleDemoWithGoogle = async (
  payload: ScheduleDemoPayload,
): Promise<GoogleActionResponse> => {
  const returnTo = getReturnTo();
  const response = await fetch(`${API_BASE}/api/google/schedule-demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ ...payload, returnTo }),
  });

  return parseGoogleResponse(response);
};

export const syncDemoWithGoogle = async (
  demoId: string,
): Promise<GoogleActionResponse> => {
  const returnTo = getReturnTo();
  const url = new URL(`${API_BASE}/api/google/sync-demo/${demoId}`);
  if (returnTo) {
    url.searchParams.set("returnTo", returnTo);
  }
  const response = await fetch(url.toString(), {
    method: "POST",
    headers: { ...getAuthHeaders() },
  });

  return parseGoogleResponse(response);
};
