import { withSubpage } from "../../src/subpage";
import { Skeleton } from "../../src/skeleton";
import { serviceSchema } from "@servicehub/shared/catalog";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Action, Message } from "../../src/auth-ui";
import { CatalogCard, CatalogScreen, ServiceSummary } from "../../src/catalog-ui";
import { BookService } from "../../src/booking-ui";
import { Reviews } from "../../src/reviews";
import { serviceRequest } from "../../src/session";
function ServiceDetails() {
  const { serviceId: selected } = useLocalSearchParams<{ serviceId?: string }>();
  const detail = useQuery({
    queryKey: ["catalog-service", selected],
    queryFn: async () => serviceSchema.parse(await serviceRequest({ id: selected! })),
    enabled: Boolean(selected),
    retry: false,
  });
  if (!selected)
    return (
      <CatalogScreen title="Service details">
        <Message error>Missing service.</Message>
      </CatalogScreen>
    );
  return (
    <CatalogScreen title="Service details">
      {detail.isPending && <Skeleton label="Loading service" shape="detail" />}
      {detail.isError && (
        <>
          <Message error>{detail.error.message}</Message>
          <Action secondary onPress={() => void detail.refetch()}>
            Try again
          </Action>
        </>
      )}
      {detail.data && !detail.isError && (
        <CatalogCard>
          <ServiceSummary service={detail.data} details />
          <BookService key={detail.data.id} serviceId={detail.data.id} />
          {detail.data.providerId && (
            <Reviews key={detail.data.providerId} providerId={detail.data.providerId} />
          )}
        </CatalogCard>
      )}
    </CatalogScreen>
  );
}
export default withSubpage(ServiceDetails);
