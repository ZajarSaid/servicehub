import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { PushPrompt } from "../src/push-settings";
import { Inbox } from "../src/inbox";
import { WriteReview } from "../src/reviews";

const mockRequest = jest.fn();
const mockDismiss = jest.fn();
const mockUser = { id: "alice" };
jest.mock("../src/session", () => ({
  bookingRequest: (...args: unknown[]) => mockRequest(...args),
  useSession: () => ({ user: mockUser, promptPush: true, dismissPush: mockDismiss }),
}));
jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));
jest.mock("expo-constants", () => ({ executionEnvironment: "storeClient" }));

function client() {
  return new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
}
beforeEach(() => {
  mockRequest.mockReset();
});

test("login notification prompt can be declined without registering a token", async () => {
  await render(
    <QueryClientProvider client={client()}>
      <PushPrompt />
    </QueryClientProvider>,
  );
  expect(screen.getByText("Allow notifications?")).toBeTruthy();
  await fireEvent.press(screen.getByText("Not now"));
  expect(mockDismiss).toHaveBeenCalledTimes(1);
  expect(mockRequest).not.toHaveBeenCalled();
});
test("reviews require a rating and trim optional comments", async () => {
  mockRequest.mockResolvedValue({ reviewed: true });
  await render(
    <QueryClientProvider client={client()}>
      <WriteReview bookingId="a" />
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByText("Write a review"));
  expect(screen.queryByText("Submit review")).toBeNull();
  await fireEvent.press(screen.getByLabelText("4 stars"));
  await fireEvent.changeText(screen.getByLabelText("Comment (optional)"), " Helpful ");
  await fireEvent.press(screen.getByText("Submit review"));
  await screen.findByText("Review submitted");
  expect(mockRequest).toHaveBeenCalledWith("/bookings/a/review", {
    method: "POST",
    body: { stars: 4, comment: "Helpful" },
  });
}, 30000);

test("marking a notification as read refreshes the inbox without requesting push access", async () => {
  let read = false;
  mockRequest.mockImplementation(async (path: string) => {
    if (path === "/device-tokens") return { device: null };
    if (path === "/notifications/n") {
      read = true;
      return { read };
    }
    const date = "2026-12-31T10:00:00.000Z";
    return {
      notifications: [
        {
          id: "n",
          kind: "REMINDER",
          read,
          availableAt: date,
          booking: { startsAt: date, serviceName: "Sample" },
        },
      ],
      hasNext: false,
    };
  });
  await render(
    <QueryClientProvider client={client()}>
      <Inbox />
    </QueryClientProvider>,
  );
  await screen.findByText("Upcoming appointment");
  expect(screen.getByText("Unread")).toBeTruthy();
  await fireEvent.press(screen.getByText("Mark as read"));
  await waitFor(() => expect(screen.queryByText("Unread")).toBeNull());
  expect(mockRequest).toHaveBeenCalledWith("/notifications/n", {
    method: "PATCH",
    body: { read: true },
  });
  expect(screen.getByText("Enable push alerts")).toBeTruthy();
}, 30000);
