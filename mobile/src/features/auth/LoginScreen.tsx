import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { loginWithEmail } from "@/features/auth/session";
import { colors, fontFamily, radius, spacing, type } from "@/theme/tokens";

const DEMO_EMAIL = "admin.sebangau@lpa.id";
const DEMO_PASSWORD = "AdminLokasi@LPA123";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      await loginWithEmail(email, password);
      router.replace("/(tabs)/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.logoText}>Nyawit</Text>
      <Text style={styles.byline}>by Lestari Prima Agritech</Text>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.subtitle}>Sign in to your station workspace.</Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (value.trim() === DEMO_EMAIL) setPassword(DEMO_PASSWORD);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="you@lpa.id"
        accessibilityLabel="Email"
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Password"
        accessibilityLabel="Password"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.button, busy && styles.buttonBusy]}
        onPress={submit}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Sign in</Text>
        )}
      </Pressable>

      <Text style={styles.caption}>
        Locked out? Ask the Super Admin to reset your access.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  logoText: {
    fontFamily: fontFamily.medium,
    fontSize: 28,
    lineHeight: 36,
    color: colors.foreground,
  },
  byline: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedForeground,
    marginBottom: spacing.xl,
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
    marginBottom: spacing.xl,
  },
  label: {
    fontFamily: fontFamily.regular,
    ...type.caption,
    color: colors.foreground,
    marginBottom: spacing.xs,
  },
  input: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.foreground,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
    marginBottom: spacing.lg,
  },
  error: {
    fontFamily: fontFamily.regular,
    ...type.body,
    color: colors.dangerFg,
    marginBottom: spacing.lg,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brandStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonBusy: { opacity: 0.6 },
  buttonText: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: "#FFFFFF",
  },
  caption: {
    fontFamily: fontFamily.regular,
    ...type.caption,
    color: colors.mutedForeground,
    marginTop: spacing.lg,
    textAlign: "center",
  },
});
