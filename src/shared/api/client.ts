// Read and sanitize VITE_API_URL
const rawBaseUrl =
  (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() || "http://localhost:5000/api/v1";

// Remove any trailing slashes
const cleanBase = rawBaseUrl.replace(/\/+$/, "");

// Ensure URL points to /api/v1 regardless of whether the user included it or omitted it
export const API_BASE_URL = cleanBase.endsWith("/api/v1")
  ? cleanBase
  : cleanBase.endsWith("/api")
    ? `${cleanBase}/v1`
    : `${cleanBase}/api/v1`;

export const TOKEN_STORAGE_KEY = "feedesk_auth_token";
export const USER_STORAGE_KEY = "feedesk_current_user";

export class ApiError extends Error {
  code: string;
  statusCode: number;
  details?: unknown;

  constructor(message: string, statusCode: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers: customHeaders, ...fetchOptions } = options;

  // Normalize endpoint so there are never double slashes
  const cleanEndpoint = endpoint.replace(/^\/+/, "");
  let url = `${API_BASE_URL}/${cleanEndpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes("?") ? "&" : "?") + qs;
    }
  }

  const headers = new Headers(customHeaders);
  if (!headers.has("Content-Type") && !(fetchOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Attach Supabase/session token from localStorage if present
  if (typeof window !== "undefined") {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  // Handle 401 Unauthenticated
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType && contentType.includes("application/json");

  let body: unknown = null;
  if (isJson) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const errorBody = body as {
      error?: { message?: string; code?: string; details?: unknown };
    } | null;
    const message = errorBody?.error?.message || response.statusText || "Request failed";
    const code = errorBody?.error?.code || `HTTP_${response.status}`;
    const details = errorBody?.error?.details;
    throw new ApiError(message, response.status, code, details);
  }

  // Unwrap { success: true, data: T } standard backend response
  if (body && typeof body === "object" && "success" in body && "data" in body) {
    return body.data as T;
  }

  return (body as T) ?? (null as unknown as T);
}
