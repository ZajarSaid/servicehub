import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Confirmation } from "./confirmation";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { deviceResponse } from "@servicehub/shared/booking";
import { Action, Message } from "./auth-ui";
import { bookingRequest, useSession } from "./session";
import { Body } from "./ui";

async function enablePush() {
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId || Constants.executionEnvironment === "storeClient")
    throw new Error("Use a ServiceHub development or release build to enable push notifications.");
  const notifications = await import("expo-notifications");
  if (Platform.OS === "android")
    await notifications.setNotificationChannelAsync("bookings", {
      name: "Bookings",
      importance: notifications.AndroidImportance.DEFAULT,
    });
  const permission = await notifications.requestPermissionsAsync();
  if (!permission.granted)
    throw new Error("Allow notifications in your device settings to receive booking alerts.");
  const token = await notifications.getExpoPushTokenAsync({ projectId });
  return deviceResponse.parse(
    await bookingRequest("/device-tokens", { method: "POST", body: { token: token.data } }),
  );
}
export function PushPrompt() {
  const { user, promptPush, dismissPush } = useSession();
  const cache = useQueryClient();
  const enable = useMutation({
    mutationFn: enablePush,
    onSuccess: (data) => {
      cache.setQueryData(["device-token", user?.id], data);
      dismissPush();
    },
  });
  if (!promptPush) return null;
  return (
    <Confirmation
      title={enable.isError ? "Notifications unavailable" : "Allow notifications?"}
      message={
        enable.error?.message ??
        "Get appointment reminders and booking updates on this device while you’re signed in."
      }
      confirm={enable.isError ? "Try again" : "Allow notifications"}
      pending={enable.isPending}
      onConfirm={() => enable.mutate()}
      onCancel={dismissPush}
    />
  );
}
export function PushSettings() {
  const { user } = useSession();
  const cache = useQueryClient();
  const queryKey = ["device-token", user?.id];
  const query = useQuery({
    queryKey,
    queryFn: async () => deviceResponse.parse(await bookingRequest("/device-tokens")),
    retry: false,
  });
  const change = useMutation({
    mutationFn: async (id?: string) =>
      id
        ? deviceResponse.parse(
            await bookingRequest(`/device-tokens/${encodeURIComponent(id)}`, { method: "DELETE" }),
          )
        : enablePush(),
    onSuccess: (data) => cache.setQueryData(queryKey, data),
  });
  if (query.isError)
    return (
      <Action secondary onPress={() => void query.refetch()}>
        Retry push settings
      </Action>
    );
  if (!query.data) return <Body>Checking push settings…</Body>;
  const id = query.data.device?.id;
  return (
    <>
      <Body>
        {id
          ? "Push alerts are on until you sign out."
          : "Receive booking alerts on this device while signed in."}
      </Body>
      <Action secondary pending={change.isPending} onPress={() => change.mutate(id)}>
        {id ? "Turn off push alerts" : "Enable push alerts"}
      </Action>
      {change.isError && <Message error>{change.error.message}</Message>}
    </>
  );
}
