import type { TabsScreenOptions } from "expo-router/js-tabs";
import { tabAppearance } from "./theme";

export function tabOptions(headerShown: boolean): TabsScreenOptions {
  // Keep newly mounted tabs visible even when a transition is interrupted.
  return { ...tabAppearance, headerShown, animation: "none" };
}
