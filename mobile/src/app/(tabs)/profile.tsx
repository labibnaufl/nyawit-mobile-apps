import { Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import PlaceholderScreen from "@/components/PlaceholderScreen";
import { logout } from "@/features/auth/session";
import { colors, fontFamily, radius, spacing } from "@/theme/tokens";

export default function ProfileScreen() {
  const router = useRouter();

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <>
      <PlaceholderScreen
        title="Profile"
        note="Account, station, and session details will appear here."
      />
      <Pressable style={styles.button} onPress={signOut}>
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.foreground,
  },
});
