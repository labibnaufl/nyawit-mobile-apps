import { useSyncExternalStore } from "react";

export type SyncUiStatus =
  | "idle"
  | "syncing"
  | "offline"
  | "auth-expired"
  | "error";

export type SyncCategory =
  | "station"
  | "devices"
  | "readings"
  | "aggregates"
  | "alerts"
  | "config";

export type CategorySyncState = "pending" | "syncing" | "done" | "error";

export interface CategoryProgress {
  state: CategorySyncState;
  pages: number;
  items: number;
}

export interface SyncStatusState {
  status: SyncUiStatus;
  error: string | null;
  progress: Record<SyncCategory, CategoryProgress>;
  lastSuccessfulSync: string | null;
}

export const SYNC_CATEGORIES: SyncCategory[] = [
  "station",
  "devices",
  "readings",
  "aggregates",
  "alerts",
  "config",
];

function emptyProgress(): Record<SyncCategory, CategoryProgress> {
  return {
    station: { state: "pending", pages: 0, items: 0 },
    devices: { state: "pending", pages: 0, items: 0 },
    readings: { state: "pending", pages: 0, items: 0 },
    aggregates: { state: "pending", pages: 0, items: 0 },
    alerts: { state: "pending", pages: 0, items: 0 },
    config: { state: "pending", pages: 0, items: 0 },
  };
}

let state: SyncStatusState = {
  status: "idle",
  error: null,
  progress: emptyProgress(),
  lastSuccessfulSync: null,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function setState(next: SyncStatusState) {
  state = next;
  emit();
}

export function getSyncStatus(): SyncStatusState {
  return state;
}

export function subscribeSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSyncUiStatus(
  status: SyncUiStatus,
  error: string | null = null
): void {
  setState({ ...state, status, error });
}

export function setLastSuccessfulSync(value: string | null): void {
  if (state.lastSuccessfulSync === value) return;
  setState({ ...state, lastSuccessfulSync: value });
}

export function resetSyncProgress(): void {
  setState({ ...state, progress: emptyProgress() });
}

export function setCategoryProgress(
  category: SyncCategory,
  patch: Partial<CategoryProgress>
): void {
  setState({
    ...state,
    progress: {
      ...state.progress,
      [category]: { ...state.progress[category], ...patch },
    },
  });
}

export function useSyncStatus(): SyncStatusState {
  return useSyncExternalStore(subscribeSyncStatus, getSyncStatus, getSyncStatus);
}
