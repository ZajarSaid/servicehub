import { Ionicons } from "@react-native-vector-icons/ionicons";
import { palette, radius, spacing } from "../src/theme";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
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
  const [finishing, setFinishing] = useState(false);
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
    if (finishing) return;
    setFinishing(true);
    dismissError();
    try {
      await finishIntro();
    } catch {
      setError({ message: "We couldn't save your progress. Tap Get started to try again." });
    } finally {
      setFinishing(false);
    }
  }

  return (
    <AuthScreen
      frameless
      error={error}
      onDismissError={dismissError}
      title={page.title}
      description={page.description}
      hero={
        <View
          style={styles.art}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.artHalo} />
          <View style={styles.artTile}>
            <Ionicons name={page.icon} color={palette.primary} size={54} />
          </View>
        </View>
      }
      progress={
        <View
          accessible
          accessibilityLabel={`Step ${step + 1} of ${pages.length}`}
          accessibilityLiveRegion="polite"
          style={styles.progress}
        >
          {pages.map(({ icon }, index) => (
            <View key={icon} style={[styles.dot, index === step && styles.currentDot]} />
          ))}
        </View>
      }
    >
      <Action pending={finishing} onPress={() => void next()}>
        {finishing ? "Saving progress�" : last ? "Get started" : "Continue"}
      </Action>
      {step > 0 && (
        <Action secondary pending={finishing} onPress={() => setStep(step - 1)}>
          Back
        </Action>
      )}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  art: {
    minHeight: 164,
    borderRadius: radius.card,
    backgroundColor: palette.accentWash,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  artHalo: {
    position: "absolute",
    width: 190,
    height: 128,
    borderRadius: 64,
    backgroundColor: palette.accentWash,
    transform: [{ rotate: "-14deg" }],
  },
  artTile: {
    width: 96,
    height: 96,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    justifyContent: "center",
    alignItems: "center",
  },
  progress: { flexDirection: "row", justifyContent: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.primaryLight },
  currentDot: { width: 20, backgroundColor: palette.primary },
});
