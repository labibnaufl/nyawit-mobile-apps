import type { SQLiteDatabase } from "expo-sqlite";
import { ApiError, fetchManifest, pullCategory } from "@/services/apiClient";
import { getIsConnected } from "@/services/connectivity";
import {
  clearSyncedTables,
  getSyncState,
  hasActiveOutboxJobs,
  setSyncState,
  withExclusiveTransaction,
} from "@/services/db";
import { getStoredUser } from "@/features/auth/session";
import {
  resetSyncProgress,
  setCategoryProgress,
  setLastSuccessfulSync,
  setSyncUiStatus,
  SYNC_CATEGORIES,
  type SyncCategory,
} from "@/state/syncStatus";

export type SyncResult =
  | { status: "success" }
  | { status: "offline" }
  | { status: "auth-expired" }
  | { status: "error"; error: string };

interface CategoryConfig {
  category: SyncCategory;
  limit: number;
}

const CATEGORY_CONFIG: CategoryConfig[] = [
  { category: "station", limit: 1 },
  { category: "devices", limit: 200 },
  { category: "readings", limit: 2000 },
  { category: "aggregates", limit: 500 },
  { category: "alerts", limit: 200 },
  { category: "config", limit: 1 },
];

const OWNER_KEY = "ownerKey";
const LAST_SYNC_KEY = "lastSuccessfulSync";
const BUNDLE_VERSION_KEY = "bundleVersion";

type BindValue = string | number | null;

function cursorKey(category: SyncCategory): string {
  return `cursor:${category}`;
}

function asString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function runBatched(
  db: SQLiteDatabase,
  sql: string,
  rows: BindValue[][]
): Promise<void> {
  if (rows.length === 0) return;
  const statement = await db.prepareAsync(sql);
  try {
    for (const params of rows) {
      await statement.executeAsync(params);
    }
  } finally {
    await statement.finalizeAsync();
  }
}

async function upsertStations(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const id = asString(item.id);
    if (!id) continue;
    rows.push([
      id,
      asString(item.name) ?? "",
      asString(item.provinsi),
      asString(item.kabupaten),
      asNumber(item.latitude),
      asNumber(item.longitude),
      asString(item.peatType),
      asString(item.updatedAt),
      asString(item.kecamatan),
      asString(item.desa),
      asString(item.mapsLink),
      asString(item.imageUrl),
      asString(item.status),
      asString(item.createdAt),
    ]);
  }
  await runBatched(
    db,
    `INSERT INTO stations (
       id, name, provinsi, kabupaten, latitude, longitude, peatType, updatedAt,
       kecamatan, desa, mapsLink, imageUrl, status, createdAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       provinsi = excluded.provinsi,
       kabupaten = excluded.kabupaten,
       latitude = excluded.latitude,
       longitude = excluded.longitude,
       peatType = excluded.peatType,
       updatedAt = excluded.updatedAt,
       kecamatan = excluded.kecamatan,
       desa = excluded.desa,
       mapsLink = excluded.mapsLink,
       imageUrl = excluded.imageUrl,
       status = excluded.status,
       createdAt = excluded.createdAt`,
    rows
  );
}

async function upsertDevices(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const id = asString(item.id);
    if (!id) continue;
    rows.push([
      id,
      asString(item.deviceId) ?? "",
      asString(item.deviceName) ?? "",
      asString(item.status),
      asNumber(item.samplingInterval),
      asString(item.stationId),
      asString(item.updatedAt),
    ]);
  }
  await runBatched(
    db,
    `INSERT INTO devices (
       id, deviceId, deviceName, status, samplingInterval, stationId, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       deviceId = excluded.deviceId,
       deviceName = excluded.deviceName,
       status = excluded.status,
       samplingInterval = excluded.samplingInterval,
       stationId = excluded.stationId,
       updatedAt = excluded.updatedAt`,
    rows
  );
}

