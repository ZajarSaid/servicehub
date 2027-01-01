import { fireEvent, render, screen } from "@testing-library/react-native";
import Welcome from "../app/welcome";
import { useSession } from "../src/session";

jest.mock("../src/session", () => ({ useSession: jest.fn() }));

test("onboarding exposes progress and retries a failed completion", async () => {
  const finishIntro = jest.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
  jest.mocked(useSession).mockReturnValue({
    ready: true,
    promptPush: false,
    dismissPush: jest.fn(),
    error: "",
    introduced: false,
    user: null,
    restore: jest.fn(),
    finishIntro,
    login: jest.fn(),
    logout: jest.fn(),
    profileRequest: jest.fn(),
  });
  await render(<Welcome />);

  expect(screen.getByLabelText("Step 1 of 3")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByLabelText("Step 2 of 3")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByLabelText("Step 1 of 3")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByLabelText("Step 3 of 3")).toBeOnTheScreen();
  expect(finishIntro).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole("button", { name: "Get started" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/save your progress/);
  await fireEvent.press(screen.getByRole("button", { name: "Get started" }));
  expect(finishIntro).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("alert")).toBeNull();
});
