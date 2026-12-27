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

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function storeToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export interface LoginResponse {
  token: string;
  expiresInSeconds: number;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    stationId: string;
  };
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getStoredToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => null)) as T & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data?.error ?? `Request failed (${response.status})`);
  }
  return data;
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

export function refreshToken(): Promise<{
  token: string;
  expiresInSeconds: number;
}> {
  return request("/api/mobile/v1/auth/refresh", { method: "POST" });
}

export function fetchMe(): Promise<unknown> {
  return request("/api/mobile/v1/me");
}

export function fetchManifest(): Promise<{
  serverTime: string;
  bundleVersion: string;
  counts: Record<string, number>;
}> {
  return request("/api/mobile/v1/sync/manifest");
}

export function pullCategory<T = Record<string, unknown>>(
  category: string,
  cursor: string | null,
  limit: number
): Promise<PullResponse<T>> {
  const params = new URLSearchParams({ category, limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return request<PullResponse<T>>(`/api/mobile/v1/sync/pull?${params}`);
}
