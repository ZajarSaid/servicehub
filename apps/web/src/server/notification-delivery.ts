import { escapeHtml, sendEmail } from "./auth/transport.ts";

import type { Client } from "pg";

type Job = {
  id: string;
  kind: string;
  deactivatedAt: Date | null;
  emailVerifiedAt: Date | null;
  ticket: string | null;
  status: string;
  startsAt: Date;
  deviceId: string | null;
  serviceName: string;
  email: string;
  token: string | null;
  expiresAt: Date | null;
  attempts: number;
};

const titles: Record<string, string> = {
  CONFIRMED: "Booking confirmed",
  CANCELLED: "Booking cancelled",
  COMPLETED: "Appointment completed",
  REMINDER: "Upcoming appointment",
};
const date = new Intl.DateTimeFormat("en-TZ", {
  timeZone: "Africa/Dar_es_Salaam",
  dateStyle: "medium",
  timeStyle: "short",
});

async function expo(endpoint: string, payload: unknown) {
  const response = await fetch("https://exp.host/--/api/v2/push/" + endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.EXPO_ACCESS_TOKEN && {
        Authorization: "Bearer " + process.env.EXPO_ACCESS_TOKEN,
      }),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Push service unavailable");
  return (await response.json()).data;
}

async function deliver(db: Client, row: Job) {
  const title = titles[row.kind];
  if (!title || row.deactivatedAt || !row.emailVerifiedAt) return "skipped";
  if (
    !row.ticket &&
    (row.kind === "REMINDER" || row.kind === "CONFIRMED") &&
    (row.status !== "CONFIRMED" || row.startsAt.getTime() <= Date.now())
  )
    return "skipped";
  if (!row.deviceId) {
    const text =
      row.serviceName + " · " + date.format(row.startsAt) + " EAT. Open ServiceHub for details.";
    await sendEmail(
      row.email,
      title,
      "<h1>" + title + "</h1><p>" + escapeHtml(text) + "</p>",
      title + "\n" + text,
      row.id,
    );
    return "sent";
  }
  if (!row.token || !row.expiresAt || row.expiresAt <= new Date()) return "skipped";
  const result = row.ticket
    ? (await expo("getReceipts", { ids: [row.ticket] }))?.[row.ticket]
    : (
        await expo("send", [
          {
            to: row.token,
            title: "ServiceHub",
            body: title + ". Open the app for details.",
            channelId: "bookings",
            ...(row.kind === "REMINDER" && {
              expiration: Math.floor(row.startsAt.getTime() / 1000),
            }),
          },
        ])
      )?.[0];
  if (result?.details?.error === "DeviceNotRegistered") {
    await db.query('DELETE FROM "DeviceToken" WHERE id=$1 AND token=$2', [row.deviceId, row.token]);
    return "skipped";
  }
  if (result?.status !== "ok") throw new Error("Push delivery unconfirmed");
  if (row.ticket) return "sent";
  if (!result.id) throw new Error("Missing push ticket");
  await db.query(
    `UPDATE "Delivery" SET ticket=$2,"nextAt"=now()+interval '15 minutes',attempts=0 WHERE id=$1`,
    [row.id, result.id],
  );
  return "receipt";
}

export async function deliveryStatus(db: Client) {
  const { rows } = await db.query(`SELECT
    (SELECT count(*)::int FROM "Notification" WHERE NOT queued AND "availableAt"<=now()) AS "dueEvents",
    count(*) FILTER (WHERE state='pending' AND "nextAt"<=now())::int AS "dueJobs",
    count(*) FILTER (WHERE state='pending' AND attempts>0)::int AS "attemptedPending",
    count(*) FILTER (WHERE state='pending' AND ticket IS NOT NULL)::int AS "awaitingReceipts",
    count(*) FILTER (WHERE state='failed' AND "deviceId" IS NULL)::int AS "failedEmail",
    count(*) FILTER (WHERE state='failed' AND "deviceId" IS NOT NULL)::int AS "failedPush"
    FROM "Delivery"`);
  return rows[0];
}

export async function runOnce(db: Client, claimUntil = Infinity) {
  const counts = { processed: 0, retrying: 0, failed: 0 };
  // Atomically claim due events and make one email job plus one per active installation.
  await db.query(`WITH due AS (
UPDATE "Notification" SET queued=true WHERE id IN
(SELECT id FROM "Notification" WHERE NOT queued AND "availableAt"<=now()
ORDER BY "availableAt" LIMIT 100 FOR UPDATE SKIP LOCKED)
RETURNING id,"recipientId")
INSERT INTO "Delivery"(id,"notificationId","deviceId")
SELECT gen_random_uuid()::text,id,NULL FROM due
UNION ALL SELECT gen_random_uuid()::text,due.id,d.id FROM due
JOIN "Session" s ON s."userId"=due."recipientId" AND s."expiresAt">now() AT TIME ZONE 'UTC'
JOIN "DeviceToken" d ON d."sessionHash"=s."tokenHash"`);
  for (let i = 0; i < 100 && Date.now() < claimUntil; i++) {
    const {
      rows: [row],
    } = await db.query<Job>(`WITH job AS (
UPDATE "Delivery" SET "nextAt"=now()+interval '2 minutes',attempts=attempts+1
WHERE id=(SELECT id FROM "Delivery" WHERE state='pending' AND "nextAt"<=now()
ORDER BY "nextAt",id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *)
SELECT job.*,n.kind,u.email,u."emailVerifiedAt",u."deactivatedAt",b.status,b."startsAt",b."serviceName",
d.token,s."expiresAt" AT TIME ZONE 'UTC' AS "expiresAt"
FROM job JOIN "Notification" n ON job."notificationId"=n.id
JOIN "User" u ON u.id=n."recipientId" JOIN "Booking" b ON b.id=n."bookingId"
LEFT JOIN "DeviceToken" d ON d.id=job."deviceId"
LEFT JOIN "Session" s ON s."tokenHash"=d."sessionHash" AND s."userId"=u.id`);
    if (!row) break;
    counts.processed++;
    let state;
    try {
      state = await deliver(db, row);
    } catch {
      state = row.attempts >= 5 ? "failed" : "pending";
      if (state === "failed") counts.failed++;
      else counts.retrying++;
      console.warn("Notification delivery", row.deviceId ? "push" : "email", state, row.attempts);
    }
    if (state !== "receipt")
      await db.query(
        `UPDATE "Delivery" SET state=$2,"nextAt"=now()+interval '1 minute' * $3::int WHERE id=$1`,
        [row.id, state, 2 ** Math.min(5, row.attempts)],
      );
  }
  return counts;
}
