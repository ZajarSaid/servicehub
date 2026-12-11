import { Ionicons } from "@react-native-vector-icons/ionicons";
import { palette } from "../src/theme";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { Action, AuthScreen } from "../src/auth-ui";
import { useSession } from "../src/session";

const pages = [
  {
    icon: "search-outline",
    title: "Find the right service",
    description: "Explore services and find a provider who fits what you need.",
  },
  {
    icon: "calendar-outline",
    title: "Book a time that works",
    description: "Choose an available appointment and keep the details in one place.",
  },
  {
    icon: "notifications-outline",
    title: "Stay on top of bookings",
    description: "Follow updates and find upcoming appointments in ServiceHub.",
  },
] as const;

export default function Welcome() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<{ message: string } | null>(null);
  const dismissError = useCallback(() => setError(null), []);
  const { finishIntro } = useSession();
  const page = pages[step];
  const last = step === pages.length - 1;

  async function next() {
    if (!last) {
      setStep(step + 1);
      return;
    }
    try {
      await finishIntro();
    } catch {
      setError({ message: "We couldn't save your progress. Tap Get started to try again." });
    }
  }

  return (
    <AuthScreen
      error={error}
      onDismissError={dismissError}
      title={page.title}
      description={page.description}
      hero={
        <View
          style={{
            minHeight: 152,
            borderRadius: 22,
            backgroundColor: palette.amberWash,
            justifyContent: "center",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Ionicons name={page.icon} color={palette.primary} size={52} />
          <Text style={{ color: palette.amberInk, fontFamily: "Inter_600SemiBold" }}>
            {step + 1} of {pages.length}
          </Text>
        </View>
      }
    >
      <Action onPress={() => void next()}>{last ? "Get started" : "Continue"}</Action>
      {step > 0 && (
        <Action secondary onPress={() => setStep(step - 1)}>
          Back
        </Action>
      )}
    </AuthScreen>
  );
}
