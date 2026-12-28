import { Ionicons } from "@react-native-vector-icons/ionicons";
import type { ComponentProps, PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { pageLayout, palette, spacing, typography } from "./theme";

type Icon = ComponentProps<typeof Ionicons>["name"];

export function WarmHero({ children }: PropsWithChildren) {
  return (
    <View style={styles.hero}>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        style={styles.wave}
      />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        style={styles.waveTwo}
      />
      {children}
    </View>
  );
}
export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {children}
    </Text>
  );
}
export function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
  compact,
}: {
  icon: Icon;
  title: string;
  subtitle?: React.ReactNode;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        compact && { flex: 1, minWidth: 0 },
        pressed && { backgroundColor: palette.accentWash },
      ]}
    >
      <View style={styles.tile}>
        <Ionicons name={icon} size={23} color={palette.primary} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label}>{title}</Text>
        {subtitle && <Text style={styles.sub}>{subtitle}</Text>}
      </View>
      {!compact && <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />}
    </Pressable>
  );
}
export const dashboardStyles = StyleSheet.create({
  greeting: { ...typography.title, color: palette.text },
  sub: { ...typography.body, color: palette.textSecondary },
  group: { gap: spacing.sm },
  grid: { flexDirection: "row", gap: spacing.sm },
  centered: { alignItems: "center", gap: spacing.sm },
});
const styles = StyleSheet.create({
  hero: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    overflow: "hidden",
    padding: spacing.lg,
    gap: spacing.sm,
  },
  wave: {
    position: "absolute",
    width: "130%",
    height: 115,
    borderRadius: 100,
    backgroundColor: palette.accentWash,
    top: -55,
    right: -65,
    transform: [{ rotate: "-12deg" }],
  },
  waveTwo: {
    position: "absolute",
    width: "100%",
    height: 95,
    borderRadius: 100,
    backgroundColor: palette.accentWash,
    top: -60,
    left: -45,
    transform: [{ rotate: "12deg" }],
  },
  title: { ...typography.section, color: palette.text },
  row: {
    ...pageLayout.card,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
    minHeight: 64,
  },
  tile: {
    width: 40,
    height: 44,
    borderRadius: 12,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { ...typography.control, color: palette.text },
  sub: {
    ...typography.caption,
    fontFamily: typography.body.fontFamily,
    color: palette.textSecondary,
  },
});
