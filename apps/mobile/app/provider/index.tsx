import { useQuery } from "@tanstack/react-query";
import { providerCatalog } from "@servicehub/shared/catalog";
import { profileStatusLabel } from "@servicehub/shared/profile";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { Text, View } from "react-native";
import { Body, Page, StatusBadge } from "../../src/ui";
import { dashboardStyles as styles, MenuRow, SectionTitle, WarmHero } from "../../src/dashboard-ui";
import {
  upcomingBookings,
  UpcomingPreview,
  useDashboardBookings,
} from "../../src/dashboard-bookings";
import { serviceRequest, useSession } from "../../src/session";
import { Skeleton } from "../../src/skeleton";
import { Reviews } from "../../src/reviews";
import { Action, Message } from "../../src/auth-ui";
import { pageLayout, palette, typography } from "../../src/theme";

export default function Dashboard() {
  const router = useRouter();
  const { user } = useSession();
  const bookings = useDashboardBookings();
  const services = useQuery({
    queryKey: ["provider-catalog", user?.id, 1],
    queryFn: async () => providerCatalog.parse(await serviceRequest({ mine: "1", page: "1" })),
    retry: false,
  });
  const { refetch } = services;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const openBookings = () => router.push("/details/appointments");
  const approved = services.data?.approval === "APPROVED";
  const stats = [
    { label: "Upcoming", value: bookings.data && upcomingBookings(bookings.data.bookings).length },
    {
      label: "Published",
      value: services.data && services.data.services.filter((service) => service.published).length,
    },
    {
      label: "Completed",
      value:
        bookings.data &&
        bookings.data.bookings.filter((booking) => booking.status === "COMPLETED").length,
    },
  ];
  return (
    <Page title="ServiceHub">
      <WarmHero>
        <Text accessibilityRole="header" style={styles.greeting}>
          Hello, {user?.name.split(" ")[0] || "there"}
        </Text>
        <Body>Manage your services, bookings and customers with ease.</Body>
        {services.isPending && <Skeleton label="Loading approval status" />}
        {services.data && (
          <StatusBadge tone={approved ? "positive" : "attention"}>
            {approved ? "Approved provider" : profileStatusLabel[services.data.approval]}
          </StatusBadge>
        )}
      </WarmHero>
      {services.isError && (
        <>
          <Message error>{services.error.message}</Message>
          <Action secondary onPress={() => void services.refetch()}>
            Try again
          </Action>
        </>
      )}
      <SectionTitle>Recent overview</SectionTitle>
      {bookings.isPending || services.isPending ? (
        <Skeleton label="Loading dashboard overview" shape="stats" />
      ) : (
        <>
          <View style={styles.grid}>
            {stats.map((stat) => (
              <View
                key={stat.label}
                style={{ ...pageLayout.card, flex: 1, minWidth: 0, padding: 10, gap: 4 }}
              >
                <Text style={{ ...typography.caption, color: palette.textSecondary }}>
                  {stat.label}
                </Text>
                <Text style={{ ...typography.title, color: palette.primary }}>
                  {stat.value ?? "—"}
                </Text>
              </View>
            ))}
          </View>
          {(bookings.data?.hasNext || services.data?.hasNext) && (
            <Body>Counts reflect the recent results, not all records.</Body>
          )}
        </>
      )}
      <Action onPress={() => router.push(approved ? "/details/services" : "/details/information")}>
        {approved ? "Manage services" : "Open business profile"}
      </Action>
      <View style={styles.group}>
        <SectionTitle>Upcoming booking</SectionTitle>
        <UpcomingPreview query={bookings} onPress={openBookings} />
      </View>
      <View style={styles.group}>
        <SectionTitle>Quick shortcuts</SectionTitle>
        {approved && user && <Reviews providerId={user.id} />}
        <MenuRow
          icon="notifications-outline"
          title="Notifications"
          onPress={() => router.push("/details/notifications")}
        />
        <MenuRow icon="calendar-outline" title="My bookings" onPress={openBookings} />
        <MenuRow
          icon="layers-outline"
          title="Manage services"
          onPress={() => router.push("/details/services")}
        />
        <MenuRow
          icon="person-outline"
          title="Business profile"
          onPress={() => router.push("/details/information")}
        />
      </View>
    </Page>
  );
}
