import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import {
  clearToken,
  getStoredToken,
  login as apiLogin,
  storeToken,
  type LoginResponse,
} from "@/services/apiClient";

const DEVICE_ID_KEY = "nyawit.mobile.deviceId";
const USER_KEY = "nyawit.mobile.user";

/** Stable per-install device id, created once and kept in SecureStore. */
export async function getDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) return existing;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  return created;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<LoginResponse> {
  const deviceId = await getDeviceId();
  const appVersion =
    (Constants.expoConfig?.version as string | undefined) ?? "1.0.0";
  const result = await apiLogin(email.trim(), password, deviceId, appVersion);
  await storeToken(result.token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(result.user));
  return result;
}

export async function logout(): Promise<void> {
  // Token only (Planning.md §4.5): cache and outbox stay untouched.
  await clearToken();
  await SecureStore.deleteItemAsync(USER_KEY);
}

export async function hasSession(): Promise<boolean> {
  return (await getStoredToken()) !== null;
}
