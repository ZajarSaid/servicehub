import { useRouter } from "expo-router";
import { Body, Button, Page, TitledCard } from "../../src/ui";

export default function Dashboard() {
  const router = useRouter();
  return (
    <Page title="Provider dashboard">
      <TitledCard icon="business-outline" title="Business profile">
        <Body>
          Manage your business details and see the latest decision on your provider application.
        </Body>
        <Button onPress={() => router.push("/provider/profile")}>Open business profile</Button>
      </TitledCard>
    </Page>
  );
}
