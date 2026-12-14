import { render, screen } from "@testing-library/react-native";
import { Skeleton } from "../src/skeleton";

test.each([
  "profile",
  "catalog",
  "detail",
  "booking",
  "slots",
  "schedule",
  "stats",
  "row",
] as const)("the %s skeleton announces loading without fake content", async (shape) => {
  await render(<Skeleton label="Loading content" shape={shape} />);
  expect(screen.getByRole("progressbar", { name: "Loading content", busy: true })).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
