import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { digest, newToken } from "../../apps/web/src/server/auth/crypto";
import {
  register,
  signIn,
  consumeVerification,
  readSession,
  revokeSession,
} from "../../apps/web/src/server/auth/service";
import { PATCH as editProfile } from "../../apps/web/src/app/api/v1/profile/route";
import { getDb } from "../../apps/web/src/server/db";
import { localDate } from "../../apps/web/src/server/booking";
import { GET, POST, PATCH } from "../../apps/web/src/app/api/v1/bookings/route";
import {
  GET as availability,
  PUT as schedule,
} from "../../apps/web/src/app/api/v1/availability/route";
import { catalogPage } from "@servicehub/shared/catalog";
import {
  GET as discover,
  PATCH as editService,
} from "../../apps/web/src/app/api/v1/services/route";
vi.mock("server-only", () => ({}));

const day = localDate(new Date(Date.now() + 3 * 86400000));
const hours = { weekly: [], exceptions: [{ date: day, hours: { start: "08:00", end: "18:00" } }] };
const listing = {
  title: "Sample cleaning",
  description: "A sample cleaning appointment",
  category: "HOME",
  priceTzs: 10000,
  durationMinutes: 60,
  published: true,
} as const;
const roles = {
  alice: "CUSTOMER",
  bob: "CUSTOMER",
  third: "CUSTOMER",
  first: "PROVIDER",
  second: "PROVIDER",
  editor: "PROVIDER",
  pending: "PROVIDER",
  disabled: "CUSTOMER",
  unverified: "CUSTOMER",
  revoked: "CUSTOMER",
} as const;
type Actor = keyof typeof roles;
const tokens = new Map<Actor, string>();
const ids = new Map<Actor, string>();
const first = randomUUID();
const second = randomUUID();
const editable = randomUUID();
const listings: Partial<Record<Actor, string>> = { first, second, editor: editable };
let db: ReturnType<typeof getDb>;

