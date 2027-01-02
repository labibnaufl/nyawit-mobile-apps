import { getDb, getSyncState } from "@/services/db";

export interface StationRow {
  id: string;
  name: string;
  provinsi: string | null;
  kabupaten: string | null;
  kecamatan: string | null;
  desa: string | null;
  latitude: number | null;
  longitude: number | null;
  mapsLink: string | null;
  imageUrl: string | null;
  status: string | null;
  peatType: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DeviceRow {
  id: string;
  deviceId: string;
  deviceName: string;
  status: string | null;
  samplingInterval: number | null;
  stationId: string | null;
  updatedAt: string | null;
}

export interface ReadingRow {
  id: string;
  deviceId: string;
  unixTime: number;
  dateTime: string | null;
  createdAt: string | null;
  waterLevel: number | null;
  rainMeter: number | null;
  soilMoisture: number | null;
  soilTemperature: number | null;
  soilConductivity: number | null;
  phValue: number | null;
  battery: number | null;
  signalStrength: number | null;
}

export interface AlertRow {
  id: string;
  stationId: string | null;
  deviceId: string | null;
  alertType: string | null;
  priority: string | null;
  status: string | null;
  message: string | null;
  thresholdValue: number | null;
  actualValue: number | null;
  resolutionNote: string | null;
  resolvedById: string | null;
  resolvedAt: string | null;
  resolvedByName: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  pendingSync: number;
}

export type SensorMetric =
  | "waterLevel"
  | "rainMeter"
  | "soilMoisture"
  | "soilTemperature"
  | "soilConductivity"
  | "phValue"
  | "battery"
  | "signalStrength";

export type ReadingRange = "latest" | "7d" | "30d";

export interface ReadingPoint {
  unixTime: number;
  dateTime: string | null;
  value: number | null;
}

export interface DailyAggregateRow {
  deviceId: string;
  date: string;
  aggregateVersion: number;
  sampleCount: number | null;
  updatedAt: string | null;
  aggregates: unknown;
}

export interface DeviceStatusSummary {
  total: number;
  byStatus: Record<string, number>;
  averageBattery: number | null;
  lowBatteryCount: number;
}

export interface SyncInfo {
  lastSuccessfulSync: string | null;
  bundleVersion: string | null;
  ownerKey: string | null;
  cursors: Record<string, string>;
}

const METRIC_COLUMNS: Record<SensorMetric, string> = {
  waterLevel: "waterLevel",
  rainMeter: "rainMeter",
  soilMoisture: "soilMoisture",
  soilTemperature: "soilTemperature",
  soilConductivity: "soilConductivity",
  phValue: "phValue",
  battery: "battery",
  signalStrength: "signalStrength",
};

const LOW_BATTERY_THRESHOLD = 20;
const ACTIVE_ALERT_STATUSES = "('OPEN', 'PENDING', 'IN_PROGRESS')";

const STATION_SELECT =
  "id, name, provinsi, kabupaten, kecamatan, desa, latitude, longitude, mapsLink, imageUrl, status, peatType, createdAt, updatedAt";

const ALERT_SELECT =
  "id, stationId, deviceId, alertType, priority, status, message, thresholdValue, actualValue, resolutionNote, resolvedById, resolvedAt, resolvedByName, createdAt, updatedAt, pendingSync";

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function utcDateString(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export async function getStation(): Promise<StationRow | null> {
  const db = await getDb();
  return db.getFirstAsync<StationRow>(
    `SELECT ${STATION_SELECT} FROM stations LIMIT 1`
  );
}

export async function getDevices(): Promise<DeviceRow[]> {
  const db = await getDb();
  return db.getAllAsync<DeviceRow>(
    `SELECT id, deviceId, deviceName, status, samplingInterval, stationId, updatedAt
     FROM devices
     ORDER BY deviceName COLLATE NOCASE ASC`
  );
}

export async function getLatestReadings(): Promise<ReadingRow[]> {
  const db = await getDb();
  return db.getAllAsync<ReadingRow>(
    `SELECT r.* FROM readings_local r
     INNER JOIN (
       SELECT deviceId, MAX(unixTime) AS maxUnixTime
       FROM readings_local
       GROUP BY deviceId
     ) latest
       ON latest.deviceId = r.deviceId
      AND latest.maxUnixTime = r.unixTime
     ORDER BY r.deviceId ASC`
  );
}

export async function getDeviceStatusSummary(): Promise<DeviceStatusSummary> {
  const devices = await getDevices();
  const latest = await getLatestReadings();

  const byStatus: Record<string, number> = {};
  for (const device of devices) {
    const key = device.status ?? "UNKNOWN";
    byStatus[key] = (byStatus[key] ?? 0) + 1;
  }

  const batteries = latest
    .map((reading) => reading.battery)
    .filter((value): value is number => typeof value === "number");
  const averageBattery =
    batteries.length > 0
      ? batteries.reduce((sum, value) => sum + value, 0) / batteries.length
      : null;
  const lowBatteryCount = batteries.filter(
    (value) => value < LOW_BATTERY_THRESHOLD
  ).length;

  return {
    total: devices.length,
    byStatus,
    averageBattery,
    lowBatteryCount,
  };
}

export async function getReadings(options: {
  deviceId: string;
  metric: SensorMetric;
  range: ReadingRange;
}): Promise<ReadingPoint[]> {
  const db = await getDb();
  const column = METRIC_COLUMNS[options.metric];
  if (!column) {
    throw new Error(`Unknown sensor metric: ${String(options.metric)}`);
  }

  if (options.range === "latest") {
    const row = await db.getFirstAsync<ReadingPoint>(
      `SELECT unixTime, dateTime, ${column} AS value
       FROM readings_local
       WHERE deviceId = ?
       ORDER BY unixTime DESC
       LIMIT 1`,
      [options.deviceId]
    );
    return row ? [row] : [];
  }

  const days = options.range === "7d" ? 7 : 30;
  const cutoff = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
  return db.getAllAsync<ReadingPoint>(
    `SELECT unixTime, dateTime, ${column} AS value
     FROM readings_local
     WHERE deviceId = ? AND unixTime >= ?
     ORDER BY unixTime ASC`,
    [options.deviceId, cutoff]
  );
}

export async function getDailyAggregates(options: {
  deviceId: string;
  fromDate?: string;
  toDate?: string;
}): Promise<DailyAggregateRow[]> {
  const db = await getDb();
  const toDate = options.toDate ?? utcDateString(Date.now());
  const toMs = new Date(`${toDate}T00:00:00.000Z`).getTime();
  const minFromDate = Number.isNaN(toMs)
    ? utcDateString(Date.now() - 89 * 24 * 60 * 60 * 1000)
    : utcDateString(toMs - 89 * 24 * 60 * 60 * 1000);
  const fromDate =
    options.fromDate && options.fromDate > minFromDate
      ? options.fromDate
      : minFromDate;

  const rows = await db.getAllAsync<{
    deviceId: string;
    date: string;
    aggregateVersion: number;
    aggregatesJson: string;
    sampleCount: number | null;
    updatedAt: string | null;
  }>(
    `SELECT deviceId, date, aggregateVersion, aggregatesJson, sampleCount, updatedAt
     FROM daily_reading_aggregates
     WHERE deviceId = ? AND date >= ? AND date <= ?
     ORDER BY date ASC`,
    [options.deviceId, fromDate, toDate]
  );

  return rows.map((row) => ({
    deviceId: row.deviceId,
    date: row.date,
    aggregateVersion: row.aggregateVersion,
    sampleCount: row.sampleCount,
    updatedAt: row.updatedAt,
    aggregates: parseJson(row.aggregatesJson),
  }));
}

export async function getAlertsByStatus(status: string): Promise<AlertRow[]> {
  const db = await getDb();
  return db.getAllAsync<AlertRow>(
    `SELECT ${ALERT_SELECT} FROM alerts_local
     WHERE status = ?
     ORDER BY updatedAt DESC`,
    [status]
  );
}

export async function getAlertsByPriority(
  priority: string
): Promise<AlertRow[]> {
  const db = await getDb();
  return db.getAllAsync<AlertRow>(
    `SELECT ${ALERT_SELECT} FROM alerts_local
     WHERE priority = ?
     ORDER BY updatedAt DESC`,
    [priority]
  );
}

export async function getAlertsByType(alertType: string): Promise<AlertRow[]> {
  const db = await getDb();
  return db.getAllAsync<AlertRow>(
    `SELECT ${ALERT_SELECT} FROM alerts_local
     WHERE alertType = ?
     ORDER BY updatedAt DESC`,
    [alertType]
  );
}

export async function getAlertById(id: string): Promise<AlertRow | null> {
  const db = await getDb();
  return db.getFirstAsync<AlertRow>(
    `SELECT ${ALERT_SELECT} FROM alerts_local WHERE id = ?`,
    [id]
  );
}

export async function getAlertBadgeCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM alerts_local
     WHERE status IN ${ACTIVE_ALERT_STATUSES}`
  );
  return row?.count ?? 0;
}

export async function getSystemConfig(): Promise<Record<
  string,
  unknown
> | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ payloadJson: string }>(
    `SELECT payloadJson FROM system_config
     ORDER BY updatedAt DESC
     LIMIT 1`
  );
  if (!row) return null;
  const parsed = parseJson(row.payloadJson);
  return parsed && typeof parsed === "object" && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : null;
}

export async function getLastSuccessfulSync(): Promise<string | null> {
  return getSyncState("lastSuccessfulSync");
}

export async function getSyncInfo(): Promise<SyncInfo> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string | null }>(
    "SELECT key, value FROM sync_state"
  );
  const info: SyncInfo = {
    lastSuccessfulSync: null,
    bundleVersion: null,
    ownerKey: null,
    cursors: {},
  };
  for (const row of rows) {
    if (row.key === "lastSuccessfulSync") {
      info.lastSuccessfulSync = row.value;
    } else if (row.key === "bundleVersion") {
      info.bundleVersion = row.value;
    } else if (row.key === "ownerKey") {
      info.ownerKey = row.value;
    } else if (row.key.startsWith("cursor:") && row.value !== null) {
      info.cursors[row.key.slice("cursor:".length)] = row.value;
    }
  }
  return info;
}
