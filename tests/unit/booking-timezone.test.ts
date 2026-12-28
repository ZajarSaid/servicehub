import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Set BOOKING_TEST_DATABASE_URL to a disposable PostgreSQL instance with a
// non-UTC default timezone. This check needs no tables or migrations.
it.runIf(process.env.BOOKING_TEST_DATABASE_URL)(
  "preserves booking instants when PostgreSQL interprets Prisma timestamps",
  async () => {
    vi.stubEnv("DATABASE_URL", process.env.BOOKING_TEST_DATABASE_URL);
    try {
      const { getDb } = await import("../../apps/web/src/server/db");
      const db = getDb();
      try {
        const start = new Date("2026-12-21T06:00:00.000Z");
        const [row] = await db.$queryRaw<
          { matches: boolean }[]
        >`SELECT ${start}::timestamp::timestamptz = TIMESTAMPTZ '2026-12-21 09:00:00+03' AS matches`;
        expect(row.matches).toBe(true);
      } finally {
        await db.$disconnect();
      }
    } finally {
      vi.unstubAllEnvs();
    }
  },
);
