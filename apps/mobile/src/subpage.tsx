import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  Animated,
  BackHandler,
  Modal,
  PanResponder,
  Easing,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { pageLayout, palette, spacing } from "./theme";
import { useSession } from "./session";

import { useReduceMotion } from "./use-reduce-motion";

const slide = {
  duration: 420,
  easing: Easing.bezier(0.32, 0, 0.25, 1),
  useNativeDriver: true,
};

export function Subpage({
  children,
  onBack,
  disabled = false,
  modal = false,
  fade = false,
}: {
  children: ReactNode;
  onBack: () => void;
  disabled?: boolean;
  modal?: boolean;
  fade?: boolean;
}) {
  const { width } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  const reduceMotion = useReduceMotion();
  const pendingBack = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (reduceMotion === undefined) return;
    const toValue = closing ? 0 : 1;
    function complete() {
      const back = pendingBack.current;
      pendingBack.current = null;
      back?.();
    }
    if (reduceMotion) {
      progress.setValue(toValue);
      if (closing) complete();
      return;
    }
    const animation = Animated.timing(progress, {
      ...slide,
      duration: fade ? (closing ? 120 : 180) : slide.duration,
      toValue,
    });
    let active = true;
    animation.start(({ finished }) => {
      if (active && finished && closing) complete();
    });
    return () => {
      active = false;
      animation.stop();
    };
  }, [closing, fade, progress, reduceMotion]);

  const close = useCallback(() => {
    if (disabled || closing || pendingBack.current) return;
    pendingBack.current = onBack;
    setClosing(true);
  }, [disabled, closing, onBack]);

  useFocusEffect(
    useCallback(() => {
      // Android delivers system edge gestures and button presses through the same event.
      if (modal) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        close();
        return true;
      });
      return () => subscription.remove();
    }, [close, modal]),
  );

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, { x0, dx, dy, numberActiveTouches }) =>
          !disabled &&
          !closing &&
          numberActiveTouches === 1 &&
          Math.abs(dx) > Math.abs(dy) * 2 &&
          ((x0 <= 32 && dx > 12) || (x0 >= width - 32 && dx < -12)),
        onPanResponderRelease: (_, { x0, dx }) => {
          const inward = x0 <= 32 ? dx : -dx;
          if (inward >= Math.min(72, width * 0.18)) close();
        },
      }),
    [width, disabled, closing, close],
  );

  const page = (
    <Animated.View
      {...swipe.panHandlers}
      pointerEvents={closing ? "none" : "auto"}
      accessibilityViewIsModal
      style={[
        pageLayout.screen,
        fade
          ? { opacity: progress }
          : {
              transform: [
                {
                  translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }),
                },
              ],
            },
      ]}
    >
      <SafeAreaView style={pageLayout.screen}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          disabled={disabled}
          onPress={close}
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            marginLeft: spacing.xs,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed || disabled ? 0.5 : 1,
          })}
        >
          <Ionicons name="arrow-back" size={26} color={palette.primary} />
        </Pressable>
        {children}
      </SafeAreaView>
    </Animated.View>
  );
  return modal ? (
    <Modal transparent onRequestClose={close}>
      {page}
    </Modal>
  ) : (
    page
  );
}

export function withSubpage(Content: ComponentType) {
  return function DetailScreen() {
    const router = useRouter();
    const { transition } = useLocalSearchParams<{ transition?: string }>();
    const { user } = useSession();
    function back() {
      if (router.canGoBack()) router.back();
      else router.replace(user?.role === "PROVIDER" ? "/provider" : "/");
    }
    return (
      <Subpage onBack={back} fade={transition === "fade"}>
        <Content />
      </Subpage>
    );
  };
}
