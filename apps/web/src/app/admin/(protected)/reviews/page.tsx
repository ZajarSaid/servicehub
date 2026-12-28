import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import {
  Heading,
  Filters,
  Pages,
  param,
  paging,
  panel,
  date,
  muted,
  type Search,
} from "../management";
export default async function Reviews({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const q = param(params.q);
  const stars = param(params.stars);
  const { page, skip, take } = paging(params.page);
  const match = { contains: q, mode: "insensitive" as const };
  const rows = await getDb().review.findMany({
    where: {
      stars: /^[1-5]$/.test(stars) ? Number(stars) : undefined,
      booking: {
        status: "COMPLETED",
        ...(q && { OR: [{ serviceName: match }, { provider: { businessName: match } }] }),
      },
    },
    skip,
    take,
    orderBy: [{ createdAt: "desc" }, { bookingId: "desc" }],
    select: {
      stars: true,
      comment: true,
      createdAt: true,
      booking: { select: { serviceName: true, provider: { select: { businessName: true } } } },
    },
  });
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Reviews">
        Feedback from completed appointments. Customer identities are omitted.
      </Heading>
      <Filters
        path="/admin/reviews"
        label="Service or business"
        q={q}
        filters={[
          {
            name: "stars",
            title: "Rating",
            options: { 1: "1 star", 2: "2 stars", 3: "3 stars", 4: "4 stars", 5: "5 stars" },
            value: stars,
          },
        ]}
      />
      <div className="grid gap-4">
        {rows.slice(0, 15).map((row, i) => (
          <article key={i} className={panel}>
            <p className="font-semibold text-primary">
              <span aria-hidden>
                {"★".repeat(row.stars)}
                {"☆".repeat(5 - row.stars)}
              </span>{" "}
              {row.stars} / 5
            </p>
            <h2 className="mt-2 text-lg font-semibold">{row.booking.serviceName}</h2>
            <p className={muted}>
              {row.booking.provider.businessName} · {date.format(row.createdAt)} EAT
            </p>
            <p className="mt-3 whitespace-pre-wrap">{row.comment || "Rating only"}</p>
          </article>
        ))}
      </div>
      <Pages path="/admin/reviews" page={page} length={rows.length} filters={{ q, stars }} />
    </section>
  );
}
