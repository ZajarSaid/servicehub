import { bookingZone, inboxSchema } from "@servicehub/shared/booking";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text } from "react-native";
import { Action, Message } from "./auth-ui";
import { CatalogCard, Pager, styles } from "./catalog-ui";
import { bookingRequest, useSession } from "./session";
import { Skeleton } from "./skeleton";
import { PushSettings } from "./push-settings";
import { Body, EmptyState, Page, StatusBadge } from "./ui";

const date = new Intl.DateTimeFormat("en-TZ", {
  timeZone: bookingZone,
  dateStyle: "medium",
  timeStyle: "short",
});
const titles: Record<string, string> = {
  REMINDER: "Upcoming appointment",
  CONFIRMED: "Booking confirmed",
  CANCELLED: "Booking cancelled",
  COMPLETED: "Appointment completed",
};

export function Inbox() {
  const { user } = useSession();
  const [page, setPage] = useState(1);
  const cache = useQueryClient();
  const inbox = useQuery({
    queryKey: ["notifications", user?.id, page],
    queryFn: async () =>
      inboxSchema.parse(await bookingRequest("/notifications", { query: { page: String(page) } })),
    retry: false,
    refetchInterval: 60000,
    enabled: !!user,
  });
  const { refetch } = inbox;
  useFocusEffect(
    useCallback(() => {
      if (user) void refetch();
    }, [refetch, user]),
  );
  const mark = useMutation({
    mutationFn: (id: string) =>
      bookingRequest(`/notifications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { read: true },
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["notifications", user?.id] }),
  });
  return (
    <Page title="Booking updates">
      <PushSettings />
      {inbox.isPending && <Skeleton label="Loading notifications" />}
      {inbox.isError && (
        <>
          <Message error>{inbox.error.message}</Message>
          <Action secondary onPress={() => void refetch()}>
            Try again
          </Action>
        </>
      )}
      {!inbox.isError && inbox.data?.notifications.length === 0 && (
        <EmptyState icon="notifications-outline" title="No notifications yet">
          <Body>Booking updates will appear here.</Body>
        </EmptyState>
      )}
      {inbox.data?.notifications.map((item) => (
        <CatalogCard key={item.id}>
          {!item.read && <StatusBadge tone="attention">Unread</StatusBadge>}
          <Text accessibilityRole="header" style={styles.name}>
            {titles[item.kind] ?? "Booking update"}
          </Text>
          <Body>{item.booking.serviceName}</Body>
          <Text style={styles.meta}>
            Appointment · {date.format(new Date(item.booking.startsAt))}
          </Text>
          <Text style={styles.meta}>Received · {date.format(new Date(item.availableAt))}</Text>
          {mark.isError && mark.variables === item.id && (
            <Message error>{mark.error.message}</Message>
          )}
          {!item.read && (
            <Action secondary pending={mark.isPending} onPress={() => mark.mutate(item.id)}>
              Mark as read
            </Action>
          )}
        </CatalogCard>
      ))}
      <Pager page={page} hasNext={inbox.data?.hasNext} onPage={setPage} />
    </Page>
  );
}