beforeAll(async () => {
  const url = new URL(process.env.PHASE10_TEST_DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toBe("/servicehub_phase10_test");
  vi.stubEnv("DATABASE_URL", url.href);
  db = getDb();
  for (const key of Object.keys(roles) as Actor[]) {
    const id = randomUUID(),
      token = newToken();
    ids.set(key, id);
    tokens.set(key, token);
    await db.user.create({
      data: {
        id,
        name: key,
        email: id + "@example.invalid",
        role: roles[key],
        passwordHash: "unused",
        emailVerifiedAt: key === "unverified" ? null : new Date(),
        deactivatedAt: key === "disabled" ? new Date() : null,
        sessions: {
          create: { tokenHash: digest(token), expiresAt: new Date(Date.now() + 3600000) },
        },
      },
    });
    if (key === "revoked") await revokeSession(token);
    if (roles[key] !== "PROVIDER") continue;
    await db.providerProfile.create({
      data: {
        userId: id,
        businessName: key,
        phone: "test",
        location: "test",
        description: "test",
        availability: hours,
        status: key === "pending" ? "PENDING" : "APPROVED",
      },
    });
    const serviceId = listings[key];
    if (serviceId) await db.service.create({ data: { ...listing, id: serviceId, providerId: id } });
  }
});
afterAll(async () => {
  await db?.$disconnect();
  vi.unstubAllEnvs();
});

function request(actor: Actor | "guest", method = "GET", body?: object, path = "bookings") {
  const headers = new Headers({ "content-type": "application/json" });
  if (actor !== "guest") headers.set("authorization", "Bearer " + tokens.get(actor));
  return new Request("http://localhost/api/v1/" + path, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
}
function hold(actor: Actor, serviceId: string, time: string, requestId: string = randomUUID()) {
  return POST(
    request(actor, "POST", {
      serviceId,
      startsAt: new Date(day + "T" + time + ":00+03:00").toISOString(),
      requestId,
    }),
  );
}
function change(actor: Actor, id: string, action: string) {
  return PATCH(request(actor, "PATCH", { id, action }));
}

it("restricts sessions, service ownership and availability writes", async () => {
  for (const actor of ["guest", "disabled", "revoked", "unverified"] as const) {
    const response = await GET(request(actor));
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("no-store");
  }
  expect((await hold("first", first, "08:00")).status).toBe(403);
  for (const actor of ["pending", "alice"] as const) {
    expect((await schedule(request(actor, "PUT", hours, "availability"))).status).toBe(403);
  }
  expect(
    (await editService(request("second", "PATCH", listing, "services?id=" + first))).status,
  ).toBe(404);
  const result = await availability(request("first", "GET", undefined, "availability"));
  expect(result.status).toBe(200);
  expect(result.headers.get("cache-control")).toBe("no-store");
});

it("serializes partial overlaps for the same provider and the same customer", async () => {
  const races = await Promise.all([
    Promise.all([hold("alice", first, "08:00"), hold("bob", first, "08:30")]),
    Promise.all([hold("third", first, "10:00"), hold("third", second, "10:30")]),
  ]);
  for (const pair of races) expect(pair.map((r) => r.status).sort()).toEqual([201, 409]);
});

it("deduplicates retries and keeps bookings and actions scoped to their participants", async () => {
  const key = randomUUID();
  const replies = await Promise.all([
    hold("alice", first, "12:00", key),
    hold("alice", first, "12:00", key),
  ]);
  expect(replies.map((r) => r.status).sort()).toEqual([200, 201]);
  const [row, replay] = await Promise.all(replies.map((r) => r.json()));
  expect(row.id).toBe(replay.id);
  expect((await hold("alice", second, "12:00", key)).status).toBe(409);
  expect((await hold("bob", second, "12:00", key)).status).toBe(201);
  for (const other of ["bob", "second"] as const) {
    const list = await (await GET(request(other))).json();
    expect(list.bookings.map((b: { id: string }) => b.id)).not.toContain(row.id);
    expect((await change(other, row.id, "cancel")).status).toBe(404);
  }
  expect((await change("first", row.id, "confirm")).status).toBe(409);
  expect((await change("alice", row.id, "confirm")).status).toBe(200);
  expect((await change("first", row.id, "complete")).status).toBe(409);
  expect((await change("first", row.id, "cancel")).status).toBe(200);
  const events = await db.bookingStatusHistory.findMany({
    where: { bookingId: row.id },
    select: { actorId: true, status: true },
  });
  expect(events).toHaveLength(3);
  expect(events).toEqual(
    expect.arrayContaining([
      { actorId: ids.get("alice"), status: "HELD" },
      { actorId: ids.get("alice"), status: "CONFIRMED" },
      { actorId: ids.get("first"), status: "CANCELLED" },
    ]),
  );
});

it("releases expired slots immediately and records expiry exactly once", async () => {
  const result = await hold("alice", first, "14:00");
  expect(result.status).toBe(201);
  const { id, startsAt } = await result.json();
  await db.booking.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  const slots = await GET(
    request("bob", "GET", undefined, "bookings?serviceId=" + first + "&date=" + day),
  );
  expect((await slots.json()).starts).toContain(startsAt);
  const [replacement, late] = await Promise.all([
    hold("bob", first, "14:00"),
    change("alice", id, "confirm"),
  ]);
  expect(replacement.status).toBe(201);
  expect(late.status).toBe(409);
  expect(
    await db.bookingStatusHistory.count({
      where: { bookingId: id, status: "EXPIRED", actorId: null },
    }),
  ).toBe(1);
});

it("accepts activation once and revokes every mobile session on password reset", async () => {
  const email = randomUUID() + "@example.invalid";
  const password = randomUUID();
  await register({ role: "CUSTOMER", name: "Test customer", email, password });
  const { id: userId } = await db.user.findUniqueOrThrow({ where: { email } });
  async function issue(purpose: "ACTIVATION" | "RESET", lifetime = 600000) {
    const token = newToken();
    await db.verificationToken.create({
      data: {
        tokenHash: digest(token),
        userId,
        purpose,
        expiresAt: new Date(Date.now() + lifetime),
      },
    });
    return token;
  }
  expect(await signIn(email, password, "mobile")).toBeNull();
  expect(await consumeVerification(await issue("ACTIVATION", -1), "ACTIVATION")).toBe(false);
  const activation = await issue("ACTIVATION");
  expect(await consumeVerification(activation, "RESET", password)).toBe(false);
  const activate = () => consumeVerification(activation, "ACTIVATION");
  expect((await Promise.all([activate(), activate()])).sort()).toEqual([false, true]);
  expect(await signIn(email, password, "web")).toBeNull();
  const a = await signIn(email, password, "mobile");
  const b = await signIn(email, password, "mobile");
  expect(a?.user.id).toBe(userId);
  expect(b?.user.id).toBe(userId);
  const reset = await issue("RESET"),
    replacement = randomUUID();
  expect(await consumeVerification(reset, "RESET", replacement)).toBe(true);
  expect(await consumeVerification(reset, "RESET", password)).toBe(false);
  expect(await readSession(a?.token)).toBeNull();
  expect(await readSession(b?.token)).toBeNull();
  expect(await signIn(email, password, "mobile")).toBeNull();
  expect((await signIn(email, replacement, "mobile"))?.user.id).toBe(userId);
});

it("locks submitted profiles and preserves appointment details after listing and availability changes", async () => {
  for (const actor of ["pending", "first"] as const) {
    const payload = {
      businessName: "Changed",
      description: "",
      location: "",
      phone: "",
      submit: false,
    };
    expect((await editProfile(request(actor, "PATCH", payload, "profile"))).status).toBe(409);
  }
  const held = await hold("bob", editable, "16:00");
  expect(held.status).toBe(201);
  const { id } = await held.json();
  const changes = { ...listing, title: "Extended cleaning", priceTzs: 20000, durationMinutes: 90 };
  expect(
    (await editService(request("editor", "PATCH", changes, "services?id=" + editable))).status,
  ).toBe(200);
  const closed = await schedule(
    request("editor", "PUT", { weekly: [], exceptions: [] }, "availability"),
  );
  expect(closed.status).toBe(200);
  const stored = await db.booking.findUniqueOrThrow({ where: { id } });
  expect(stored).toMatchObject({
    serviceName: listing.title,
    priceTzs: listing.priceTzs,
    durationMinutes: listing.durationMinutes,
    status: "HELD",
  });
  expect((await hold("bob", editable, "09:30")).status).toBe(409);
  expect(closed.headers.get("cache-control")).toBe("no-store");
});

it("paginates concurrent searches without disclosing hidden or pending listings", async () => {
  const search = randomUUID();
  const published = Array.from({ length: 25 }, (_, i) => ({
    ...listing,
    id: randomUUID(),
    providerId: ids.get("first")!,
    title: search + " " + i,
  }));
  await db.service.createMany({
    data: [
      ...published,
      { ...listing, providerId: ids.get("first")!, title: search, published: false },
      { ...listing, providerId: ids.get("pending")!, title: search },
    ],
  });
  const pages = await Promise.all(
    [1, 2, 3].map(async (page) => {
      const response = await discover(
        request("alice", "GET", undefined, "services?search=" + search + "&page=" + page),
      );
      expect(response.status).toBe(200);
      return catalogPage.parse(await response.json());
    }),
  );
  expect(pages.map((p) => p.services.length)).toEqual([12, 12, 1]);
  expect(pages.map((p) => p.hasNext)).toEqual([true, true, false]);
  expect(pages.flatMap((p) => p.services.map((s) => s.id)).sort()).toEqual(
    published.map((s) => s.id).sort(),
  );
});
