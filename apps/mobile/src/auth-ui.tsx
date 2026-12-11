import { pageLayout, palette } from "./theme";
import { useEffect, useState, type PropsWithChildren } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function AuthScreen({
  title,
  description,
  children,
  hero,
  error,
  onDismissError,
}: PropsWithChildren<{
  title: string;
  description: string;
  hero?: React.ReactNode;
  error?: { message: string } | null;
  onDismissError?: () => void;
}>) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.shell}>
          <Text style={styles.brand}>ServiceHub</Text>
          {hero}
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Text style={styles.body}>{description}</Text>
          </View>
          <View style={styles.authCard}>{children}</View>
        </View>
      </ScrollView>
      {error && onDismissError && <ErrorToast error={error} onDismiss={onDismissError} />}
    </SafeAreaView>
  );
}

function ErrorToast({ error, onDismiss }: { error: { message: string }; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [error, onDismiss]);

  return (
    <SafeAreaView edges={["top"]} pointerEvents="box-none" style={styles.toastLayer}>
      <View style={styles.toast}>
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={styles.toastText}
        >
          {error.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss error"
          onPress={onDismiss}
          style={styles.toastClose}
        >
          <Text style={styles.toastCloseText}>×</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function Field({
  label,
  showPasswordToggle,
  secureTextEntry,
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label: string; showPasswordToggle?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          style={[
            styles.input,
            props.multiline && styles.multiline,
            showPasswordToggle && styles.passwordInput,
            style,
            focused && styles.focused,
            props.editable === false && styles.readonly,
          ]}
          placeholderTextColor={palette.muted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          secureTextEntry={secureTextEntry && !(showPasswordToggle && visible)}
          {...props}
        />
        {showPasswordToggle && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            onPress={() => setVisible((previous) => !previous)}
            style={styles.passwordToggle}
          >
            <Text style={styles.passwordToggleText}>{visible ? "Hide" : "Show"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function Action({
  children,
  onPress,
  pending,
  secondary,
  danger,
}: {
  children: string;
  onPress: () => void;
  pending?: boolean;
  secondary?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: pending, busy: pending }}
      onPress={onPress}
      disabled={pending}
      style={({ pressed }) => [
        styles.action,
        secondary && styles.secondary,
        danger && styles.danger,
        (pressed || pending) && { opacity: 0.75 },
      ]}
    >
      <Text style={[styles.actionLabel, secondary && !danger && { color: palette.primary }]}>
        {children}
      </Text>
    </Pressable>
  );
}

export function Message({ children, error }: { children: string; error?: boolean }) {
  return (
    <Text
      accessibilityRole={error ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.feedback, error && styles.error]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  toastLayer: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, padding: 16 },
  toast: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    borderRadius: 12,
    elevation: 4,
  },
  toastText: { flex: 1, padding: 12, color: "#991B1B", fontSize: 14, lineHeight: 21 },
  toastClose: { minWidth: 48, minHeight: 48, justifyContent: "center", alignItems: "center" },
  toastCloseText: { color: "#991B1B", fontSize: 24 },
  safe: { flex: 1, backgroundColor: palette.background },
  scroll: { flexGrow: 1, padding: 24, justifyContent: "center" },
  shell: { width: "100%", maxWidth: 480, alignSelf: "center", gap: 24 },
  brand: { fontFamily: "Inter_700Bold", fontSize: 18, color: palette.primary },
  authCard: pageLayout.card,
  intro: { gap: 8 },
  title: { fontFamily: "Inter_700Bold", fontSize: 32, letterSpacing: -0.8, color: palette.text },
  body: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24, color: palette.muted },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: palette.text },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.inputBorder,
    backgroundColor: palette.surface,
    color: palette.text,
    fontSize: 16,
  },
  action: {
    minHeight: 52,
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  multiline: { minHeight: 112, paddingVertical: 12, textAlignVertical: "top" },
  focused: { borderColor: palette.primary, borderWidth: 2, paddingHorizontal: 13 },
  readonly: { backgroundColor: palette.background },
  danger: { backgroundColor: "#991B1B", borderColor: "#991B1B" },
  passwordInput: { paddingEnd: 76 },
  passwordToggle: {
    position: "absolute",
    end: 4,
    top: 0,
    bottom: 0,
    minWidth: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  passwordToggleText: { color: palette.primary, fontFamily: "Inter_600SemiBold", fontSize: 14 },
  secondary: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.primary },
  actionLabel: {
    textAlign: "center",
    color: palette.white,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  feedback: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.greenWash,
    color: palette.primary,
    fontSize: 14,
    lineHeight: 21,
  },
  error: { backgroundColor: "#FEF2F2", color: "#991B1B" },
});
