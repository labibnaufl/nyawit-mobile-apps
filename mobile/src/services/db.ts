import * as SQLite from "expo-sqlite";

/**
 * Offline cache (Planning.md §6). PostgreSQL stays the source of truth;
 * this database only holds the synced working set:
 * raw readings 30 days + daily aggregates days 31-90.
 */
export const DATABASE_NAME = "nyawit.db";
export const DATABASE_VERSION = 1;

const SCHEMA = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provinsi TEXT,
  kabupaten TEXT,
  latitude REAL,
  longitude REAL,
  peatType TEXT,
  updatedAt TEXT
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  deviceId TEXT NOT NULL,
  deviceName TEXT NOT NULL,
  status TEXT,
  samplingInterval INTEGER,
  stationId TEXT,
  updatedAt TEXT
);

CREATE TABLE IF NOT EXISTS readings_local (
  id TEXT PRIMARY KEY,
  deviceId TEXT NOT NULL,
  unixTime INTEGER NOT NULL,
  dateTime TEXT,
  createdAt TEXT,
  waterLevel REAL,
  rainMeter REAL,
  soilMoisture REAL,
  soilTemperature REAL,
  soilConductivity REAL,
  phValue REAL,
  battery REAL,
  signalStrength REAL,
  UNIQUE(deviceId, unixTime)
);

CREATE TABLE IF NOT EXISTS daily_reading_aggregates (
  deviceId TEXT NOT NULL,
  date TEXT NOT NULL,
  aggregateVersion INTEGER NOT NULL,
  aggregatesJson TEXT NOT NULL,
  sampleCount INTEGER,
  updatedAt TEXT,
  UNIQUE(deviceId, date)
);

CREATE TABLE IF NOT EXISTS alerts_local (
  id TEXT PRIMARY KEY,
  stationId TEXT,
  deviceId TEXT,
  alertType TEXT,
  priority TEXT,
  status TEXT,
  message TEXT,
  resolutionNote TEXT,
  resolvedById TEXT,
  resolvedAt TEXT,
  updatedAt TEXT,
  pendingSync INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS outbox_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  payloadJson TEXT NOT NULL,
  clientItemId TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  lastError TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_state (
  key TEXT PRIMARY KEY,
  value TEXT
);

INSERT OR IGNORE INTO sync_state(key, value) VALUES ('databaseVersion', '${DATABASE_VERSION}');
`;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync(SCHEMA);
      return db;
    })();
  }
  return dbPromise;
}

export async function getSyncState(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM sync_state WHERE key = ?",
    [key]
  );
  return row?.value ?? null;
}

export async function setSyncState(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO sync_state(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, value]
  );
}
