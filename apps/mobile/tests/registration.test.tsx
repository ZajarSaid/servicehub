import { fireEvent, render, screen } from "@testing-library/react-native";
import { palette } from "../src/theme";
import SignIn from "../app/sign-in";
import { authRequest } from "../src/session";

const mockLogin = jest.fn().mockRejectedValue(new Error("private details"));

jest.mock("../src/session", () => ({
  authRequest: jest.fn(),
  useSession: () => ({ login: mockLogin }),
}));

test("registration lets users reveal each password independently and requires a match", async () => {
  await render(<SignIn />);
  await fireEvent.press(screen.getByRole("link", { name: "Forgot password?" }));
  expect(screen.getByRole("header", { name: "Reset your password" })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: "Back to sign in" }));
  await fireEvent.press(screen.getByRole("link", { name: "Register" }));

  expect(screen.getByPlaceholderText("Use at least 8 characters")).toBeOnTheScreen();
  expect(screen.getByPlaceholderText("Re-enter your password")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: "Back to sign in" }));
  expect(screen.getByPlaceholderText("Enter your password")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: "Register" }));
  const customer = () => screen.getByRole("button", { name: "Customer", selected: true });
  expect(customer()).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Service provider" }));
  expect(
    screen.getByRole("button", { name: "Service provider", selected: true }),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Customer" }));
  expect(customer()).toBeOnTheScreen();

  const password = () => screen.getByLabelText("Password");
  const confirmation = () => screen.getByLabelText("Confirm password");
  expect(password().props.secureTextEntry).toBe(true);
  expect(confirmation().props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Show password" }));
  expect(password().props.secureTextEntry).toBe(false);
  expect(confirmation().props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Hide password" }));
  expect(password().props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Show confirm password" }));
  expect(confirmation().props.secureTextEntry).toBe(false);

  await fireEvent.changeText(screen.getByLabelText("Full name"), "Test Customer");
  await fireEvent.changeText(screen.getByLabelText("Email address"), "customer@example.com");
  await fireEvent.changeText(password(), "ExamplePassword123!");
  await fireEvent.changeText(confirmation(), "DifferentPassword123!");
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/Passwords don't match/);
  expect(authRequest).not.toHaveBeenCalled();

  await fireEvent.changeText(confirmation(), "ExamplePassword123!");
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
  expect(authRequest).toHaveBeenCalledWith("register", {
    name: "Test Customer",
    email: "customer@example.com",
    password: "ExamplePassword123!",
    role: "CUSTOMER",
  });
}, 30_000);

test("login shows a dismissible safe error", async () => {
  await render(<SignIn />);
  await fireEvent.changeText(screen.getByLabelText("Email address"), "user@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "ExamplePassword123!");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/Couldn’t sign in.*Check your connection/);
  await fireEvent.press(screen.getByLabelText("Dismiss error"));
  expect(screen.queryByRole("alert")).toBeNull();
});

test("login shows the complete credential guidance with readable error ink", async () => {
  const message = "Check your email and password and make sure your account is activated.";
  mockLogin.mockRejectedValueOnce(new Error(message));
  await render(<SignIn />);
  await fireEvent.changeText(screen.getByLabelText("Email address"), "user@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "ExamplePassword123!");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Couldn’t sign in\n" + message);
  expect(alert).toHaveStyle({ color: palette.errorInk });
  expect(alert.props.numberOfLines).toBeUndefined();
});
