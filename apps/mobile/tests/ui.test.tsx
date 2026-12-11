import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button } from "../src/ui";

test("the button exposes an accessible action", async () => {
  const onPress = jest.fn();
  await render(<Button onPress={onPress}>Check connection</Button>);
  await fireEvent.press(screen.getByRole("button", { name: "Check connection" }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
