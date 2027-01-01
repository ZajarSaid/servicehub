import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState<boolean>();
  useEffect(() => {
    let current = true;
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      current = false;
      setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (current) setReduceMotion(enabled);
      },
      () => {
        if (current) setReduceMotion(true);
      },
    );
    return () => {
      current = false;
      listener.remove();
    };
  }, []);

  return reduceMotion;
}
