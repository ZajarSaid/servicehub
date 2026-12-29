import { expect, test } from "@playwright/test";

test("activation shows recovery when the email link has no token", async ({ page }) => {
  await page.goto("/activate");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "missing its verification code",
  );
  await expect(page.getByRole("link", { name: "Request a new link" })).toBeVisible();
});

test("activation submits the email token and confirms success", async ({ page }) => {
  const token = "a".repeat(64);
  await page.route("**/api/v1/auth/activate", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ token });
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/activate#token=" + token);
  await page.getByRole("button", { name: "Activate account" }).click();
  await expect(page.getByRole("status")).toContainText("Your email is verified");
  await expect(page.getByRole("link", { name: "Open ServiceHub" })).toBeVisible();
  await expect(page).toHaveURL(/\/activate$/);
});

test("password reset success links directly to admin sign-in", async ({ page }) => {
  test.setTimeout(120000);
  await page.route("**/api/v1/auth/reset-password", (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  await page.goto("/reset-password#token=" + "b".repeat(64));
  await page.locator("#password").fill("test-password");
  await page.locator("#confirmPassword").fill("test-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/reset-password$/);
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
  await expect(page.getByText(/Use at least 8 characters|Open ServiceHub/)).toHaveCount(0);
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(page.getByRole("link", { name: "Admin sign-in" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.getByRole("link", { name: "Admin sign-in" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
