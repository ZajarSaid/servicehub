import { Ionicons } from "@react-native-vector-icons/ionicons";
import type { ComponentProps, PropsWithChildren } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Action } from "./auth-ui";
import { DottedBackground } from "./dotted-background";
import { pageLayout, palette, radius, spacing, typography } from "./theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

export function EmptyState(props: PropsWithChildren<{ icon: IconName; title: string }>) {
  return <TitledCard {...props} />;
}

export function TitledCard({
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
  tone?: "neutral" | "attention" | "positive" | "expired";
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

export function Page({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={pageLayout.screen}>
      <DottedBackground />
      <ScrollView
        contentContainerStyle={pageLayout.content}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        <PageHeading title={title} />
        {children}
      </ScrollView>
    </View>
  );
}

export function Screen({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Page title={title}>
      <View style={pageLayout.card}>{children}</View>
    </Page>
  );
}

export { Action as Button };

export function Body({ children }: PropsWithChildren) {
  return <Text style={styles.body}>{children}</Text>;
}

const styles = StyleSheet.create({
  hero: { paddingVertical: spacing.sm },
  heading: { ...typography.title, color: palette.text },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.accentWash,
  },
  stateTitle: { ...typography.section, color: palette.text },
  loading: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.control,
    ...typography.caption,
  },
  expired: { backgroundColor: palette.background, color: palette.errorInk },
  neutral: { backgroundColor: palette.background, color: palette.textSecondary },
  positive: { backgroundColor: palette.successWash, color: palette.success },
  attention: { backgroundColor: palette.warningWash, color: palette.warning },
  body: { ...typography.body, color: palette.textSecondary },
});
