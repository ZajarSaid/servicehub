import { colors } from "@servicehub/shared/theme/colors";

export const palette = {
  ...colors,
  inputBorder: colors.textSecondary,
  accentWash: colors.primaryLight + "40",
  successWash: colors.success + "12",
  warningWash: colors.warning + "12",
  errorWash: colors.error + "0D",
  // Stronger ink for small error text on tinted surfaces.
  errorInk: "#991B1B",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { control: 12, card: 16 } as const;

export const typography = {
  title: { fontFamily: "Inter_700Bold", fontSize: 28, lineHeight: 34 },
  section: { fontFamily: "Inter_700Bold", fontSize: 18, lineHeight: 24 },
  body: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24 },
  control: { fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: "Inter_600SemiBold", fontSize: 13, lineHeight: 18 },
} as const;

export const pageLayout = {
  screen: { flex: 1, backgroundColor: palette.background },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 600,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: palette.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.border,
  },
} as const;

export const stackAppearance = {
  contentStyle: { backgroundColor: palette.background },
  headerStyle: { backgroundColor: palette.surface },
  headerTintColor: palette.primaryDark,
  headerTitleStyle: { fontFamily: typography.title.fontFamily },
};

export const tabAppearance = {
  headerStyle: stackAppearance.headerStyle,
  headerTintColor: palette.primaryDark,
  headerTitleStyle: { fontFamily: typography.title.fontFamily },
  tabBarActiveTintColor: palette.primary,
  tabBarInactiveTintColor: palette.textSecondary,
  tabBarActiveBackgroundColor: palette.accentWash,
  tabBarStyle: { backgroundColor: palette.white, borderTopColor: palette.border },
  tabBarLabelStyle: { fontFamily: typography.control.fontFamily },
  sceneStyle: { backgroundColor: palette.background },
};
