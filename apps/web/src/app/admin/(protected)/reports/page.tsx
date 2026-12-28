import Link from "next/link";
import { getDb } from "@/server/db";
import { requireAdmin } from "@/server/auth/admin";
import { expireBookings, localDate } from "@/server/booking";
import { CalendarDays } from "lucide-react";
import {
  EmptyRecords,
  Heading,
  panel,
  param,
  number,
  muted,
  BookingStatus,
  statuses,
  type Search,
} from "../management";
export default async function Reports({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const value = param((await searchParams).days);
  const days = value === "7" ? 7 : value === "90" ? 90 : 30;
  const now = new Date();
  const start = new Date(Date.parse(localDate(now) + "T00:00:00+03:00") - (days - 1) * 86400000);
  const createdAt = { gte: start, lte: now };
  const db = getDb();
  await db.$transaction((tx) => expireBookings(tx, {}, now));
  const [groups, users, reviews] = await Promise.all([
    db.booking.groupBy({
      by: ["status"],
      where: { createdAt },
      _count: true,
      _sum: { priceTzs: true },
    }),
    db.user.count({ where: { createdAt, role: { not: "ADMIN" } } }),
    db.review.aggregate({ where: { createdAt }, _count: true, _avg: { stars: true } }),
  ]);
  const total = groups.reduce((sum, g) => sum + g._count, 0);
  const completed = groups.find((g) => g.status === "COMPLETED");
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Reports">
        Activity since {localDate(start)}, including today in Dar es Salaam.
      </Heading>
      <nav aria-label="Reporting period" className="flex flex-wrap gap-2">
        {[7, 30, 90].map((n) => (
          <Link
            key={n}
            href={"/admin/reports?days=" + n}
            aria-current={days === n ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-primary hover:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
          >
            {n} days
          </Link>
        ))}
      </nav>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["New accounts", number.format(users)],
          ["Bookings created", number.format(total)],
          ["Reviews posted", number.format(reviews._count)],
          [
            "Average rating",
            reviews._avg.stars ? reviews._avg.stars.toFixed(1) + " / 5" : "No ratings",
          ],
        ].map(([label, count]) => (
          <div key={label} className={panel}>
            <dt className={muted}>{label}</dt>
            <dd className="mt-2 text-2xl font-bold tabular-nums text-primary">{count}</dd>
          </div>
        ))}
      </dl>
      <section className={panel}>
        <h2 className="text-lg font-semibold">Booking outcomes</h2>
        <p className={muted}>Current status of bookings created during this period.</p>
        {total === 0 ? (
          <EmptyRecords
            inline
            icon={CalendarDays}
            title="No bookings in this period"
            description="Choose another reporting period to check for bookings."
          />
        ) : (
          <dl className="mt-6 grid gap-5">
            {Object.entries(statuses).map(([status]) => {
              const count = groups.find((g) => g.status === status)?._count ?? 0;
              return (
                <div key={status} className="grid grid-cols-[1fr_auto] gap-2 text-sm">
                  <dt>
                    <BookingStatus status={status as keyof typeof statuses} />
                  </dt>
                  <dd className="font-semibold tabular-nums">
                    {number.format(count)} · {Math.round((count * 100) / total)}%
                  </dd>
                  <div aria-hidden className="col-span-2 h-2 rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: (count * 100) / total + "%" }}
                    />
                  </div>
                </div>
              );
            })}
          </dl>
        )}
        <p className="mt-6 font-semibold">
          Completed booking value · TZS {number.format(completed?._sum.priceTzs ?? 0)}
        </p>
        <p className={muted}>
          Based on the price saved at booking. No payment collection is recorded.
        </p>
      </section>
    </section>
  );
}
