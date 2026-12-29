import { it, expect } from "vitest";
import { reviewInput, deviceInput, markReadInput } from "../../packages/shared/src/booking";

it("accepts only whole star ratings and bounded comments", () => {
  for (const stars of [0, 1.2, 6, "4"])
    expect(reviewInput.safeParse({ stars }).success).toBe(false);
  expect(reviewInput.parse({ stars: 1 })).toEqual({ stars: 1 });
  expect(reviewInput.parse({ stars: 5, comment: " Good ", customerId: "fake" })).toEqual({
    stars: 5,
    comment: "Good",
  });
  expect(reviewInput.safeParse({ stars: 4, comment: "a".repeat(1001) }).success).toBe(false);
});
it("validates Expo tokens and read acknowledgements", () => {
  expect(deviceInput.safeParse({ token: "ExponentPushToken[abc-1_X]" }).success).toBe(true);
  expect(deviceInput.safeParse({ token: "invalid" }).success).toBe(false);
  expect(markReadInput.safeParse({ read: false }).success).toBe(false);
});
