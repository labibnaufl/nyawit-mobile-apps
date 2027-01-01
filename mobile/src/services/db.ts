import { Platform } from "react-native";
import * as SQLite from "expo-sqlite";

/**
 * Offline cache (Planning.md §6). PostgreSQL stays the source of truth;
 * this database only holds the synced working set:
 * raw readings 30 days + daily aggregates days 31-90.
 *
 * Schema changes go through versioned migrations keyed by
 * `PRAGMA user_version`. Each migration and its version bump run in one
 * transaction so an interrupted upgrade never leaves a half-applied schema.
 */
export const DATABASE_NAME = "nyawit.db";
export const DATABASE_VERSION = 2;

const MIGRATION_V1 = `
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
`;

const MIGRATION_V2 = `
ALTER TABLE stations ADD COLUMN kecamatan TEXT;
ALTER TABLE stations ADD COLUMN desa TEXT;
ALTER TABLE stations ADD COLUMN mapsLink TEXT;
ALTER TABLE stations ADD COLUMN imageUrl TEXT;
ALTER TABLE stations ADD COLUMN status TEXT;
ALTER TABLE stations ADD COLUMN createdAt TEXT;

ALTER TABLE alerts_local ADD COLUMN thresholdValue REAL;
ALTER TABLE alerts_local ADD COLUMN actualValue REAL;
ALTER TABLE alerts_local ADD COLUMN createdAt TEXT;
ALTER TABLE alerts_local ADD COLUMN resolvedByName TEXT;

CREATE TABLE IF NOT EXISTS system_config (
  id TEXT PRIMARY KEY,
  payloadJson TEXT NOT NULL,
  updatedAt TEXT
);

CREATE INDEX IF NOT EXISTS idx_alerts_local_status_priority
  ON alerts_local(status, priority);
`;

type Migration = (db: SQLite.SQLiteDatabase) => Promise<void>;

/** Index 0 = schema version 1, index 1 = schema version 2, etc. */
const MIGRATIONS: Migration[] = [
  async (db) => {
    await db.execAsync(MIGRATION_V1);
  },
  async (db) => {
    await db.execAsync(MIGRATION_V2);
  },
];

async function runInTransaction(
  db: SQLite.SQLiteDatabase,
  work: (txn: SQLite.SQLiteDatabase) => Promise<void>
): Promise<void> {
  if (Platform.OS === "web") {
    await db.withTransactionAsync(() => work(db));
    return;
  }
  await db.withExclusiveTransactionAsync(async (txn) => {
    await work(txn);
  });
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  // Connection-level setting; must stay outside a migration transaction.
  await db.execAsync("PRAGMA journal_mode = WAL;");

  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  const currentVersion = row?.user_version ?? 0;
  if (currentVersion > DATABASE_VERSION) {
    throw new Error(
      `Database schema ${currentVersion} is newer than app supports (${DATABASE_VERSION})`
    );
  }

  for (let version = currentVersion; version < DATABASE_VERSION; version += 1) {
    const migration = MIGRATIONS[version];
    await runInTransaction(db, async (txn) => {
      await migration(txn);
      await txn.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await migrate(db);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

type DbOrTxn = SQLite.SQLiteDatabase | undefined;

async function resolveDb(db?: DbOrTxn): Promise<SQLite.SQLiteDatabase> {
  return db ?? getDb();
}

export async function getSyncState(
  key: string,
  db?: DbOrTxn
): Promise<string | null> {
  const executor = await resolveDb(db);
  const row = await executor.getFirstAsync<{ value: string }>(
    "SELECT value FROM sync_state WHERE key = ?",
    [key]
  );
  return row?.value ?? null;
}

export async function setSyncState(
  key: string,
  value: string,
  db?: DbOrTxn
): Promise<void> {
  const executor = await resolveDb(db);
  await executor.runAsync(
    "INSERT INTO sync_state(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, value]
  );
}

export async function deleteSyncState(
  key: string,
  db?: DbOrTxn
): Promise<void> {
  const executor = await resolveDb(db);
  await executor.runAsync("DELETE FROM sync_state WHERE key = ?", [key]);
}

/** Clears every synced data table. Outbox jobs are never touched here. */
export async function clearSyncedTables(db?: DbOrTxn): Promise<void> {
  const executor = await resolveDb(db);
  await executor.execAsync(`
    DELETE FROM stations;
    DELETE FROM devices;
    DELETE FROM readings_local;
    DELETE FROM daily_reading_aggregates;
    DELETE FROM alerts_local;
    DELETE FROM system_config;
  `);
}

/**
 * Active = still needs to be pushed to the server (M2). Terminal statuses
 * are done, conflict and explicitly abandoned/permanent failures.
 */
export async function hasActiveOutboxJobs(db?: DbOrTxn): Promise<boolean> {
  const executor = await resolveDb(db);
  const row = await executor.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM outbox_jobs
     WHERE status NOT IN ('done', 'conflict', 'abandoned', 'permanent_failure')`
  );
  return (row?.count ?? 0) > 0;
}

/**
 * Exclusive write transaction helper. Android is the target platform;
 * on web (where exclusive transactions are unsupported) this falls back
 * to a regular transaction on the shared connection.
 */
export async function withExclusiveTransaction<T>(
  work: (txn: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDb();
  let result!: T;
  if (Platform.OS === "web") {
    await db.withTransactionAsync(async () => {
      result = await work(db);
    });
    return result;
  }
  await db.withExclusiveTransactionAsync(async (txn) => {
    result = await work(txn);
  });
  return result;
}
