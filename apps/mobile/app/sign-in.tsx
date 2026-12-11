import { emailSchema, loginSchema, registerSchema } from "@servicehub/shared/auth";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { Choice, styles } from "../src/catalog-ui";
import { Action, AuthScreen, Field, Message } from "../src/auth-ui";
import { authRequest, useSession } from "../src/session";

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
        message: cause instanceof Error ? cause.message : "Couldn’t connect. Try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen title={title} description={description} error={error} onDismissError={dismissError}>
      <View style={{ gap: 16 }}>
        {mode === "register" && (
          <>
            <Field
              label="Full name"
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
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
            showPasswordToggle={mode === "register"}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            maxLength={128}
          />
        )}
        {mode === "register" && (
          <Field
            label="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            autoCapitalize="none"
            secureTextEntry
            showPasswordToggle
            autoComplete="new-password"
            maxLength={128}
          />
        )}
        {message && <Message>{message}</Message>}
        <Action pending={pending} onPress={() => void submit()}>
          {pending ? "Please wait…" : label}
        </Action>
      </View>
      <View style={{ gap: 8 }}>
        {mode === "login" ? (
          <>
            <Action secondary pending={pending} onPress={() => change("register")}>
              Create an account
            </Action>
            <Action secondary pending={pending} onPress={() => change("forgot-password")}>
              Forgot password?
            </Action>
          </>
        ) : (
          <Action secondary pending={pending} onPress={() => change("login")}>
            Back to sign in
          </Action>
        )}
      </View>
    </AuthScreen>
  );
}
