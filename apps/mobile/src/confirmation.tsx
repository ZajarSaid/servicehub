import { Modal, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Action } from "./auth-ui";
import { pageLayout, palette, spacing, typography } from "./theme";

export function Confirmation({
  title,
  message,
  confirm,
  cancel,
  danger,
  pending,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirm: string;
  cancel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}) {
  return (
    <Modal
      transparent
      visible
      onRequestClose={() => {
        if (!pending) (onCancel ?? onConfirm)();
      }}
    >
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: palette.primaryDark + "80",
          justifyContent: "center",
          alignItems: "center",
          padding: spacing.lg,
        }}
      >
        <ScrollView
          accessibilityViewIsModal
          style={{
            flexGrow: 0,
            width: "100%",
            maxWidth: 420,
            borderRadius: pageLayout.card.borderRadius,
            backgroundColor: palette.white,
          }}
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}
        >
          <Text
            accessibilityRole="header"
            style={{ ...typography.section, color: palette.primaryDark }}
          >
            {title}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={{ ...typography.body, color: palette.text }}
          >
            {message}
          </Text>
          <Action pending={pending} danger={danger} onPress={onConfirm}>
            {pending ? "Please wait…" : confirm}
          </Action>
          {onCancel && (
            <Action secondary pending={pending} onPress={onCancel}>
              {cancel ?? "Not now"}
            </Action>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
