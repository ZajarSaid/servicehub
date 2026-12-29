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
