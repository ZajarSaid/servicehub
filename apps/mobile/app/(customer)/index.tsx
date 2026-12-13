import { Body, EmptyState, Loading, Page, TitledCard } from "../../src/ui";
import { catalogPage } from "@servicehub/shared/catalog";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Text } from "react-native";
import { Action, Message } from "../../src/auth-ui";
import { CatalogCard, ServiceSummary, styles } from "../../src/catalog-ui";
import { serviceRequest } from "../../src/session";

export default function Home() {
  const router = useRouter();
  const listings = useQuery({
    queryKey: ["catalog", 1, "", undefined],
    queryFn: async () => catalogPage.parse(await serviceRequest({})),
    retry: false,
  });
  return (
    <Page title="Home">
      <TitledCard icon="search-outline" title="Find a service">
        <Body>Browse services from approved local providers.</Body>
        <Action onPress={() => router.push("/explore")}>Explore services</Action>
      </TitledCard>
      {listings.isPending && <Loading label="Loading recent services" />}
      {listings.isError && (
        <>
          <Message error>{listings.error.message}</Message>
          <Action secondary onPress={() => void listings.refetch()}>
            Try again
          </Action>
        </>
      )}
      {listings.data?.services.length === 0 && (
        <EmptyState icon="search-outline" title="No services published yet" />
      )}
      {!!listings.data?.services.length && (
        <Text accessibilityRole="header" style={styles.name}>
          Recently added
        </Text>
      )}
      {listings.data?.services.slice(0, 3).map((service) => (
        <CatalogCard key={service.id}>
          <ServiceSummary service={service} />
          <Action
            secondary
            onPress={() => router.push({ pathname: "/explore", params: { serviceId: service.id } })}
          >
            View details
          </Action>
        </CatalogCard>
      ))}
    </Page>
  );
}
