import { CatalogScreen } from "../../src/catalog-ui";
import { EmptyState } from "../../src/ui";

export default function Notifications() {
  return (
    <CatalogScreen title="Notifications">
      <EmptyState icon="notifications-outline" title="Notification delivery is unavailable" />
    </CatalogScreen>
  );
}
