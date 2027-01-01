import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { mobileSessionSchema, sessionSchema, type AuthUser } from "@servicehub/shared/auth";
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

const introKey = "servicehub.intro.v1";
const sessionKey = "servicehub.session.v1";

export async function bookingRequest(
  path:
    | "/bookings"
    | "/availability"
    | "/notifications"
    | `/notifications/${string}`
    | `/bookings/${string}/review`
    | `/providers/${string}/reviews`
    | "/device-tokens"
    | `/device-tokens/${string}`,
  options: {
    method?: "POST" | "PATCH" | "PUT" | "DELETE";
    query?: Record<string, string>;
    body?: object;
  } = {},
) {
  const base = process.env.EXPO_PUBLIC_API_URL;
  const token = await SecureStore.getItemAsync(sessionKey);
  if (!base || !token) throw new Error("Sign in again to access bookings.");
  const query = new URLSearchParams(options.query).toString();
  const response = await fetch(base.replace(/\/$/, "") + path + (query ? "?" + query : ""), {
    method: options.method ?? "GET",
    headers: {
      Authorization: "Bearer " + token,
      ...(options.body && { "Content-Type": "application/json" }),
    },
    body: options.body && JSON.stringify(options.body),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data === "object" && "message" in data ? data.message : null;
    throw new Error(typeof message === "string" ? message : "Booking request failed. Try again.");
  }
  return data;
}

export async function serviceRequest(
  params: Record<string, string>,
  change?: { method: "POST" | "PATCH"; values: object },
) {
  const base = process.env.EXPO_PUBLIC_API_URL;
  if (!base) throw new Error("Set EXPO_PUBLIC_API_URL to connect to ServiceHub.");
  const token = change || params.mine ? await SecureStore.getItemAsync(sessionKey) : null;
  if ((change || params.mine) && !token) throw new Error("Sign in again to manage your services.");
  const response = await fetch(
    base.replace(/\/$/, "") + "/services?" + new URLSearchParams(params),
    {
      method: change?.method ?? "GET",
      headers: {
        ...(token && { Authorization: "Bearer " + token }),
        ...(change && { "Content-Type": "application/json" }),
      },
      body: change && JSON.stringify(change.values),
    },
  );
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data === "object" && "message" in data ? data.message : null;
    throw new Error(typeof message === "string" ? message : "Service request failed. Try again.");
  }
  return data;
}

export async function authRequest(action: string, body?: object, token?: string) {
  const base = process.env.EXPO_PUBLIC_API_URL;
  if (!base) throw new Error("Set EXPO_PUBLIC_API_URL to connect to ServiceHub.");
  const response = await fetch(base.replace(/\/$/, "") + "/auth/" + action, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body && JSON.stringify(body),
  });
  if (response.status === 401 && action === "session") return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "Please try again.");
  return data;
}

type SessionState = {
  ready: boolean;
  error: string;
  introduced: boolean;
  user: AuthUser | null;
  restore: () => Promise<void>;
  finishIntro: () => Promise<void>;
  promptPush: boolean;
  dismissPush: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  profileRequest: (body?: object) => Promise<unknown>;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [promptPush, setPromptPush] = useState(false);
  const [ready, setReady] = useState(false);
  const [introduced, setIntroduced] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");

  async function restore() {
    setReady(false);
    setError("");
    try {
      const [intro, token] = await Promise.all([
        AsyncStorage.getItem(introKey),
        SecureStore.getItemAsync(sessionKey),
      ]);
      setIntroduced(intro === "1");
      if (token) {
        const result = await authRequest("session", undefined, token);
        if (result) setUser(sessionSchema.parse(result).user);
        else {
          await SecureStore.deleteItemAsync(sessionKey);
          setUser(null);
        }
      } else setUser(null);
    } catch {
      setError("We couldn’t restore your session. Check your connection and try again.");
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    void restore();
  }, []);

  async function finishIntro() {
    await AsyncStorage.setItem(introKey, "1");
    setIntroduced(true);
  }

  async function login(email: string, password: string) {
    const session = mobileSessionSchema.parse(await authRequest("login", { email, password }));
    await SecureStore.setItemAsync(sessionKey, session.token);
    setUser(session.user);
    setPromptPush(true);
  }

  async function logout() {
    const token = await SecureStore.getItemAsync(sessionKey);
    if (token) await authRequest("logout", {}, token);
    await SecureStore.deleteItemAsync(sessionKey);
    setUser(null);
  }

  async function profileRequest(body?: object) {
    const base = process.env.EXPO_PUBLIC_API_URL;
    const token = await SecureStore.getItemAsync(sessionKey);
    if (!base || !token) throw new Error("Sign in again to access your profile.");
    const response = await fetch(base.replace(/\/$/, "") + "/profile", {
      method: body ? "PATCH" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.message ?? "Profile request failed. Try again.");
    if (body && data?.name) {
      setUser((current) => current && { ...current, name: data.name });
    }
    return data;
  }

  return (
    <SessionContext.Provider
      value={{
        ready,
        error,
        introduced,
        user,
        restore,
        finishIntro,
        promptPush,
        dismissPush: () => setPromptPush(false),
        login,
        logout,
        profileRequest,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider is required.");
  return session;
}
