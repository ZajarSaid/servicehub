import { expect, test } from "@playwright/test";

test("admin login opens on the configured development host", async ({ request, baseURL }) => {
  const response = await request.get("/admin/login", {
    headers: { host: "localhost:3100" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe(baseURL + "/admin/login");
});

test("web authentication accepts only the configured origin", async ({ request, baseURL }) => {
  for (const origin of [undefined, "http://localhost:3100", baseURL]) {
    // Use a non-JSON body to stop before credentials or rate limits are touched.
    const response = await request.post("/api/v1/auth/login", {
      headers: { "x-servicehub-client": "web", ...(origin && { origin }) },
      data: "invalid",
    });
    expect(response.status()).toBe(origin === baseURL ? 415 : 403);
  }
});

test("admin sign-in fits a narrow screen with enlarged text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/admin/login");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const heading = page.getByRole("heading", { name: "Sign in to ServiceHub" });
  await expect(heading).toBeVisible();
  expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the admin dashboard asks signed-out users to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in to ServiceHub" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByRole("link", { name: "Request a password reset" })).toBeVisible();
});

test("login toast wraps safely on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({ status: 401, json: { message: "private details" } }),
  );
  await page.goto("/admin/login");
  await page.getByLabel("Email address").fill("user@example.com");
  await page.locator('input[name="password"]').fill("ExamplePassword123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Couldn’t sign in");
  await expect(alert).toContainText("Check your email and password");
  await expect(alert).toBeInViewport({ ratio: 1 });
  await page.getByLabel("Dismiss error").click();
  await expect(alert).toHaveCount(0);
});
