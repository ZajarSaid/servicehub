import { expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
vi.mock("server-only", () => ({}));
vi.mock("../../apps/web/src/server/auth/service", () => ({
  readSession: async (token: string) => ({ id: token, role: "CUSTOMER" }),
}));

// Requires a disposable database with the ServiceHub migrations applied.
it.runIf(process.env.RESCHEDULE_TEST_DATABASE_URL)(
  "only one customer can move into a slot, keeping the other appointment intact",
  async () => {
    vi.stubEnv("DATABASE_URL", process.env.RESCHEDULE_TEST_DATABASE_URL);
    const { getDb } = await import("../../apps/web/src/server/db");
    const db = getDb();
    try {
      const { PATCH, GET } = await import("../../apps/web/src/app/api/v1/bookings/route");
      const providerId = randomUUID();
      const customers = [0, 1].map(() => randomUUID().replaceAll("-", "").repeat(2));
      await db.user.createMany({
        data: [providerId, ...customers].map((id) => ({
          id,
          email: id + "@example.invalid",
          name: "Test",
          passwordHash: "unused",
          role: id === providerId ? ("PROVIDER" as const) : ("CUSTOMER" as const),
          emailVerifiedAt: new Date(),
        })),
      });
      const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      await db.providerProfile.create({
        data: {
          userId: providerId,
          status: "APPROVED",
          businessName: "Test",
          location: "Test",
          phone: "Test",
          description: "Test",
          availability: {
            weekly: [],
            exceptions: [{ date, hours: { start: "08:00", end: "18:00" } }],
          },
        },
      });
      const { id: serviceId } = await db.service.create({
        data: {
          providerId,
          title: "New",
          description: "Test",
          category: "HOME",
          priceTzs: 2000,
          durationMinutes: 30,
          published: true,
        },
      });
      const rows = await Promise.all(
        customers.map((customerId, i) =>
          db.booking.create({
            data: {
              customerId,
              providerId,
              serviceId,
              requestId: "original",
              serviceName: "Original",
              priceTzs: 1000,
              durationMinutes: 60,
              status: "CONFIRMED",
              startsAt: new Date(date + "T0" + (6 + i) + ":00:00Z"),
              endsAt: new Date(date + "T0" + (7 + i) + ":00:00Z"),
            },
          }),
        ),
      );
      const url = "http://localhost/api/v1/bookings";
      const headers = (i: number) => ({
        authorization: "Bearer " + customers[i],
        "content-type": "application/json",
      });
      const move = (i: number, owner = i) =>
        PATCH(
          new Request(url, {
            method: "PATCH",
            headers: headers(i),
            body: JSON.stringify({
              action: "reschedule",
              id: rows[owner].id,
              serviceId,
              requestId: "move",
              startsAt: date + "T10:00:00.000Z",
            }),
          }),
        );
      const slots = await GET(
        new Request(
          url + "?serviceId=" + serviceId + "&date=" + date + "&rescheduleId=" + rows[0].id,
          { headers: headers(0) },
        ),
      );
      expect((await slots.json()).starts).toContain(date + "T10:00:00.000Z");
      expect((await move(1, 0)).status).toBe(409);
      const results = await Promise.all([move(0), move(1)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const winner = results.findIndex((r) => r.ok);
      const updated = await results[winner].json();
      expect(updated).toMatchObject({
        status: "CONFIRMED",
        priceTzs: 1000,
        durationMinutes: 60,
        serviceName: "Original",
      });
      expect((await (await move(winner)).json()).id).toBe(updated.id);
      expect(await db.booking.count({ where: { serviceId, status: "CONFIRMED" } })).toBe(2);
      expect(
        (await db.booking.findUniqueOrThrow({ where: { id: rows[1 - winner].id } })).status,
      ).toBe("CONFIRMED");
      expect(
        await db.notification.count({ where: { bookingId: updated.id, kind: "REMINDER" } }),
      ).toBe(2);
    } finally {
      await db.$disconnect();
      vi.unstubAllEnvs();
    }
  },
  60000,
);
