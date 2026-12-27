import { StyleSheet, Text, View } from "react-native";
import { colors, fontFamily, spacing, type } from "@/theme/tokens";

export default function PlaceholderScreen({
  title,
  note,
}: {
  title: string;
  note: string;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  title: {
    fontFamily: fontFamily.medium,
    ...type.pageTitle,
    color: colors.foreground,
    marginBottom: spacing.sm,
  },
  note: {
    fontFamily: fontFamily.regular,
    ...type.body,
    color: colors.mutedForeground,
  },
});
