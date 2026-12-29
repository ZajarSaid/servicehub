import "dotenv/config";
import { parse } from "dotenv";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { runOnce, deliveryStatus } from "../src/server/notification-delivery.ts";
export { runOnce, deliveryStatus };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const statusOnly = process.argv.includes("--status");
  if (process.argv.slice(2).some((arg) => !["--once", "--status", "--local"].includes(arg)))
    throw new Error("Expected --local, --once or --status");
  if (process.argv.includes("--local")) {
    const settings = parse(readFileSync(new URL("../.env.worker", import.meta.url)));
    let url;
    try {
      url = new URL(settings.DATABASE_URL);
    } catch {
      throw new Error("Set a local DATABASE_URL in apps/web/.env.worker.");
    }
    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      !["127.0.0.1", "localhost"].includes(url.hostname) ||
      url.pathname.length < 2 ||
      url.search ||
      url.hash
    )
      throw new Error(
        "Use a loopback PostgreSQL URL with a database name and no query or fragment.",
      );
    process.env.DATABASE_URL = url.href;
    process.env.NOTIFICATION_DELIVERY = settings.NOTIFICATION_DELIVERY ?? "disabled";
  }
  if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
  if (
    !statusOnly &&
    (!process.env.AUTH_EMAIL_FROM ||
      !process.env.RESEND_API_KEY ||
      process.env.NOTIFICATION_DELIVERY !== "enabled")
  )
    throw new Error("Configure delivery and explicitly enable the notification worker.");
  do {
    const db = new Client({ connectionString: process.env.DATABASE_URL });
    try {
      await db.connect();
      if (statusOnly) {
        const status = await deliveryStatus(db);
        console.log(JSON.stringify(status));
        if (status.failedEmail || status.failedPush) process.exitCode = 1;
        break;
      }
      await runOnce(db);
    } catch {
      console.error("Notification worker failed. Check database connectivity.");
      if (statusOnly || process.argv.includes("--once")) process.exitCode = 1;
    } finally {
      await db.end();
    }
    if (process.argv.includes("--once")) break;
    await sleep(60000);
  } while (true);
}
