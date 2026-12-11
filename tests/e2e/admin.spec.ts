import { expect, test } from "@playwright/test";

test("the admin dashboard asks signed-out users to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in to ServiceHub" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByRole("link", { name: "Request a password reset" })).toBeVisible();
});
