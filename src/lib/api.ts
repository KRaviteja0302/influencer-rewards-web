import { createBrowserTokenStore, type TokenStore } from "./token-store";
import type { AuthTokens, PageMeta } from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");
export const API_PREFIX = "/api/v1";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "BAD_REQUEST"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR"
  | (string & {});

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Field-level messages when the backend returns validation details as `{ field: msg }` or `[{ path, message }]`. */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    const d = this.details;
    if (Array.isArray(d)) {
      for (const item of d) {
        if (item && typeof item === "object") {
          const rec = item as {
            path?: unknown;
            field?: unknown;
            message?: unknown;
          };
          const key = Array.isArray(rec.path)
            ? rec.path.join(".")
            : String(rec.path ?? rec.field ?? "");
          if (key && typeof rec.message === "string") out[key] = rec.message;
        }
      }
    } else if (d && typeof d === "object") {
      for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
        if (typeof v === "string") out[k] = v;
        else if (Array.isArray(v) && typeof v[0] === "string") out[k] = v[0];
      }
    }
    return out;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Human-readable message for any thrown value. */
export function errorMessage(
  e: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (e instanceof ApiError) return e.message || fallback;
  if (e instanceof Error) return e.message || fallback;
  return fallback;
}

export interface ApiResult<T> {
  data: T;
  meta?: PageMeta;
}

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Multipart upload — sent as-is, content-type left to the browser. */
  formData?: FormData;
  /** Attach the bearer token (default true). */
  auth?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface ApiClientOptions {
  baseUrl: string;
  tokenStore: TokenStore;
  fetchImpl?: typeof fetch;
  /** Called once when the session can no longer be refreshed. */
  onSessionExpired?: () => void;
}

export function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    params.append(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  meta?: PageMeta;
  error?: { code?: string; message?: string; details?: unknown };
}

async function parseBody<T>(res: Response): Promise<Envelope<T> | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as Envelope<T>;
  } catch {
    return null;
  }
}

function toError(
  status: number,
  env: Envelope<unknown> | null,
  fallbackText: string,
): ApiError {
  const err = env?.error;
  const code =
    err?.code ||
    (status === 401
      ? "UNAUTHORIZED"
      : status === 403
        ? "FORBIDDEN"
        : status === 404
          ? "NOT_FOUND"
          : "INTERNAL_ERROR");
  return new ApiError(status, code, err?.message || fallbackText, err?.details);
}

export function createApiClient(opts: ApiClientOptions) {
  const { baseUrl, tokenStore } = opts;
  const doFetch: typeof fetch = (...args) =>
    (opts.fetchImpl ?? globalThis.fetch)(...args);
  let refreshInFlight: Promise<string | null> | null = null;
  let sessionExpiredListener = opts.onSessionExpired;

  const expireSession = () => {
    tokenStore.clear();
    sessionExpiredListener?.();
  };

  /**
   * Single-flight token refresh: concurrent 401s share one `/auth/refresh` call.
   * Resolves to the new access token, or `null` when the session is no longer valid.
   */
  function refreshTokens(): Promise<string | null> {
    if (refreshInFlight) return refreshInFlight;
    const refreshToken = tokenStore.getRefreshToken();
    if (!refreshToken) {
      expireSession();
      return Promise.resolve(null);
    }
    refreshInFlight = (async () => {
      let res: Response;
      try {
        res = await doFetch(`${baseUrl}${API_PREFIX}/auth/refresh`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        throw new ApiError(
          0,
          "NETWORK_ERROR",
          "Unable to reach the server. Check your connection.",
        );
      }
      const env = await parseBody<AuthTokens>(res);
      if (!res.ok || !env?.success || !env.data?.accessToken) {
        expireSession();
        return null;
      }
      tokenStore.setTokens({
        accessToken: env.data.accessToken,
        refreshToken: env.data.refreshToken,
      });
      return env.data.accessToken;
    })().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  async function send<T>(
    path: string,
    options: RequestOptions,
    isRetry: boolean,
  ): Promise<ApiResult<T>> {
    const {
      method = "GET",
      query,
      body,
      formData,
      auth = true,
      idempotencyKey,
      signal,
    } = options;
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...options.headers,
    };
    let payload: BodyInit | undefined;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    const usedToken = auth ? tokenStore.getAccessToken() : null;
    if (usedToken) headers.Authorization = `Bearer ${usedToken}`;

    let res: Response;
    try {
      res = await doFetch(
        `${baseUrl}${API_PREFIX}${path}${buildQuery(query)}`,
        {
          method,
          headers,
          body: payload,
          signal,
        },
      );
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") throw e;
      throw new ApiError(
        0,
        "NETWORK_ERROR",
        "Unable to reach the server. Check your connection.",
      );
    }

    const env = await parseBody<T>(res);

    if (res.ok && (env === null || env.success !== false)) {
      return { data: (env?.data ?? undefined) as T, meta: env?.meta };
    }

    const error = toError(res.status, env, res.statusText || "Request failed");

    if (res.status === 401 && auth && !isRetry) {
      if (error.code === "TOKEN_EXPIRED") {
        // Another request may have already rotated the token while this one was in flight.
        const current = tokenStore.getAccessToken();
        const fresh =
          current && current !== usedToken ? current : await refreshTokens();
        if (fresh) return send<T>(path, options, true);
        throw error;
      }
      if (usedToken) expireSession();
    }
    throw error;
  }

  const request = <T>(path: string, options: RequestOptions = {}) =>
    send<T>(path, options, false);

  return {
    request,
    get: <T>(
      path: string,
      query?: Record<string, QueryValue>,
      signal?: AbortSignal,
    ) => request<T>(path, { method: "GET", query, signal }),
    post: <T>(
      path: string,
      body?: unknown,
      extra?: Omit<RequestOptions, "method" | "body">,
    ) => request<T>(path, { method: "POST", body: body ?? {}, ...extra }),
    put: <T>(
      path: string,
      body?: unknown,
      extra?: Omit<RequestOptions, "method" | "body">,
    ) => request<T>(path, { method: "PUT", body: body ?? {}, ...extra }),
    patch: <T>(
      path: string,
      body?: unknown,
      extra?: Omit<RequestOptions, "method" | "body">,
    ) => request<T>(path, { method: "PATCH", body: body ?? {}, ...extra }),
    delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
    upload: <T>(
      path: string,
      formData: FormData,
      extra?: Omit<RequestOptions, "method" | "formData">,
    ) => request<T>(path, { method: "POST", formData, ...extra }),
    refreshTokens,
    tokenStore,
    setSessionExpiredListener(listener: (() => void) | undefined) {
      sessionExpiredListener = listener;
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** App-wide client (browser token store). */
export const api: ApiClient = createApiClient({
  baseUrl: API_BASE_URL,
  tokenStore: createBrowserTokenStore(),
});

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  // RFC4122-ish fallback for very old browsers
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