async function upsertReadings(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const id = asString(item.id);
    const deviceId = asString(item.deviceId);
    const unixTime = asNumber(item.unixTime);
    if (!id || !deviceId || unixTime === null) continue;
    rows.push([
      id,
      deviceId,
      Math.trunc(unixTime),
      asString(item.dateTime),
      asString(item.createdAt),
      asNumber(item.waterLevel),
      asNumber(item.rainMeter),
      asNumber(item.soilMoisture),
      asNumber(item.soilTemperature),
      asNumber(item.soilConductivity),
      asNumber(item.phValue),
      asNumber(item.battery),
      asNumber(item.signalStrength),
    ]);
  }
  await runBatched(
    db,
    `INSERT INTO readings_local (
       id, deviceId, unixTime, dateTime, createdAt,
       waterLevel, rainMeter, soilMoisture, soilTemperature,
       soilConductivity, phValue, battery, signalStrength
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(deviceId, unixTime) DO UPDATE SET
       id = excluded.id,
       dateTime = excluded.dateTime,
       createdAt = excluded.createdAt,
       waterLevel = excluded.waterLevel,
       rainMeter = excluded.rainMeter,
       soilMoisture = excluded.soilMoisture,
       soilTemperature = excluded.soilTemperature,
       soilConductivity = excluded.soilConductivity,
       phValue = excluded.phValue,
       battery = excluded.battery,
       signalStrength = excluded.signalStrength`,
    rows
  );
}

async function upsertAggregates(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const deviceId = asString(item.deviceId);
    const date = asString(item.date);
    if (!deviceId || !date) continue;
    rows.push([
      deviceId,
      date,
      asNumber(item.aggregateVersion) ?? 1,
      JSON.stringify(item.aggregates ?? null),
      asNumber(item.sampleCount),
      asString(item.updatedAt),
    ]);
  }
  await runBatched(
    db,
    `INSERT INTO daily_reading_aggregates (
       deviceId, date, aggregateVersion, aggregatesJson, sampleCount, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(deviceId, date) DO UPDATE SET
       aggregateVersion = excluded.aggregateVersion,
       aggregatesJson = excluded.aggregatesJson,
       sampleCount = excluded.sampleCount,
       updatedAt = excluded.updatedAt`,
    rows
  );
}

async function upsertAlerts(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const id = asString(item.id);
    if (!id) continue;
    const resolvedBy = asRecord(item.resolvedBy);
    rows.push([
      id,
      asString(item.stationId),
      asString(item.deviceId),
      asString(item.alertType),
      asString(item.priority),
      asString(item.status),
      asString(item.message),
      asString(item.resolutionNote),
      asString(item.resolvedById),
      asString(item.resolvedAt),
      asString(item.updatedAt),
      asNumber(item.thresholdValue),
      asNumber(item.actualValue),
      asString(item.createdAt),
      asString(resolvedBy.name),
    ]);
  }
  await runBatched(
    db,
    `INSERT INTO alerts_local (
       id, stationId, deviceId, alertType, priority, status, message,
       resolutionNote, resolvedById, resolvedAt, updatedAt, pendingSync,
       thresholdValue, actualValue, createdAt, resolvedByName
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       stationId = excluded.stationId,
       deviceId = excluded.deviceId,
       alertType = excluded.alertType,
       priority = excluded.priority,
       status = excluded.status,
       message = excluded.message,
       resolutionNote = excluded.resolutionNote,
       resolvedById = excluded.resolvedById,
       resolvedAt = excluded.resolvedAt,
       updatedAt = excluded.updatedAt,
       thresholdValue = excluded.thresholdValue,
       actualValue = excluded.actualValue,
       createdAt = excluded.createdAt,
       resolvedByName = excluded.resolvedByName`,
    rows
  );
}

async function upsertConfig(
  db: SQLiteDatabase,
  items: Record<string, unknown>[]
): Promise<void> {
  const rows: BindValue[][] = [];
  for (const item of items) {
    const id = asString(item.id);
    if (!id) continue;
    rows.push([id, JSON.stringify(item), asString(item.updatedAt)]);
  }
  await runBatched(
    db,
    `INSERT INTO system_config (id, payloadJson, updatedAt)
     VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       payloadJson = excluded.payloadJson,
       updatedAt = excluded.updatedAt`,
    rows
  );
}

async function upsertPage(
  db: SQLiteDatabase,
  category: SyncCategory,
  items: Record<string, unknown>[]
): Promise<void> {
  switch (category) {
    case "station":
      return upsertStations(db, items);
    case "devices":
      return upsertDevices(db, items);
    case "readings":
      return upsertReadings(db, items);
    case "aggregates":
      return upsertAggregates(db, items);
    case "alerts":
      return upsertAlerts(db, items);
    case "config":
      return upsertConfig(db, items);
  }
}

async function ensureOwner(owner: string): Promise<void> {
  const savedOwner = await getSyncState(OWNER_KEY);
  if (savedOwner === owner) return;

  if (await hasActiveOutboxJobs()) {
    throw new Error(
      "Active outbox jobs exist for a different owner; sync cancelled."
    );
  }

  await withExclusiveTransaction(async (txn) => {
    await clearSyncedTables(txn);
    await txn.runAsync("DELETE FROM sync_state");
    await setSyncState(OWNER_KEY, owner, txn);
  });
}

