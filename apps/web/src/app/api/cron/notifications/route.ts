import { timingSafeEqual } from "node:crypto";
import { Client } from "pg";
import { runOnce } from "../../../../server/notification-delivery";

export const runtime = "nodejs";
export const maxDuration = 30;

function reply(status: number, body: Record<string, string | number>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.trim().length < 32) return reply(503, { status: "unconfigured" });
  const expected = Buffer.from("Bearer " + secret);
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
    return reply(401, { status: "unauthorized" });

  const mode = request.headers.get("x-notification-mode");
  if (mode !== "check" && mode !== "run") return reply(400, { status: "invalid mode" });
  const enabled = process.env.NOTIFICATION_DELIVERY === "enabled";
  if (mode === "run" && !enabled) return reply(503, { status: "disabled" });
  if (!process.env.DATABASE_URL || !process.env.RESEND_API_KEY || !process.env.AUTH_EMAIL_FROM)
    return reply(503, { status: "unconfigured" });

  // Reserve time for the final provider request, persistence and cold start.
  const claimUntil = Date.now() + 12000;
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 4000,
    statement_timeout: 2000,
    query_timeout: 2500,
  });
  db.on("error", () => console.error("Notification database connection lost"));
  try {
    await db.connect();
    if (mode === "check") {
      await db.query('SELECT id FROM "Notification" LIMIT 0');
      await db.query('SELECT id FROM "Delivery" LIMIT 0');
      return reply(200, { status: "ready", delivery: enabled ? "enabled" : "disabled" });
    }
    const counts = await runOnce(db, claimUntil);
    return reply(counts.failed ? 502 : 200, {
      status: counts.failed ? "delivery failed" : "complete",
      ...counts,
    });
  } catch {
    return reply(503, { status: "unavailable" });
  } finally {
    await db.end().catch(() => console.error("Notification database cleanup failed"));
  }
}
