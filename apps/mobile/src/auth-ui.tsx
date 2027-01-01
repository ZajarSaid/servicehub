import { Ionicons } from "@react-native-vector-icons/ionicons";
import { DottedBackground } from "./dotted-background";
import { pageLayout, palette, radius, spacing, typography } from "./theme";
import { useEffect, useState, type PropsWithChildren } from "react";
import {
  KeyboardAvoidingView,
  Platform,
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
  frameless = false,
  hero,
  progress,
  error,
  onDismissError,
}: PropsWithChildren<{
  title: string;
  description: string;
  frameless?: boolean;
  hero?: React.ReactNode;
  progress?: React.ReactNode;
  error?: { title?: string; message: string } | null;
  onDismissError?: () => void;
}>) {
  return (
    <KeyboardAvoidingView style={styles.safe} enabled={Platform.OS === "android"} behavior="height">
      <SafeAreaView style={styles.safe}>
        <DottedBackground />
        <ScrollView
          style={{ flex: 1 }}
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "none"}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
          <View style={styles.shell}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}>
                <Ionicons
                  name="shield-outline"
                  size={20}
                  color={palette.primary}
                  accessible={false}
                />
              </View>
              <Text style={styles.brand}>ServiceHub</Text>
            </View>
            {hero}
            <View style={[styles.intro, Boolean(hero) && styles.centered]}>
              <Text
                accessibilityRole="header"
                style={[styles.title, Boolean(hero) && styles.centerText]}
              >
                {title}
              </Text>
              <Text style={[styles.body, Boolean(hero) && styles.centerText]}>{description}</Text>
            </View>
            {progress}
            <View style={frameless ? { gap: spacing.md } : styles.authCard}>{children}</View>
          </View>
        </ScrollView>
        {error && onDismissError && <ErrorToast error={error} onDismiss={onDismissError} />}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

function ErrorToast({
  error,
  onDismiss,
}: {
  error: { title?: string; message: string };
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [error, onDismiss]);

  return (
    <SafeAreaView edges={["top"]} pointerEvents="box-none" style={styles.toastLayer}>
      <View style={styles.toast}>
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: palette.errorWash, borderRadius: radius.control },
          ]}
        />
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={styles.toastText}
        >
          {error.title && (
            <Text style={typography.control}>
              {error.title}
              {"\n"}
            </Text>
          )}
          {error.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss error"
          onPress={onDismiss}
          style={styles.toastClose}
        >
          <Ionicons name="close" size={22} color={palette.errorInk} accessible={false} />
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
          placeholderTextColor={palette.textSecondary}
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
            <Ionicons
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={22}
              color={palette.primary}
              accessible={false}
            />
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
        pressed && !secondary && !danger && styles.pressed,
        pressed && (secondary || danger) && styles.pressedAlternate,
        pending && styles.pending,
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
    backgroundColor: palette.white,
    borderColor: palette.error,
    borderWidth: 1,
    borderRadius: radius.control,
    elevation: 4,
  },
  toastText: {
    flex: 1,
    padding: spacing.md,
    color: palette.errorInk,
    fontSize: 14,
    lineHeight: 21,
  },
  toastClose: { minWidth: 48, minHeight: 48, justifyContent: "center", alignItems: "center" },
  safe: { flex: 1, backgroundColor: palette.background },
  scroll: { flexGrow: 1, padding: 24, justifyContent: "center" },
  shell: { width: "100%", maxWidth: 480, alignSelf: "center", gap: 24 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { ...typography.section, color: palette.primary },
  authCard: pageLayout.card,
  intro: { gap: spacing.sm },
  centered: { alignItems: "center" },
  centerText: { textAlign: "center" },
  title: { ...typography.title, letterSpacing: -0.5, color: palette.text },
  body: { ...typography.body, color: palette.textSecondary },
  label: { ...typography.control, color: palette.text },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: palette.inputBorder,
    backgroundColor: palette.white,
    color: palette.text,
    ...typography.body,
  },
  action: {
    minHeight: 52,
    padding: spacing.md,
    borderRadius: radius.control,
    backgroundColor: palette.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { backgroundColor: palette.primaryDark },
  pressedAlternate: { opacity: 0.85 },
  pending: { opacity: 0.6 },
  multiline: { minHeight: 112, paddingVertical: 12, textAlignVertical: "top" },
  focused: { borderColor: palette.primary, borderWidth: 2, paddingHorizontal: 13 },
  readonly: { backgroundColor: palette.background },
  danger: { backgroundColor: palette.errorInk, borderColor: palette.errorInk },
  passwordInput: { paddingEnd: 60 },
  passwordToggle: {
    position: "absolute",
    end: 4,
    top: 0,
    bottom: 0,
    minWidth: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.primary },
  actionLabel: {
    textAlign: "center",
    color: palette.white,
    ...typography.control,
  },
  feedback: {
    padding: spacing.md,
    borderRadius: radius.control,
    backgroundColor: palette.successWash,
    color: palette.success,
    fontSize: 14,
    lineHeight: 21,
  },
  error: { backgroundColor: palette.errorWash, color: palette.errorInk },
});
