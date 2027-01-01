import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccountProfile } from "../src/account-profile";

const mockLogout = jest.fn();
jest.mock("../src/session", () => ({ useSession: () => ({ logout: mockLogout, user: null }) }));
jest.mock("expo-router", () => ({ useRouter: () => ({}), useFocusEffect: jest.fn() }));
jest.mock("expo-image-picker", () => ({}));

test("sign out waits for explicit confirmation", async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <AccountProfile />
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByText("Sign out"));
  expect(mockLogout).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Stay signed in"));
  expect(mockLogout).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Sign out"));
  await fireEvent.press(screen.getByText("Yes, sign out"));
  expect(mockLogout).toHaveBeenCalledTimes(1);
}, 30000);
jest.mock("../src/local-profile-photo", () => ({ getLocalProfilePhoto: jest.fn() }));
