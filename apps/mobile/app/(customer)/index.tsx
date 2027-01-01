import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { catalogPage, categoryLabels, type Category } from "@servicehub/shared/catalog";
import { View, Text } from "react-native";
import { Page, Body } from "../../src/ui";
import { dashboardStyles as styles, MenuRow, SectionTitle, WarmHero } from "../../src/dashboard-ui";
import {
  BookingPreview,
  UpcomingPreview,
  useDashboardBookings,
} from "../../src/dashboard-bookings";
import { Skeleton } from "../../src/skeleton";
import { serviceRequest, useSession } from "../../src/session";
import { CatalogCard, ServiceSummary } from "../../src/catalog-ui";
import { Action, Message } from "../../src/auth-ui";

const categories = [
  { category: "HOME", icon: "home-outline" },
  { category: "REPAIR", icon: "construct-outline" },
  { category: "BEAUTY", icon: "flower-outline" },
  { category: "EVENTS", icon: "sparkles-outline" },
  { category: "LESSONS", icon: "book-outline" },
  { category: "OTHER", icon: "grid-outline" },
] as const;

export default function Home() {
  const router = useRouter();
  const { user } = useSession();
  const bookings = useDashboardBookings();
  const listings = useQuery({
    queryKey: ["catalog", 1, "", undefined],
    queryFn: async () => catalogPage.parse(await serviceRequest({})),
    retry: false,
  });
  const openBookings = () => router.push("/details/bookings");
  const openCategory = (category: Category) =>
    router.push({ pathname: "/details/explore", params: { category, serviceId: "" } });
  return (
    <Page title="ServiceHub">
      <WarmHero>
        <Text accessibilityRole="header" style={styles.greeting}>
          Hello, {user?.name.split(" ")[0] || "there"}
        </Text>
        <Body>Book trusted home and personal services, all in one place.</Body>
      </WarmHero>
      <MenuRow
        icon="search-outline"
        title="Find a service"
        onPress={() =>
          router.push({
            pathname: "/details/explore",
            params: { serviceId: "", category: "", transition: "fade" },
          })
        }
      />
      <View style={styles.group}>
        <SectionTitle>Upcoming booking</SectionTitle>
        <UpcomingPreview query={bookings} onPress={openBookings} />
      </View>
      <View style={styles.group}>
        <SectionTitle>Explore services</SectionTitle>
        {[0, 2, 4].map((index) => (
          <View key={index} style={styles.grid}>
            {categories.slice(index, index + 2).map((item) => (
              <MenuRow
                key={item.category}
                compact
                icon={item.icon}
                title={categoryLabels[item.category]}
                onPress={() => openCategory(item.category)}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.group}>
        <SectionTitle>Recent bookings</SectionTitle>
        {bookings.isPending && <Skeleton label="Loading recent bookings" shape="booking" />}
        {bookings.data?.bookings.length === 0 && <Body>Your bookings will appear here.</Body>}
        {bookings.data?.bookings.slice(0, 3).map((booking) => (
          <BookingPreview key={booking.id} booking={booking} onPress={openBookings} />
        ))}
        <Action secondary onPress={openBookings}>
          View all bookings
        </Action>
      </View>
      <View style={styles.group}>
        <SectionTitle>Recently added services</SectionTitle>
        {listings.isPending && <Skeleton label="Loading recent services" shape="catalog" />}
        {listings.isError && (
          <>
            <Message error>{listings.error.message}</Message>
            <Action secondary onPress={() => void listings.refetch()}>
              Try again
            </Action>
          </>
        )}
        {listings.data?.services.length === 0 && <Body>No services published yet.</Body>}
        {listings.data?.services.slice(0, 3).map((service) => (
          <CatalogCard key={service.id}>
            <ServiceSummary service={service} />
            <Action
              secondary
              onPress={() =>
                router.push({ pathname: "/details/service", params: { serviceId: service.id } })
              }
            >
              View details
            </Action>
          </CatalogCard>
        ))}
      </View>
      <MenuRow
        icon="notifications-outline"
        title="Notifications"
        onPress={() => router.push("/details/notifications")}
      />
    </Page>
  );
}
