import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

/**
 * HTTP client for /api/mobile/v1/* (Planning.md §4.2/§5).
 * Base URL: extra.apiBaseUrl in app.json.
 *  - Android emulator: http://10.0.2.2:3000 (host machine)
 *  - Physical phone:   http://<LAN-IP>:3000 with `next dev -H 0.0.0.0`
 */
const BASE_URL: string =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ??
  "http://10.0.2.2:3000";

const TOKEN_KEY = "nyawit.mobile.token";
const REQUEST_TIMEOUT_MS = 15_000;

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function storeToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  stationId: string;
}

export interface LoginResponse {
  token: string;
  expiresInSeconds: number;
  user: AuthUser;
  station: {
    id: string;
    name: string;
    provinsi: string;
    kabupaten: string;
    latitude: number;
    longitude: number;
    peatType: string | null;
    status: string;
  } | null;
}

export interface PullResponse<T = Record<string, unknown>> {
  category: string;
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  serverTime: string;
}

export interface ManifestResponse {
  serverTime: string;
  bundleVersion: string;
  counts: Record<string, number>;
}

export interface RefreshResponse {
  token: string;
  expiresInSeconds: number;
}

/**
 * Structured API failure. `body` keeps the server payload so M2 can act on
 * 409 conflict state, and `isNetwork` distinguishes transport failures from
 * HTTP responses.
 */
export class ApiError extends Error {
  readonly status: number | null;
  readonly body: unknown;
  readonly isNetwork: boolean;

  constructor(
    message: string,
    options: {
      status?: number | null;
      body?: unknown;
      isNetwork?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? null;
    this.body = options.body ?? null;
    this.isNetwork = options.isNetwork ?? false;
  }
}

function errorMessageFromBody(data: unknown, status: number): string {
  if (
    data &&
    typeof data === "object" &&
    "error" in data &&
    typeof (data as { error?: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return `Request failed (${status})`;
}

async function doRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getStoredToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    const message = controller.signal.aborted
      ? "Request timed out. Check your connection."
      : "Network request failed. Check your connection.";
    throw new ApiError(message, { isNetwork: true });
  } finally {
    clearTimeout(timeout);
  }

  const data = (await response.json().catch(() => null)) as T | null;
  if (!response.ok) {
    throw new ApiError(errorMessageFromBody(data, response.status), {
      status: response.status,
      body: data,
    });
  }
  return data as T;
}

/**
 * Performs a request. With `retryAuth`, a single 401 triggers one silent
 * refresh attempt and a retry; if refresh fails the original 401 is thrown
 * so callers can mark the session as auth-expired without dropping cache.
 */
async function request<T>(
  path: string,
  init?: RequestInit,
  options: { retryAuth?: boolean } = {}
): Promise<T> {
  try {
    return await doRequest<T>(path, init);
  } catch (error) {
    if (
      options.retryAuth &&
      error instanceof ApiError &&
      error.status === 401 &&
      !error.isNetwork
    ) {
      try {
        await refreshToken();
      } catch {
        throw error;
      }
      return await doRequest<T>(path, init);
    }
    throw error;
  }
}

export function login(
  email: string,
  password: string,
  deviceId: string,
  appVersion: string
): Promise<LoginResponse> {
  return request<LoginResponse>("/api/mobile/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password, deviceId, appVersion }),
  });
}

export async function refreshToken(): Promise<RefreshResponse> {
  const result = await request<RefreshResponse>(
    "/api/mobile/v1/auth/refresh",
    { method: "POST" }
  );
  await storeToken(result.token);
  return result;
}

export function fetchMe(): Promise<unknown> {
  return request("/api/mobile/v1/me", undefined, { retryAuth: true });
}

export function fetchManifest(): Promise<ManifestResponse> {
  return request<ManifestResponse>(
    "/api/mobile/v1/sync/manifest",
    undefined,
    { retryAuth: true }
  );
}

export function pullCategory<T = Record<string, unknown>>(
  category: string,
  cursor: string | null,
  limit: number
): Promise<PullResponse<T>> {
  const params = new URLSearchParams({ category, limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return request<PullResponse<T>>(
    `/api/mobile/v1/sync/pull?${params}`,
    undefined,
    { retryAuth: true }
  );
}
