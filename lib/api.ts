import type { Pagination } from "./types";

export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

/** Origin that serves uploaded files (the API host without the /api/v1 suffix). */
export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, "");

/**
 * Backend URL that starts the Google OAuth flow through Better Auth.
 * It is a full-page navigation (not fetch) so the OAuth state cookie and
 * Google redirects work reliably across origins.
 */
export function googleAuthStartUrl(next?: string | null): string {
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  const query = safeNext ? `?next=${encodeURIComponent(safeNext)}` : "";
  return `${API_BASE}/auth/google${query}`;
}

export const TOKEN_KEY = "bechedaw_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.dispatchEvent(new Event("bechedaw:token-changed"));
  } catch {
    // Storage can be unavailable in private modes; the in-memory token still works for this tab.
  }
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event("bechedaw:token-changed"));
  } catch {
    // Ignore storage failures.
  }
}

export class ApiError extends Error {
  status: number;
  code: string;
  errors?: unknown;
  isNetworkError: boolean;

  constructor(
    status: number,
    message: string,
    code = "REQUEST_FAILED",
    errors?: unknown,
    isNetworkError = false,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export type QueryValue = string | number | boolean | null | undefined;

export function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export interface ApiResult<T> {
  data: T;
  meta?: Pagination;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { method = "GET", body, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: payload,
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if ((error as { name?: string } | null)?.name === "AbortError") throw error;
    // Network failures NEVER clear the stored token; the user can retry.
    throw new ApiError(
      0,
      "We could not reach the Bechedaw server. Check your connection and try again.",
      "NETWORK_ERROR",
      undefined,
      true,
    );
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  const envelope = (json ?? {}) as {
    success?: boolean;
    data?: T;
    meta?: Pagination;
    message?: string;
    code?: string;
    errors?: unknown;
  };

  if (!response.ok || envelope.success === false) {
    // Only an explicit 401 from the session check invalidates the stored token.
    if (response.status === 401 && path.startsWith("/auth/me")) {
      clearToken();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("bechedaw:session-expired"));
      }
    }
    throw new ApiError(
      response.status,
      envelope.message || `Request failed with status ${response.status}.`,
      envelope.code || "REQUEST_FAILED",
      envelope.errors,
    );
  }

  return { data: envelope.data as T, meta: envelope.meta };
}

export const api = {
  get: <T>(path: string, options?: { signal?: AbortSignal }) =>
    apiRequest<T>(path, { method: "GET", signal: options?.signal }),
  post: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: "DELETE", body }),
};
