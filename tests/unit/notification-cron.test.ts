import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../../apps/web/src/app/api/cron/notifications/route";

const db = vi.hoisted(() => ({ connect: vi.fn(), query: vi.fn(), end: vi.fn(), on: vi.fn() }));
vi.mock("pg", () => ({
  Client: class {
    constructor() {
      return db;
    }
  },
}));
const secret = "test-only-".repeat(4);
function call(mode = "run", token = secret) {
  return POST(
    new Request("https://example.invalid/api/cron/notifications", {
      method: "POST",
      headers: { authorization: "Bearer " + token, "X-Notification-Mode": mode },
    }),
  );
}
beforeEach(() => {
  vi.stubEnv("CRON_SECRET", secret);
  vi.stubEnv("DATABASE_URL", "postgres://example.invalid/test");
  vi.stubEnv("RESEND_API_KEY", "fake");
  vi.stubEnv("AUTH_EMAIL_FROM", "test@example.invalid");
  vi.stubEnv("NOTIFICATION_DELIVERY", "disabled");
  vi.stubGlobal("fetch", vi.fn());
  db.end.mockResolvedValue(undefined);
  db.query.mockResolvedValue({ rows: [] });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("rejects unauthorized, ambiguous and disabled runs before opening PostgreSQL", async () => {
  expect((await call("run", "X".repeat(secret.length))).status).toBe(401);
  expect((await call("")).status).toBe(400);
  expect((await call()).status).toBe(503);
  vi.stubEnv("CRON_SECRET", "");
  expect((await call()).status).toBe(503);
  expect(db.connect).not.toHaveBeenCalled();
});
it("checks tables without claiming or sending anything", async () => {
  const result = await call("check");
  expect(await result.json()).toEqual({ status: "ready", delivery: "disabled" });
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(db.query.mock.calls.map(([sql]) => sql)).toEqual([
    expect.stringMatching(/^SELECT/),
    expect.stringMatching(/^SELECT/),
  ]);
  expect(fetch).not.toHaveBeenCalled();
  expect(db.end).toHaveBeenCalledOnce();
});
it("sends a claimed email through the shared worker and returns only counts", async () => {
  vi.stubEnv("NOTIFICATION_DELIVERY", "enabled");
  db.query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [
        {
          id: "test",
          kind: "COMPLETED",
          emailVerifiedAt: new Date(),
          startsAt: new Date(),
          serviceName: "Sample",
          email: "recipient@example.invalid",
        },
      ],
    });
  vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 200 }));
  const result = await call();
  expect(await result.json()).toEqual({ status: "complete", processed: 1, retrying: 0, failed: 0 });
  expect(fetch).toHaveBeenCalledOnce();
  expect(db.query.mock.calls[2][1][1]).toBe("sent");
  expect(db.end).toHaveBeenCalledOnce();
});
it("leaves jobs untouched after the claim deadline and closes a failed connection", async () => {
  vi.stubEnv("NOTIFICATION_DELIVERY", "enabled");
  const now = Date.now();
  const clock = vi
    .spyOn(Date, "now")
    .mockReturnValueOnce(now)
    .mockReturnValue(now + 30000);
  try {
    expect((await call()).status).toBe(200);
    expect(db.query).toHaveBeenCalledTimes(1);
  } finally {
    clock.mockRestore();
  }
  db.connect.mockRejectedValueOnce(new Error("private details"));
  const res = await call();
  expect(res.status).toBe(503);
  expect(await res.text()).not.toContain("private details");
  expect(db.end).toHaveBeenCalledTimes(2);
});
