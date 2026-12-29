import { expect, it, vi } from "vitest";
import { Client } from "pg";
import { randomBytes, createHash } from "node:crypto";
import { runOnce, deliveryStatus } from "../../apps/web/scripts/notifications.mjs";
import { POST as cron } from "../../apps/web/src/app/api/cron/notifications/route";
import { PATCH as change, GET as bookings } from "../../apps/web/src/app/api/v1/bookings/route";
import { POST as review } from "../../apps/web/src/app/api/v1/bookings/[id]/review/route";
import { GET as reviews } from "../../apps/web/src/app/api/v1/providers/[id]/reviews/route";
import { GET as inbox } from "../../apps/web/src/app/api/v1/notifications/route";
import { PATCH as read } from "../../apps/web/src/app/api/v1/notifications/[id]/route";
import { POST as register, GET as device } from "../../apps/web/src/app/api/v1/device-tokens/route";
import { DELETE as disable } from "../../apps/web/src/app/api/v1/device-tokens/[id]/route";
import { getDb } from "../../apps/web/src/server/db";
vi.mock("server-only", () => ({}));

it("isolates inboxes, delivers due reminders and enforces anonymous verified reviews", async () => {
  const url = new URL(process.env.PHASE8_TEST_DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toBe("/servicehub_phase8_test");
  vi.stubEnv("DATABASE_URL", url.href);
  vi.stubEnv("RESEND_API_KEY", "fake");
  vi.stubEnv("AUTH_EMAIL_FROM", "test@example.invalid");
  const send = vi.fn(async (url: string) =>
    Response.json(
      url.endsWith("getReceipts")
        ? { data: { ticket: { status: "ok" } } }
        : { data: [{ status: "ok", id: "ticket" }] },
    ),
  );
  vi.stubGlobal("fetch", send);
  const db = new Client({ connectionString: url.href });
  await db.connect();
  const tokens: Record<string, string> = {};
  const req = (user: string, body?: object) =>
    new Request("http://localhost/api/v1/test", {
      method: body ? ("action" in body || "read" in body ? "PATCH" : "POST") : "GET",
      headers: { authorization: "Bearer " + tokens[user], "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
  try {
    expect((await db.query('SELECT count(*) FROM "User"')).rows[0].count).toBe("0");
    for (const id of ["alice", "bob", "provider", "other"]) {
      tokens[id] = randomBytes(32).toString("hex");
      await db.query(
        `INSERT INTO "User"(id,email,name,"passwordHash",role,"emailVerifiedAt") VALUES($1,$2,$1,'unused',$3,now())`,
        [id, id + "@example.invalid", ["alice", "bob"].includes(id) ? "CUSTOMER" : "PROVIDER"],
      );
      await db.query(
        `INSERT INTO "Session" VALUES($1,$2,(now() AT TIME ZONE 'UTC')+interval '1 hour')`,
        [createHash("sha256").update(tokens[id]).digest("hex"), id],
      );
    }
    await db.query(`INSERT INTO "ProviderProfile"("userId","businessName",location,phone,description,status) VALUES('provider','Sample','test','test','test','APPROVED');
INSERT INTO "Service"(id,"providerId",title,description,category,"priceTzs","durationMinutes",published,"updatedAt") VALUES('s','provider','Sample','test','HOME',1000,60,true,now());
INSERT INTO "Booking"(id,"customerId","providerId","serviceId","requestId","serviceName","priceTzs","durationMinutes","startsAt","endsAt","expiresAt") SELECT id,'alice','provider','s',id,'Sample',1000,60,now()+interval '2 days',now()+interval '49 hours',now()+interval '10 minutes' FROM unnest(ARRAY['a','b']) AS id`);
    const push = await register(req("alice", { token: "ExpoPushToken[example]" }));
    expect(push.status).toBe(201);
    const deviceId = (await push.json()).device.id;
    const act = (id: string, action: string, user = "alice") => change(req(user, { id, action }));
    expect((await act("a", "confirm")).status).toBe(200);
    expect((await act("a", "confirm")).status).toBe(200);
    const list = async (user: string) => (await (await inbox(req(user))).json()).notifications;
    expect(await list("bob")).toEqual([]);
    expect(await list("provider")).toHaveLength(1);
    const notices = await list("alice");
    expect(notices).toHaveLength(1);
    expect((await read(req("bob", { read: true }), ctx(notices[0].id))).status).toBe(404);
    expect((await read(req("alice", { read: true }), ctx(notices[0].id))).status).toBe(200);
    expect((await list("alice"))[0].read).toBe(true);
    expect(
      (
        await db.query(
          `SELECT count(*) FROM "Notification" n JOIN "Booking" b ON b.id=n."bookingId" WHERE n.kind='REMINDER' AND b."startsAt"-n."availableAt"=interval '24 hours'`,
        )
      ).rows[0].count,
    ).toBe("2");
    const secret = randomBytes(32).toString("hex");
    vi.stubEnv("CRON_SECRET", secret);
    vi.stubEnv("NOTIFICATION_DELIVERY", "enabled");
    const invoke = (mode: string) =>
      cron(
        new Request("https://example.invalid/api/cron/notifications", {
          method: "POST",
          headers: { Authorization: "Bearer " + secret, "X-Notification-Mode": mode },
        }),
      );
    expect((await invoke("check")).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
    const overlapping = await Promise.all([invoke("run"), invoke("run")]);
    expect(overlapping.map((r) => r.status)).toEqual([200, 200]);
    await runOnce(db);
    expect(send).toHaveBeenCalledTimes(3);
    await db.query(`UPDATE "Delivery" SET "nextAt"=now() WHERE ticket IS NOT NULL`);
    await runOnce(db);
    expect(send).toHaveBeenCalledTimes(4);
    await disable(req("bob"), ctx(deviceId));
    expect((await (await device(req("alice"))).json()).device.id).toBe(deviceId);
    await disable(req("alice"), ctx(deviceId));
    await db.query(`UPDATE "Notification" SET "availableAt"=now() WHERE kind='REMINDER'`);
    await runOnce(db);
    expect(send).toHaveBeenCalledTimes(6);
    expect(await list("alice")).toHaveLength(2);
    expect((await act("b", "confirm")).status).toBe(200);
    expect((await act("b", "cancel", "provider")).status).toBe(200);
    expect(
      (await db.query(`SELECT * FROM "Notification" WHERE "bookingId"='b' AND kind='REMINDER'`))
        .rowCount,
    ).toBe(0);
    const rate = (user: string) => review(req(user, { stars: 5, comment: "Helpful" }), ctx("a"));
    expect((await rate("alice")).status).toBe(409);
    await db.query(
      `UPDATE "Booking" SET "startsAt"=now()-interval '2 hours',"endsAt"=now()-interval '1 hour' WHERE id='a'`,
    );
    expect((await act("a", "complete", "provider")).status).toBe(200);
    send.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await runOnce(db);
    expect(await deliveryStatus(db)).toMatchObject({
      attemptedPending: 1,
      failedEmail: 0,
      failedPush: 0,
    });
    expect(
      (await db.query(`SELECT count(*) FROM "Delivery" WHERE state='pending'`)).rows[0].count,
    ).toBe("1");
    await db.query(`UPDATE "Delivery" SET "nextAt"=now() WHERE state='pending'`);
    await runOnce(db);
    expect(
      (await db.query(`SELECT count(*) FROM "Delivery" WHERE state='pending'`)).rows[0].count,
    ).toBe("0");
    expect((await rate("bob")).status).toBe(404);
    expect((await rate("provider")).status).toBe(403);
    expect((await Promise.all([rate("alice"), rate("alice")])).map((r) => r.status).sort()).toEqual(
      [201, 409],
    );
    expect((await reviews(req("other"), ctx("provider"))).status).toBe(403);
    expect((await reviews(req("guest"), ctx("provider"))).status).toBe(403);
    const providerList = await (await bookings(req("provider"))).json();
    expect(providerList.bookings[0]).not.toHaveProperty("reviewed");
    const customerList = await (await bookings(req("alice"))).json();
    expect(customerList.bookings).toContainEqual(
      expect.objectContaining({ id: "a", reviewed: true }),
    );
    for (const user of ["provider", "bob"]) {
      const result = await reviews(req(user), ctx("provider"));
      expect((await result.json()).reviews).toEqual([
        { stars: 5, comment: "Helpful", createdAt: expect.any(String) },
      ]);
    }
  } finally {
    await getDb().$disconnect();
    await db.end();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