async function syncCategory(
  category: SyncCategory,
  limit: number
): Promise<void> {
  const key = cursorKey(category);
  let pages = 0;
  let itemsCount = 0;

  for (;;) {
    const cursor = await getSyncState(key);
    const page = await pullCategory<Record<string, unknown>>(
      category,
      cursor,
      limit
    );
    const items = Array.isArray(page.items) ? page.items : [];

    await withExclusiveTransaction(async (txn) => {
      await upsertPage(txn, category, items);
      if (page.nextCursor !== null && page.nextCursor !== undefined) {
        await setSyncState(key, page.nextCursor, txn);
      }
    });

    pages += 1;
    itemsCount += items.length;
    setCategoryProgress(category, { state: "syncing", pages, items: itemsCount });

    if (!page.hasMore) break;
    if (!page.nextCursor) break;
  }
}

async function pruneLegacyData(
  db: SQLiteDatabase,
  nowMs: number
): Promise<void> {
  const cutoffUnixSeconds = Math.floor(nowMs / 1000) - 30 * 24 * 60 * 60;
  const cutoffDate = new Date(nowMs - 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const cutoffIso = new Date(
    nowMs - 90 * 24 * 60 * 60 * 1000
  ).toISOString();

  await db.runAsync("DELETE FROM readings_local WHERE unixTime < ?", [
    cutoffUnixSeconds,
  ]);
  await db.runAsync("DELETE FROM daily_reading_aggregates WHERE date < ?", [
    cutoffDate,
  ]);
  await db.runAsync(
    `DELETE FROM alerts_local
     WHERE status = 'RESOLVED'
       AND pendingSync = 0
       AND resolvedAt IS NOT NULL
       AND resolvedAt < ?`,
    [cutoffIso]
  );
}

async function finishSync(
  serverTime: string,
  bundleVersion: string
): Promise<void> {
  const parsedTime = new Date(serverTime).getTime();
  const nowMs = Number.isNaN(parsedTime) ? Date.now() : parsedTime;

  await withExclusiveTransaction(async (txn) => {
    await pruneLegacyData(txn, nowMs);
    await setSyncState(LAST_SYNC_KEY, serverTime, txn);
    await setSyncState(BUNDLE_VERSION_KEY, bundleVersion, txn);
  });
}

let inFlight: Promise<SyncResult> | null = null;

function isAuthError(error: unknown): boolean {
  return (
    error instanceof ApiError && error.status === 401 && !error.isNetwork
  );
}

async function runSync(): Promise<SyncResult> {
  const connected = await getIsConnected();
  if (connected === false) {
    setSyncUiStatus("offline");
    return { status: "offline" };
  }

  const user = await getStoredUser();
  if (!user) {
    setSyncUiStatus("auth-expired", "Session expired. Please sign in again.");
    return { status: "auth-expired" };
  }

  resetSyncProgress();
  setSyncUiStatus("syncing");

  let activeCategory: SyncCategory | null = null;
  try {
    await ensureOwner(`${user.id}:${user.stationId}`);

    const manifest = await fetchManifest();

    for (const { category, limit } of CATEGORY_CONFIG) {
      activeCategory = category;
      setCategoryProgress(category, { state: "syncing" });
      await syncCategory(category, limit);
      setCategoryProgress(category, { state: "done" });
    }
    activeCategory = null;

    await finishSync(manifest.serverTime, manifest.bundleVersion);
    setLastSuccessfulSync(manifest.serverTime);
    setSyncUiStatus("idle");
    return { status: "success" };
  } catch (error) {
    if (activeCategory) {
      setCategoryProgress(activeCategory, { state: "error" });
    }
    if (isAuthError(error)) {
      setSyncUiStatus("auth-expired", "Session expired. Please sign in again.");
      return { status: "auth-expired" };
    }
    const message = error instanceof Error ? error.message : "Sync failed.";
    setSyncUiStatus("error", message);
    return { status: "error", error: message };
  }
}

export function syncAll(): Promise<SyncResult> {
  if (inFlight) return inFlight;
  inFlight = runSync().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

export async function hydrateSyncStatus(): Promise<void> {
  try {
    const lastSync = await getSyncState(LAST_SYNC_KEY);
    if (lastSync) setLastSuccessfulSync(lastSync);
  } catch {
    // Store still works with the in-memory default when DB is unavailable.
  }
}

export { SYNC_CATEGORIES };
