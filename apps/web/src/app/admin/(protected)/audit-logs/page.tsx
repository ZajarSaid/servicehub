import Link from "next/link";
import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { expireBookings } from "@/server/booking";
import { profileStatusLabel } from "@servicehub/shared/profile";
import {
  Heading,
  Pages,
  param,
  paging,
  panel,
  date,
  muted,
  BookingStatus,
  link,
  type Search,
} from "../management";

export default async function History({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const providers = param(params.view) === "providers";
  const actions = param(params.view) === "actions";
  const view = actions ? "actions" : providers ? "providers" : "bookings";
  const { page, skip, take } = paging(params.page);
  const db = getDb();
  if (view === "bookings") await db.$transaction((tx) => expireBookings(tx, {}, new Date()));
  const rows = actions
    ? (
        await db.adminAudit.findMany({
          include: { actor: { select: { name: true } }, target: { select: { name: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip,
          take,
        })
      ).map((row) => ({
        id: row.id,
        title:
          row.target.name +
          " (" +
          row.targetId +
          ")" +
          (row.profileVersion === null ? "" : " · Profile version " + row.profileVersion),
        action: {
          APPROVED: "Application approved",
          REJECTED: "Changes requested",
          DEACTIVATED: "Account deactivated",
          REACTIVATED: "Account reactivated",
        }[row.action],
        at: row.createdAt,
        actor: row.actor ? row.actor.name + " (" + row.actorId + ")" : "Unknown reviewer",
        reason: row.reason,
        href: "/admin/users?q=" + encodeURIComponent(row.targetId),
      }))
    : providers
      ? (
          await db.providerProfile.findMany({
            where: { reviewedAt: { not: null }, status: { in: ["APPROVED", "REJECTED"] } },
            select: {
              userId: true,
              businessName: true,
              status: true,
              reviewedAt: true,
              reviewedBy: { select: { name: true } },
              reviewReason: true,
            },
            orderBy: [{ reviewedAt: "desc" }, { userId: "desc" }],
            skip,
            take,
          })
        ).map((row) => ({
          id: row.userId,
          title: row.businessName,
          action: profileStatusLabel[row.status],
          at: row.reviewedAt!,
          actor: row.reviewedBy?.name ?? "Unknown reviewer",
          reason: row.reviewReason,
          href: "/admin/providers?view=history",
        }))
      : (
          await db.bookingStatusHistory.findMany({
            select: {
              id: true,
              status: true,
              createdAt: true,
              actor: { select: { role: true } },
              booking: {
                select: {
                  id: true,
                  serviceName: true,
                  provider: { select: { businessName: true } },
                },
              },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip,
            take,
          })
        ).map((row) => ({
          id: row.id,
          title: row.booking.serviceName + " · " + row.booking.provider.businessName,
          action: <BookingStatus status={row.status} />,
          at: row.createdAt,
          actor: row.actor?.role.toLowerCase() ?? "System",
          reason: null,
          href: "/admin/bookings?q=" + encodeURIComponent(row.booking.id),
        }));
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Audit logs">
        Booking history, provider decisions and account access changes. Times are in Dar es Salaam.
      </Heading>
      <nav aria-label="History type" className="flex flex-wrap gap-4">
        {Object.entries({
          bookings: "Booking history",
          providers: "Provider decisions",
          actions: "Admin actions",
        }).map(([key, title]) => (
          <Link
            key={title}
            className={
              link + " aria-[current=page]:text-foreground aria-[current=page]:no-underline"
            }
            aria-current={view === key ? "page" : undefined}
            href={"/admin/audit-logs?view=" + key}
          >
            {title}
          </Link>
        ))}
      </nav>
      {providers && (
        <p className={muted}>
          This view shows the latest review for each application. Admin actions keeps past decisions
          after resubmission.
        </p>
      )}
      <div className="grid gap-3">
        {rows.slice(0, 15).map((row) => (
          <article className={panel + " wrap-anywhere"} key={row.id}>
            <p className={muted}>
              {date.format(row.at)} · {row.actor}
            </p>
            <h2 className="font-semibold">
              {row.action} · {row.title}
            </h2>
            {row.reason && <p className="mt-2">{row.reason}</p>}
            <Link className={link} href={row.href}>
              {actions ? "View account" : providers ? "Reviewed applications" : "View booking"}
            </Link>
          </article>
        ))}
      </div>
      <Pages path="/admin/audit-logs" page={page} filters={{ view }} length={rows.length} />
    </section>
  );
}
