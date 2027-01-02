import { useEffect } from "react";
import { AppState } from "react-native";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import {
  ArrowsClockwise,
  Bell,
  House,
  Pulse,
  User,
} from "phosphor-react-native";
import { hasSession } from "@/features/auth/session";
import { hydrateSyncStatus, syncAll } from "@/services/syncService";
import { colors, fontFamily } from "@/theme/tokens";

function tabIcon(Icon: typeof House) {
  return function TabIcon({
    color,
    size,
  }: {
    focused: boolean;
    color: ColorValue;
    size: number;
  }) {
    return <Icon color={String(color ?? colors.mutedForeground)} size={size} />;
  };
}

export default function TabsLayout() {
  useEffect(() => {
    let cancelled = false;

    async function triggerSync() {
      if (cancelled) return;
      if (!(await hasSession())) return;
      void hydrateSyncStatus();
      void syncAll();
    }

    void triggerSync();
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") void triggerSync();
    });

    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: { fontFamily: fontFamily.regular, fontSize: 12 },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarIcon: tabIcon(House),
        }}
      />
      <Tabs.Screen
        name="monitoring"
        options={{
          title: "Monitoring",
          tabBarIcon: tabIcon(Pulse),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: tabIcon(Bell),
        }}
      />
      <Tabs.Screen
        name="sync"
        options={{
          title: "Sync",
          tabBarIcon: tabIcon(ArrowsClockwise),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: tabIcon(User),
        }}
      />
    </Tabs>
  );
}
