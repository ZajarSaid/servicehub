import { describe, expect, it } from "vitest";
import {
  customerProfileInput,
  profileReviewInput,
  providerProfileInput,
} from "../../packages/shared/src/profile";

describe("Phase 4 profile validation", () => {
  const draft = { businessName: "", location: "", phone: "", description: "" };
  const business = {
    businessName: "Kariakoo Repairs",
    location: "Dar es Salaam",
    phone: "+255712345678",
    description: "Home repairs and installation services.",
  };

  it("accepts an incomplete draft and requires completed details on submission", () => {
    expect(providerProfileInput.safeParse({ ...draft, submit: false }).success).toBe(true);
    expect(providerProfileInput.safeParse({ ...draft, submit: true }).success).toBe(false);
    expect(providerProfileInput.safeParse({ ...business, submit: true }).success).toBe(true);
  });

  it("drops server-owned fields from self-service updates", () => {
    const result = customerProfileInput.parse({
      name: "Amina Example",
      phone: "",
      email: "other@example.test",
      role: "ADMIN",
    });
    expect(result).toEqual({ name: "Amina Example", phone: "" });
    expect(
      providerProfileInput.parse({ ...business, submit: true, status: "APPROVED" }),
    ).not.toHaveProperty("status");
  });

  it("requires a reason when requesting changes", () => {
    expect(profileReviewInput.safeParse({ decision: "REJECTED", reason: "  " }).success).toBe(
      false,
    );
    expect(
      profileReviewInput.safeParse({ decision: "REJECTED", reason: "Add your service area." })
        .success,
    ).toBe(true);
    expect(profileReviewInput.safeParse({ decision: "APPROVED" }).success).toBe(true);
  });
});
