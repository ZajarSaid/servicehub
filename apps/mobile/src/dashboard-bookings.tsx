import { bookingListSchema, bookingZone, type Booking } from "@servicehub/shared/booking";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { bookingRequest, useSession } from "./session";
import { MenuRow } from "./dashboard-ui";
import { Skeleton } from "./skeleton";
import { Action, Message } from "./auth-ui";
import { Body } from "./ui";

import { Text } from "react-native";
import { palette } from "./theme";
const date = new Intl.DateTimeFormat("en-TZ", {
  timeZone: bookingZone,
  dateStyle: "medium",
  timeStyle: "short",
});
const status = {
  HELD: "Held",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  EXPIRED: "Expired",
};

export function useDashboardBookings() {
  const { user } = useSession();
  const query = useQuery({
    queryKey: ["bookings", user?.id, 1],
    queryFn: async () =>
      bookingListSchema.parse(await bookingRequest("/bookings", { query: { page: "1" } })),
    retry: false,
    refetchInterval: 15000,
  });
  const { refetch } = query;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  return query;
}

export function upcomingBookings(bookings: Booking[], now = Date.now()) {
  return bookings
    .filter((booking) => booking.status === "CONFIRMED" && Date.parse(booking.startsAt) > now)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

export function BookingPreview({ booking, onPress }: { booking: Booking; onPress: () => void }) {
  return (
    <MenuRow
      icon="calendar-outline"
      title={booking.serviceName}
      subtitle={
        <>
          {booking.status === "EXPIRED" ? (
            <Text style={{ color: palette.errorInk }}>Expired</Text>
          ) : (
            status[booking.status]
          )}
          {" · " + date.format(new Date(booking.startsAt)) + " · " + booking.counterpart}
        </>
      }
      onPress={onPress}
    />
  );
}
export function UpcomingPreview({
  query,
  onPress,
}: {
  query: ReturnType<typeof useDashboardBookings>;
  onPress: () => void;
}) {
  if (query.isPending) return <Skeleton label="Loading upcoming booking" />;
  if (query.isError)
    return (
      <>
        <Message error>{query.error.message}</Message>
        <Action secondary onPress={() => void query.refetch()}>
          Try again
        </Action>
      </>
    );
  const next = upcomingBookings(query.data.bookings)[0];
  return next ? (
    <BookingPreview booking={next} onPress={onPress} />
  ) : (
    <>
      <Body>
        {query.data.hasNext
          ? "No upcoming confirmed bookings in the recent results."
          : "No upcoming confirmed bookings."}
      </Body>
      <Action secondary onPress={onPress}>
        View bookings
      </Action>
    </>
  );
}
