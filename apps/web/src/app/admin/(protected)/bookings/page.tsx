import { requireAdmin } from "@/server/auth/admin";
import { expireBookings } from "@/server/booking";
import { getDb } from "@/server/db";
import { bookingStatus } from "@servicehub/shared/booking";
import {
  Badge,
  Heading,
  Filters,
  Pages,
  param,
  paging,
  panel,
  muted,
  number,
  date,
  BookingStatus,
  statuses,
  type Search,
} from "../management";

export default async function Bookings({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const q = param(params.q);
  const status = bookingStatus.safeParse(param(params.status)).data;
  const { page, skip, take } = paging(params.page);
  const match = { contains: q, mode: "insensitive" as const };
  const rows = await getDb().$transaction(async (tx) => {
    await expireBookings(tx, {}, new Date());
    return tx.booking.findMany({
      where: {
        status,
        ...(q && {
          OR: [
            { id: q },
            { serviceName: match },
            { customer: { name: match } },
            { provider: { businessName: match } },
          ],
        }),
      },
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      take,
      skip,
      select: {
        id: true,
        serviceName: true,
        status: true,
        priceTzs: true,
        startsAt: true,
        endsAt: true,
        customer: { select: { name: true } },
        provider: { select: { businessName: true } },
        history: {
          select: { status: true, createdAt: true, actor: { select: { role: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  });
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Bookings">
        Appointments by start time, latest first. Times are in Dar es Salaam.
      </Heading>
      <Filters
        path="/admin/bookings"
        q={q}
        label="Booking ID, service, customer or business"
        filters={[{ name: "status", title: "Status", options: statuses, value: status ?? "" }]}
      />
      <div className="grid gap-4">
        {rows.slice(0, 15).map((row) => (
          <article key={row.id} className={panel}>
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-lg font-semibold">{row.serviceName}</h2>
              <Badge positive={row.status === "COMPLETED" || row.status === "CONFIRMED"}>
                <BookingStatus status={row.status} />
              </Badge>
            </div>
            <p className="mt-2">
              {row.customer.name} · {row.provider.businessName}
            </p>
            <p className={muted}>
              {date.format(row.startsAt)} – {date.format(row.endsAt)} · TZS{" "}
              {number.format(row.priceTzs)}
            </p>
            <details className="mt-1">
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-primary">
                Booking history
              </summary>
              <p className={muted}>ID {row.id}</p>
              <ol className="mt-2 grid gap-2 text-sm">
                {row.history.map((event, i) => (
                  <li key={i}>
                    {date.format(event.createdAt)} · <BookingStatus status={event.status} /> ·{" "}
                    {event.actor?.role.toLowerCase() ?? "System"}
                  </li>
                ))}
              </ol>
            </details>
          </article>
        ))}
      </div>
      <Pages
        path="/admin/bookings"
        page={page}
        length={rows.length}
        filters={{ q, status: status ?? "" }}
      />
    </section>
  );
}
