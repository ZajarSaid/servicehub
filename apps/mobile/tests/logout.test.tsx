import { Alert } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccountProfile } from "../src/account-profile";

const mockLogout = jest.fn();
jest.mock("../src/session", () => ({ useSession: () => ({ logout: mockLogout, user: null }) }));
jest.mock("expo-router", () => ({ useRouter: () => ({}), useFocusEffect: jest.fn() }));
jest.mock("expo-image-picker", () => ({}));

test("sign out waits for explicit confirmation", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  try {
    await render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
      >
        <AccountProfile />
      </QueryClientProvider>,
    );
    await fireEvent.press(screen.getByText("Sign out"));
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons[0].style).toBe("cancel");
    expect(mockLogout).not.toHaveBeenCalled();
    await act(async () => {
      buttons[1].onPress?.();
    });
    expect(mockLogout).toHaveBeenCalledTimes(1);
  } finally {
    alert.mockRestore();
  }
}, 30000);
jest.mock("../src/local-profile-photo", () => ({ getLocalProfilePhoto: jest.fn() }));
