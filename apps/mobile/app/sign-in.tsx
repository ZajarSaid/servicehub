import { emailSchema, loginSchema, registerSchema } from "@servicehub/shared/auth";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Choice, styles } from "../src/catalog-ui";
import { Action, AuthScreen, Field, Message } from "../src/auth-ui";
import { authRequest, useSession } from "../src/session";
import { palette, spacing, typography } from "../src/theme";

const screens = {
  login: ["Welcome back", "Sign in to your ServiceHub account.", "Sign in"],
  register: ["Create your account", "Choose how you’ll use ServiceHub.", "Create account"],
  "forgot-password": [
    "Reset your password",
    "We’ll send a link to the email you registered with.",
    "Send reset link",
  ],
} as const;

export default function SignIn() {
  const [mode, setMode] = useState<keyof typeof screens>("login");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "PROVIDER">("CUSTOMER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<{ message: string } | null>(null);
  const dismissError = useCallback(() => setError(null), []);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const { login } = useSession();
  const [title, description, label] = screens[mode];

  function change(next: keyof typeof screens) {
    setMode(next);
    dismissError();
    setMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  async function submit() {
    const schema =
      mode === "register" ? registerSchema : mode === "login" ? loginSchema : emailSchema;
    const result = schema.safeParse({ email, name, password, role });
    if (!result.success) {
      setError({ message: result.error.issues[0].message });
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setError({ message: "Passwords don't match. Enter the same password in both fields." });
      return;
    }
    setPending(true);
    dismissError();
    setMessage("");
    try {
      if (mode === "login") await login(result.data.email, password);
      else {
        await authRequest(mode, result.data);
        if (mode === "register") change("login");
        setMessage(
          mode === "forgot-password"
            ? "If an account exists, check your inbox for a reset link."
            : "Check your inbox for an activation link, then return here to sign in.",
        );
      }
    } catch (cause) {
      setError({
        message:
          mode === "login"
            ? cause instanceof Error &&
              [
                "Check your email and password and make sure your account is activated.",
                "Too many requests. Try again later.",
              ].includes(cause.message)
              ? cause.message
              : "Check your connection and try again."
            : cause instanceof Error
              ? cause.message
              : "Couldn’t connect. Try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen
      title={title}
      description={description}
      error={error && mode === "login" ? { ...error, title: "Couldn’t sign in" } : error}
      onDismissError={dismissError}
    >
      <View style={{ gap: 16 }}>
        {mode === "register" && (
          <>
            <Field
              label="Full name"
              placeholder="Enter your full name"
              value={name}
              onChangeText={setName}
              autoComplete="name"
              maxLength={80}
            />
            <Text accessibilityRole="header" style={styles.meta}>
              Account type
            </Text>
            <View style={styles.chips}>
              <Choice
                selected={role === "CUSTOMER"}
                disabled={pending}
                onPress={() => setRole("CUSTOMER")}
              >
                Customer
              </Choice>
              <Choice
                selected={role === "PROVIDER"}
                disabled={pending}
                onPress={() => setRole("PROVIDER")}
              >
                Service provider
              </Choice>
            </View>
          </>
        )}
        <Field
          label="Email address"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          maxLength={254}
        />
        {(mode === "login" || mode === "register") && (
          <Field
            key={mode}
            label="Password"
            placeholder={mode === "register" ? "Use at least 8 characters" : "Enter your password"}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
            showPasswordToggle
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            maxLength={128}
          />
        )}
        {mode === "register" && (
          <Field
            label="Confirm password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            autoCapitalize="none"
            secureTextEntry
            showPasswordToggle
            autoComplete="new-password"
            maxLength={128}
          />
        )}
        {mode === "login" && (
          <Pressable
            accessibilityRole="link"
            disabled={pending}
            onPress={() => change("forgot-password")}
            style={loginStyles.forgot}
          >
            <Text style={loginStyles.link}>Forgot password?</Text>
          </Pressable>
        )}
        {message && <Message>{message}</Message>}
        <Action pending={pending} onPress={() => void submit()}>
          {pending ? "Please wait." : label}
        </Action>
        {mode === "login" ? (
          <View style={loginStyles.registerRow}>
            <Text style={loginStyles.prompt}>Don’t have an account?</Text>
            <Pressable
              accessibilityRole="link"
              disabled={pending}
              onPress={() => change("register")}
              style={loginStyles.register}
            >
              <Text style={loginStyles.link}>Register</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="link"
            disabled={pending}
            onPress={() => change("login")}
            style={loginStyles.backLink}
          >
            <Text style={loginStyles.link}>Back to sign in</Text>
          </Pressable>
        )}
      </View>
    </AuthScreen>
  );
}

const loginStyles = StyleSheet.create({
  backLink: {
    alignSelf: "center",
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  forgot: {
    alignSelf: "flex-end",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    marginTop: -spacing.sm,
  },
  registerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    columnGap: spacing.xs,
  },
  register: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.sm },
  prompt: {
    ...typography.control,
    color: palette.textSecondary,
    textAlign: "center",
    flexShrink: 1,
  },
  link: { ...typography.control, color: palette.primary, textDecorationLine: "underline" },
});
