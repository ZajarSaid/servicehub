import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { randomBytes, createHash } from "node:crypto";

test("signed-out users cannot open management pages", async ({ page }) => {
  test.setTimeout(120000);
  for (const section of [
    "users",
    "categories",
    "services",
    "bookings",
    "reviews",
    "reports",
    "audit-logs",
  ]) {
    await page.goto("/admin/" + section);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("admin access changes respect bookings and revoke customer sessions", async ({
  page,
  request,
}) => {
  test.skip(
    !process.env.PHASE9_TEST_DATABASE_URL,
    "Requires isolated Phase 9 database and a test administrator",
  );
  test.setTimeout(180000);
  const url = new URL(process.env.PHASE9_TEST_DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toBe("/servicehub_phase9_test");
  expect(process.env.DATABASE_URL).toBe(url.href);
  // Match the app connection for timestamp-without-time-zone creation dates.
  const db = new Client({ connectionString: url.href, options: "-c timezone=UTC" });
  await db.connect();
  try {
    expect((await db.query('SELECT role FROM "User"')).rows).toEqual([{ role: "ADMIN" }]);
    const token = randomBytes(32).toString("hex");
    await db.query(`INSERT INTO "User"(id,email,name,"passwordHash",role,"emailVerifiedAt") VALUES
('a','customer@example.invalid','Sample Customer','unused','CUSTOMER',now()),
('p','provider@example.invalid','Sample Provider','unused','PROVIDER',now());
INSERT INTO "ProviderProfile"("userId","businessName",location,phone,description,status,"reviewedAt") VALUES('p','Test Business','test','test','test','APPROVED',now());
INSERT INTO "Service"(id,"providerId",title,description,category,"priceTzs","durationMinutes",published,"updatedAt") VALUES('s','p','Test service','test','HOME',1000,60,true,now());
INSERT INTO "Booking"(id,"customerId","providerId","serviceId","requestId","serviceName","priceTzs","durationMinutes","startsAt","endsAt","expiresAt") VALUES('booking','a','p','s','req','Test service',1000,60,now()+interval '2 days',now()+interval '49 hours',now()+interval '10 minutes');
INSERT INTO "BookingStatusHistory"(id,"bookingId","actorId",status) VALUES ('event','booking','a','HELD')`);
    await db.query(
      `INSERT INTO "Session" VALUES($1,'a',(now() AT TIME ZONE 'UTC')+interval '1 day')`,
      [createHash("sha256").update(token).digest("hex")],
    );
    const headers = { Authorization: "Bearer " + token };
    expect((await request.get("/api/v1/bookings", { headers })).status()).toBe(200);
    await page.goto("/admin/login");
    await page.getByLabel("Email address").fill(process.env.SERVICEHUB_ADMIN_EMAIL!);
    await page.locator("#password").fill(process.env.SERVICEHUB_ADMIN_PASSWORD!);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/, { timeout: 30000 });
    await page.goto("/admin/users");
    const customer = page.locator("article").filter({ hasText: "Sample Customer" });
    const provider = page.locator("article").filter({ hasText: "Sample Provider" });
    await expect(page.locator("article")).toHaveCount(2);
    await customer.locator("summary").click();
    await customer.locator("textarea").fill("   ");
    await customer.getByRole("button").click();
    await expect(customer.getByRole("alert")).toContainText("reason");
    await page.reload();
    for (const target of [customer, provider]) {
      await target.locator("summary").click();
      await target.locator("textarea").fill("Testing booking protection");
      await target.getByRole("button").click();
      await expect(target.getByRole("alert")).toContainText("booking", { timeout: 10000 });
    }
    await db.query(`UPDATE "Booking" SET status='CONFIRMED',"expiresAt"=NULL`);
    await page.reload();
    await provider.locator("summary").click();
    await provider.locator("textarea").fill("Testing confirmed appointment");
    await provider.getByRole("button").click();
    await expect(provider.getByRole("alert")).toContainText("booking");
    await db.query(`UPDATE "Booking" SET status='COMPLETED',"startsAt"=now()-interval '2 hours',"endsAt"=now()-interval '1 hour';
INSERT INTO "Review"("bookingId",stars,comment) VALUES('booking',5,'Verified feedback')`);
    await page.reload();
    await customer.locator("summary").click();
    await customer.locator("textarea").fill("Testing session revocation");
    await customer.getByRole("button").click();
    await expect(customer.locator("summary")).toContainText("Reactivate", { timeout: 15000 });
    expect((await request.get("/api/v1/bookings", { headers })).status()).toBe(403);
    await customer.locator("summary").click();
    await customer.locator("textarea").fill("Access restored");
    await customer.getByRole("button").click();
    await expect(customer.locator("summary")).toContainText("Deactivate", { timeout: 15000 });
    expect((await request.get("/api/v1/bookings", { headers })).status()).toBe(403);
    for (const section of [
      "users",
      "categories",
      "services",
      "bookings",
      "reviews",
      "reports",
      "audit-logs",
    ]) {
      await page.goto("/admin/" + section);
      await expect(page.locator("h1")).toHaveText(
        section === "audit-logs" ? "Audit logs" : section[0].toUpperCase() + section.slice(1),
      );
      if (section === "reviews") {
        await expect(page.getByText("Verified feedback")).toBeVisible();
        await expect(page.getByText("Sample Customer")).toHaveCount(0);
      }
      if (section === "reports")
        await expect(page.getByText(/Completed booking value/)).toContainText("1,000");
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        if (section === "reports" || section === "users")
          await page.screenshot({
            caret: "initial",
            path: test.info().outputPath(section + "-" + width + ".png"),
            fullPage: true,
          });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), section).toBe(
          width,
        );
      }
    }
    await page.goto("/admin/users?q=Customer&role=PROVIDER");
    await expect(page.getByText(/No matching records/)).toBeVisible();
    await page.goto("/admin/audit-logs?view=providers");
    await expect(page.getByText(/Approved · Test Business/)).toBeVisible();
    await page.getByRole("link", { name: "Admin actions" }).click();
    await expect(page.getByText("Testing session revocation")).toBeVisible();
    await expect(page.getByText("Access restored")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(2);
  } finally {
    await db.end();
  }
});

test("admin content scrolls independently and resets on section changes", async ({ page }) => {
  test.skip(!process.env.PHASE9_TEST_DATABASE_URL, "Requires the isolated admin test environment");
  test.setTimeout(120000);
  await page.goto("/admin/login");
  await page.getByLabel("Email address").fill(process.env.SERVICEHUB_ADMIN_EMAIL!);
  await page.locator("#password").fill(process.env.SERVICEHUB_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 30000 });
  const main = page.getByRole("main");
  const header = page.getByRole("banner");
  const sidebar = page.locator("aside");
  for (const viewport of [
    { width: 1100, height: 420 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/admin/users?q=absent-" + randomBytes(8).toString("hex"));
    await expect(main.getByText("No matching records")).toBeVisible();
    await expect(main.getByRole("link", { name: "Clear filters" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
    const bounds = await sidebar.boundingBox();
    await main.evaluate((el) => (el.scrollTop = el.scrollHeight));
    expect(await main.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await sidebar.boundingBox()).toEqual(bounds);
    await expect(header).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(viewport.height);
    await sidebar.evaluate((el) => (el.scrollTop = el.scrollHeight));
    expect(await sidebar.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    const account = page.getByLabel("Admin account", { exact: true });
    const email = process.env.SERVICEHUB_ADMIN_EMAIL!.trim().toLowerCase();
    await expect(account).toHaveText(email);
    await account.click();
    await expect(header.locator("li").getByText(email, { exact: true })).toBeVisible();
    expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(main.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBe(0);
  }
});
