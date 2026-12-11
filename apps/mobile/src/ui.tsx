import { Ionicons } from "@react-native-vector-icons/ionicons";
import type { ComponentProps, PropsWithChildren } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Action } from "./auth-ui";
import { pageLayout, palette } from "./theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

export function EmptyState({
  icon,
  title,
  children,
}: PropsWithChildren<{ icon: IconName; title: string }>) {
  return (
    <View style={pageLayout.card}>
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.iconTile}
      >
        <Ionicons name={icon} size={22} color={palette.primary} />
      </View>
      <Text accessibilityRole="header" style={styles.stateTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={styles.loading}
    >
      <ActivityIndicator color={palette.primary} />
      <Text style={styles.body}>{label}</Text>
    </View>
  );
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: string;
  tone?: "neutral" | "attention" | "positive";
}) {
  return (
    <Text accessibilityLiveRegion="polite" style={[styles.badge, styles[tone]]}>
      {children}
    </Text>
  );
}

export function PageHeading({ title }: { title: string }) {
  return (
    <View style={styles.hero}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
    </View>
  );
}

export function Screen({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <ScrollView style={pageLayout.screen} contentContainerStyle={pageLayout.content}>
      <PageHeading title={title} />
      <View style={pageLayout.card}>{children}</View>
    </ScrollView>
  );
}

export { Action as Button };

export function Body({ children }: PropsWithChildren) {
  return <Text style={styles.body}>{children}</Text>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: palette.text, borderRadius: 24, padding: 22 },
  heading: { fontFamily: "Inter_700Bold", fontSize: 28, color: palette.white },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.greenWash,
  },
  stateTitle: { color: palette.text, fontFamily: "Inter_700Bold", fontSize: 18 },
  loading: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  neutral: { backgroundColor: palette.background, color: palette.muted },
  positive: { backgroundColor: palette.greenWash, color: palette.primary },
  attention: { backgroundColor: palette.amberWash, color: palette.amberInk },
  body: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24, color: palette.muted },
});
