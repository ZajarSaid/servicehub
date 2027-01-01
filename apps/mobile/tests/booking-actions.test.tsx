import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { BookingList } from "../src/booking-ui";
const mockRequest = jest.fn();
const mockRouter = { canDismiss: () => true, dismissAll: jest.fn(), navigate: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter, useFocusEffect: jest.fn() }));
jest.mock("../src/session", () => ({
  useSession: () => ({ user: { id: "customer" } }),
  bookingRequest: (...args: unknown[]) => mockRequest(...args),
}));
test.each(["confirm", "reschedule"])("%s requires approval and leads home", async (action) => {
  const moving = action === "reschedule";
  const start = new Date(Date.now() + 86400000);
  const next = new Date(start.getTime() + 3600000).toISOString();
  let row = {
    serviceId: "service",
    id: "id",
    serviceName: "Cleaning",
    priceTzs: 1000,
    durationMinutes: 60,
    startsAt: start.toISOString(),
    endsAt: next,
    expiresAt: moving ? null : start.toISOString(),
    status: moving ? "CONFIRMED" : "HELD",
    counterpart: "Shop",
  };
  mockRequest.mockReset().mockImplementation(async (_, options) => {
    if (options.query?.rescheduleId) return { starts: [next] };
    if (options.method === "PATCH") {
      row = {
        ...row,
        status: "CONFIRMED",
        expiresAt: null,
        startsAt: options.body.startsAt ?? row.startsAt,
      };
      return row;
    }
    return { bookings: [row], hasNext: false };
  });
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <BookingList />
    </QueryClientProvider>,
  );
  await fireEvent.press(
    await screen.findByText(moving ? "Reschedule appointment" : "Confirm booking"),
  );
  if (moving) {
    const label = new Intl.DateTimeFormat("en-TZ", {
      timeZone: "Africa/Dar_es_Salaam",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(next));
    await fireEvent.press(await screen.findByText(label));
    await fireEvent.press(screen.getByText("Review new time"));
  }
  expect(mockRequest.mock.calls.some(([, o]) => o.method === "PATCH")).toBe(false);
  await fireEvent.press(screen.getByText(moving ? "Confirm new time" : "Confirm appointment"));
  expect(mockRequest).toHaveBeenCalledWith("/bookings", {
    method: "PATCH",
    body: expect.objectContaining({ action, id: "id" }),
  });
  await fireEvent.press(await screen.findByText("Back to Home"));
  expect(mockRouter.dismissAll).toHaveBeenCalled();
  expect(mockRouter.navigate).toHaveBeenCalledWith("/");
});
