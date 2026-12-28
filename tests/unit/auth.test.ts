import { describe, expect, it } from "vitest";
import { accountStatusInput, authRequestSchema } from "../../packages/shared/src/auth";
import { hashPassword, verifyPassword } from "../../apps/web/src/server/auth/crypto";

it("requires a bounded reason for access changes and never accepts a role change", () => {
  const form = { userId: "sample", action: "deactivate", reason: "  Requested closure  " };
  expect(accountStatusInput.parse({ ...form, role: "ADMIN" })).toEqual({
    ...form,
    reason: "Requested closure",
  });
  for (const reason of ["", "   ", "x".repeat(501)]) {
    expect(accountStatusInput.safeParse({ ...form, reason }).success).toBe(false);
  }
  expect(accountStatusInput.safeParse({ ...form, action: "promote" }).success).toBe(false);
});

describe("Phase 3 account inputs", () => {
  const account = {
    action: "register",
    name: "Example Customer",
    email: " Example@Example.com ",
    password: "a long demo password",
  };

  it("normalizes email and rejects public administrator registration", () => {
    expect(authRequestSchema.parse({ ...account, role: "CUSTOMER" })).toMatchObject({
      email: "example@example.com",
      role: "CUSTOMER",
    });
    expect(authRequestSchema.safeParse({ ...account, role: "ADMIN" }).success).toBe(false);
  });

  it("validates reset tokens and password length", () => {
    expect(
      authRequestSchema.safeParse({
        action: "reset-password",
        token: "f".repeat(64),
        password: "short",
      }).success,
    ).toBe(false);
    expect(authRequestSchema.safeParse({ action: "activate", token: "malformed" }).success).toBe(
      false,
    );
  });

  it("uses a fresh salt and verifies only the matching password", async () => {
    const first = await hashPassword(account.password);
    const second = await hashPassword(account.password);
    expect(first).not.toBe(second);
    expect(await verifyPassword(account.password, first)).toBe(true);
    expect(await verifyPassword("different password", first)).toBe(false);
  });
});
