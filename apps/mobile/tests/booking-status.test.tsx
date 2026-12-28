import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react-native";
import { BookingList } from "../src/booking-ui";
import { BookingPreview } from "../src/dashboard-bookings";
import { palette } from "../src/theme";

const mockExpired = {
  id: "mockExpired",
  serviceName: "Cleaning",
  priceTzs: 15000,
  durationMinutes: 60,
  startsAt: "2026-01-03T09:00:00.000Z",
  endsAt: "2026-01-03T10:00:00.000Z",
  expiresAt: null,
  status: "EXPIRED",
  counterpart: "Sample",
} as const;
jest.mock("../src/session", () => ({
  useSession: () => ({ user: { id: "user" } }),
  bookingRequest: async () => ({
    bookings: [mockExpired, { ...mockExpired, id: "cancelled", status: "CANCELLED" }],
    hasNext: false,
  }),
}));
jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));

test.each([true, false])(
  "only the expired badge uses error ink (provider=%s)",
  async (provider) => {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    await render(
      <QueryClientProvider client={client}>
        <BookingList provider={provider} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Expired")).toHaveStyle({
      color: palette.errorInk,
      backgroundColor: palette.background,
    });
    expect(screen.getByText("Cancelled")).toHaveStyle({
      color: palette.textSecondary,
      backgroundColor: palette.background,
    });
  },
);
test("the appointment preview highlights the expired label", async () => {
  await render(<BookingPreview booking={mockExpired} onPress={jest.fn()} />);
  expect(screen.getByText("Expired")).toHaveStyle({ color: palette.errorInk });
});
