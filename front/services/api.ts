// ✅ Fail loudly if VITE_API_URL is missing in production
const configuredApiUrl = import.meta.env.VITE_API_URL || "";
const isProd = import.meta.env.PROD;

if (isProd && !configuredApiUrl) {
  console.error(
    "❌ VITE_API_URL is not set! API calls will fail. " +
    "Add VITE_API_URL to your Vercel environment variables and redeploy."
  );
}

// ✅ In dev fall back to localhost, in prod MUST use the env variable
const resolvedApiBase = configuredApiUrl || (isProd ? "" : "http://localhost:5050");

export const API_BASE = resolvedApiBase.replace(/\/$/, "");

export const TOKEN_KEY = "dpvision_token";

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY) || "";

export const getAuthHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export const normalizeFetchError = (error: unknown) => {
  if (error instanceof TypeError) {
    const apiLabel = API_BASE || window.location.origin;
    // ✅ Better error message — tells you exactly what URL was attempted
    return new Error(
      `Cannot reach the API at ${apiLabel}. ` +
      `Make sure the backend is running and this frontend origin is allowed by CORS. ` +
      `(API_BASE resolved to: "${API_BASE || "EMPTY — VITE_API_URL not set!"}")`
    );
  }
  if (error instanceof Error) {
    return error;
  }
  return new Error("Request failed");
};

export const handleResponse = async (response: Response) => {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await response.json().catch(() => ({})) : null;
  const text = isJson ? "" : await response.text().catch(() => "");

  if (!response.ok) {
    const fallbackMessage =
      text.trim() ||
      response.statusText ||
      `Request failed with status ${response.status}`;

    throw new ApiError(response.status, (data && data.message) || fallbackMessage);
  }

  if (data !== null) {
    return data;
  }

  return text;
};