import { AccessibilityInfo, BackHandler, Animated, Dimensions, PanResponder } from "react-native";
import Information from "../app/details/information";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccountProfile } from "../src/account-profile";

const mockBack = jest.fn();
const mockParams: { transition?: string } = {};
const mockPush = jest.fn();
const mockUser = { id: "test", role: "CUSTOMER" };
jest.mock("../src/session", () => ({
  useSession: () => ({
    user: mockUser,
    profileRequest: async () => ({
      name: "Test",
      email: "",
      phone: "",
      imageUrl: null,
      businessName: "Shop",
      location: "",
      description: "",
      status: "APPROVED",
      reviewReason: null,
    }),
  }),
}));
jest.mock("expo-router", () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockPush, canGoBack: () => true, back: mockBack }),
  useFocusEffect: jest.requireActual("react").useEffect,
}));
jest.mock("expo-image-picker", () => ({}));
jest.mock("../src/local-profile-photo", () => ({ getLocalProfilePhoto: async () => null }));

async function profile(role: string, information = false) {
  mockUser.role = role;
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      {information ? <Information /> : <AccountProfile />}
    </QueryClientProvider>,
  );
}
test.each(["CUSTOMER", "PROVIDER"])("%s profile opens standalone screens", async (role) => {
  await profile(role);
  const provider = role === "PROVIDER";
  const links = [
    [provider ? "Business information" : "Personal information", "information"],
    ["My bookings", provider ? "appointments" : "bookings"],
    ["Notifications", "notifications"],
    ...(provider
      ? [
          ["Manage services", "services"],
          ["Earnings", "earnings"],
        ]
      : []),
  ];
  for (const [label, path] of links) {
    await fireEvent.press(await screen.findByText(label));
    expect(mockPush).toHaveBeenLastCalledWith("/details/" + path);
  }
});
test("personal information shows only the editor", async () => {
  const motion = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
  try {
    await profile("CUSTOMER", true);
    expect(await screen.findByText("Save profile")).toBeTruthy();
    expect(screen.queryByText("My bookings")).toBeNull();
    expect(screen.queryByText("Sign out")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Go back"));
    expect(mockBack).toHaveBeenCalledTimes(1);
  } finally {
    motion.mockRestore();
  }
});

test("fade opens and closes without horizontal travel", async () => {
  mockParams.transition = "fade";
  const interpolate = jest.spyOn(Animated.Value.prototype, "interpolate");
  const motion = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  const timing = jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  try {
    await profile("CUSTOMER", true);
    await screen.findByText("Save profile");
    await fireEvent.press(screen.getByLabelText("Go back"));
    expect(timing.mock.calls.map(([, config]) => config.duration)).toEqual([180, 120]);
    expect(interpolate).not.toHaveBeenCalledWith({
      inputRange: [0, 1],
      outputRange: [Dimensions.get("window").width, 0],
    });
  } finally {
    delete mockParams.transition;
    interpolate.mockRestore();
    motion.mockRestore();
    timing.mockRestore();
  }
});

test.each(["arrow", "phone", "swipe"])(
  "%s back finishes the reverse slide before navigating once",
  async (source) => {
    const pan = jest.spyOn(PanResponder, "create");
    const interpolate = jest.spyOn(Animated.Value.prototype, "interpolate");
    const hardware = jest.spyOn(BackHandler, "addEventListener");
    const motion = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    const timing = jest.spyOn(Animated, "timing").mockImplementation(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    }));
    mockBack.mockClear();
    try {
      await profile("CUSTOMER", true);
      await screen.findByText("Save profile");
      expect(interpolate).toHaveBeenCalledWith({
        inputRange: [0, 1],
        outputRange: [Dimensions.get("window").width, 0],
      });
      const arrow = screen.getByLabelText("Go back");
      if (source === "arrow") {
        await fireEvent.press(arrow);
        await fireEvent.press(arrow);
      } else if (source === "swipe") {
        const gesture = pan.mock.calls.at(-1)![0];
        const start = { x0: 5, dx: 90, dy: 3, numberActiveTouches: 1 };
        const capture = gesture.onMoveShouldSetPanResponderCapture!;
        const release = gesture.onPanResponderRelease!;
        const event = {} as Parameters<typeof capture>[0];
        const state = start as Parameters<typeof capture>[1];
        expect(capture(event, { ...state, dy: 150 })).toBe(false);
        expect(capture(event, state)).toBe(true);
        await act(async () => {
          release(event, state);
        });
      } else {
        const event = { type: "hardwareBackPress", timeStamp: 1 };
        const handler = hardware.mock.calls.at(-1)![1];
        await act(async () => {
          expect(handler(event)).toBe(true);
          expect(handler(event)).toBe(true);
        });
      }
      expect(timing.mock.calls.map(([, config]) => config.toValue)).toEqual([1, 0]);
      expect(mockBack).not.toHaveBeenCalled();
      const exit = timing.mock.results[1].value;
      await act(async () => {
        exit.start.mock.calls[0][0]({ finished: true });
      });
      expect(mockBack).toHaveBeenCalledTimes(1);
    } finally {
      pan.mockRestore();
      interpolate.mockRestore();
      hardware.mockRestore();
      timing.mockRestore();
      motion.mockRestore();
    }
  },
);
