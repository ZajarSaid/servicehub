import { useRouter } from "expo-router";
import { Body, Button, Screen } from "../../src/ui";

export default function Dashboard() {
  const router = useRouter();
  return (
    <Screen title="Provider dashboard">
      <Body>
        Manage your business details and see the latest decision on your provider application.
      </Body>
      <Button onPress={() => router.push("/provider/profile")}>Open business profile</Button>
    </Screen>
  );
}
