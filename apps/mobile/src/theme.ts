export const palette = {
  background: "#faf8ed",
  surface: "#fffef8",
  white: "#ffffff",
  primary: "#236044",
  text: "#173c2c",
  muted: "#49584e",
  border: "#dedbc8",
  inputBorder: "#778679",
  greenWash: "#e8f1e8",
  onDarkMuted: "#dce9df",
  amberWash: "#fff1cb",
  amberInk: "#754707",
} as const;

export const pageLayout = {
  screen: { flex: 1, backgroundColor: palette.background },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 600,
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
  card: {
    padding: 18,
    gap: 16,
    backgroundColor: palette.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.border,
  },
} as const;

export const stackAppearance = {
  contentStyle: { backgroundColor: palette.background },
  headerStyle: { backgroundColor: palette.surface },
  headerTintColor: palette.text,
  headerTitleStyle: { fontFamily: "Inter_700Bold" },
};

export const tabAppearance = {
  headerStyle: stackAppearance.headerStyle,
  headerTintColor: palette.text,
  headerTitleStyle: { fontFamily: "Inter_700Bold" },
  tabBarActiveTintColor: palette.primary,
  tabBarInactiveTintColor: palette.muted,
  tabBarActiveBackgroundColor: palette.greenWash,
  tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
  tabBarLabelStyle: { fontFamily: "Inter_600SemiBold" },
  sceneStyle: { backgroundColor: palette.background },
};
