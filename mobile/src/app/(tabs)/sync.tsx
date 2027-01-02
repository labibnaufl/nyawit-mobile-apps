import { useEffect } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fontFamily, radius, spacing, type } from "@/theme/tokens";
import { syncAll, hydrateSyncStatus } from "@/services/syncService";
import {
  SYNC_CATEGORIES,
  useSyncStatus,
  type SyncUiStatus,
} from "@/state/syncStatus";

const STATUS_LABEL: Record<SyncUiStatus, string> = {
  idle: "Idle",
  syncing: "Syncing",
  offline: "Offline",
  "auth-expired": "Session expired",
  error: "Sync error",
};

function formatLastSync(value: string | null): string {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function SyncScreen() {
  const syncStatus = useSyncStatus();
  const isSyncing = syncStatus.status === "syncing";

  useEffect(() => {
    void hydrateSyncStatus();
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Sync</Text>
      <Text style={styles.subtitle}>
        Pull the latest station, readings, aggregates, and alerts into the local cache.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Status</Text>
        <Text style={styles.value}>{STATUS_LABEL[syncStatus.status]}</Text>
        {syncStatus.error ? (
          <Text style={styles.error}>{syncStatus.error}</Text>
        ) : null}
        <View style={styles.divider} />
        <Text style={styles.label}>Last successful sync</Text>
        <Text style={styles.value}>
          {formatLastSync(syncStatus.lastSuccessfulSync)}
        </Text>
      </View>

      <Pressable
        style={[styles.button, isSyncing && styles.buttonBusy]}
        onPress={() => {
          void syncAll();
        }}
        disabled={isSyncing}
        accessibilityRole="button"
        accessibilityLabel="Sync Data"
      >
        {isSyncing ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Sync Data</Text>
        )}
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.label}>Progress</Text>
        {SYNC_CATEGORIES.map((category) => {
          const progress = syncStatus.progress[category];
          return (
            <View key={category} style={styles.row}>
              <Text style={styles.category}>{category}</Text>
              <Text style={styles.progressText}>
                {progress.state} · {progress.pages} pages · {progress.items} items
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  title: {
    fontFamily: fontFamily.medium,
    ...type.pageTitle,
    color: colors.foreground,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    ...type.body,
    color: colors.mutedForeground,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.xs,
    backgroundColor: colors.card,
  },
  label: {
    fontFamily: fontFamily.regular,
    ...type.caption,
    color: colors.mutedForeground,
  },
  value: {
    fontFamily: fontFamily.medium,
    ...type.cardTitle,
    color: colors.foreground,
  },
  error: {
    fontFamily: fontFamily.regular,
    ...type.caption,
    color: colors.dangerFg,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brandStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonBusy: {
    opacity: 0.6,
  },
  buttonText: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: "#FFFFFF",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  category: {
    fontFamily: fontFamily.medium,
    ...type.body,
    color: colors.foreground,
  },
  progressText: {
    fontFamily: fontFamily.regular,
    ...type.micro,
    color: colors.mutedForeground,
    flexShrink: 1,
    textAlign: "right",
  },
});
