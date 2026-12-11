import { CatalogScreen } from "../../src/catalog-ui";
import { EmptyState } from "../../src/ui";

export default function Earnings() {
  return (
    <CatalogScreen title="Earnings">
      <EmptyState icon="wallet-outline" title="Payment reporting is unavailable" />
    </CatalogScreen>
  );
}
