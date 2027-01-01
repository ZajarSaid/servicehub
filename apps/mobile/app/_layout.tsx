import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { PushPrompt } from "../src/push-settings";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { SessionProvider, useSession } from "../src/session";
import { palette, stackAppearance } from "../src/theme";
import { Body, Button, Screen } from "../src/ui";

const detailOptions = {
  headerShown: false,
  presentation: "transparentModal",
  gestureEnabled: false,
  animation: "none",
  contentStyle: { backgroundColor: "transparent" },
} as const;

function Navigation() {
  const { ready, error, restore, introduced, user } = useSession();
  if (!ready)
    return (
      <ActivityIndicator
        accessibilityLabel="Loading ServiceHub"
        color={palette.primary}
        style={{ flex: 1, backgroundColor: palette.background }}
      />
    );
  if (error)
    return (
      <Screen title="Connection needed">
        <Body>{error}</Body>
        <Button onPress={() => void restore()}>Try again</Button>
      </Screen>
    );

  return (
    <>
      <Stack screenOptions={stackAppearance}>
        <Stack.Protected guard={!introduced}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={introduced && !user}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={introduced && user?.role === "CUSTOMER"}>
          <Stack.Screen name="(customer)" options={{ headerShown: false }} />
          <Stack.Screen name="details/bookings" options={detailOptions} />
          <Stack.Screen name="details/explore" options={detailOptions} />
          <Stack.Screen name="details/service" options={detailOptions} />
        </Stack.Protected>
        <Stack.Protected guard={introduced && user?.role === "PROVIDER"}>
          <Stack.Screen name="provider" options={{ headerShown: false }} />
          <Stack.Screen name="details/appointments" options={detailOptions} />
          <Stack.Screen name="details/earnings" options={detailOptions} />
          <Stack.Screen name="details/services" options={detailOptions} />
          <Stack.Screen name="details/availability" options={detailOptions} />
        </Stack.Protected>
        <Stack.Protected
          guard={introduced && (user?.role === "CUSTOMER" || user?.role === "PROVIDER")}
        >
          <Stack.Screen name="details/information" options={detailOptions} />
          <Stack.Screen name="details/notifications" options={detailOptions} />
        </Stack.Protected>
      </Stack>
      {user && <PushPrompt />}
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    // Metro resolves the icon font through this static asset reference.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Ionicons: require("@react-native-vector-icons/ionicons/fonts/Ionicons.ttf"),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <ActivityIndicator
        accessibilityLabel="Loading ServiceHub"
        color={palette.primary}
        style={{ flex: 1, backgroundColor: palette.background }}
      />
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <SessionProvider>
        <Navigation />
      </SessionProvider>
    </QueryClientProvider>
  );
}
