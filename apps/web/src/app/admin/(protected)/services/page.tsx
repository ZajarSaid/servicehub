import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { visibleService } from "@/server/booking";
import { categoryLabels, categorySchema } from "@servicehub/shared/catalog";
import {
  Badge,
  Heading,
  Filters,
  Pages,
  param,
  paging,
  panel,
  number,
  muted,
  type Search,
} from "../management";

export default async function Services({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const q = param(params.q);
  const category = categorySchema.safeParse(param(params.category)).data;
  const state = param(params.state);
  const { page, skip, take } = paging(params.page);
  const match = { contains: q, mode: "insensitive" as const };
  const rows = await getDb().service.findMany({
    where: {
      category,
      ...(state === "visible"
        ? visibleService
        : state === "unpublished"
          ? { published: false }
          : {}),
      ...(q && { OR: [{ title: match }, { provider: { businessName: match } }] }),
    },
    skip,
    take,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      priceTzs: true,
      durationMinutes: true,
      published: true,
      provider: {
        select: {
          businessName: true,
          status: true,
          user: { select: { emailVerifiedAt: true, deactivatedAt: true, role: true } },
        },
      },
    },
  });
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Services">
        Inspect listings and check which services customers can find.
      </Heading>
      <Filters
        path="/admin/services"
        label="Service or business"
        q={q}
        filters={[
          { name: "category", title: "Category", options: categoryLabels, value: category ?? "" },
          {
            name: "state",
            title: "Visibility",
            options: { visible: "Visible", unpublished: "Unpublished" },
            value: state,
          },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {rows.slice(0, 15).map((row) => {
          const { user, status, businessName } = row.provider;
          const visible =
            row.published &&
            status === "APPROVED" &&
            user.role === "PROVIDER" &&
            !user.deactivatedAt &&
            user.emailVerifiedAt !== null;
          return (
            <article className={panel} key={row.id}>
              <Badge positive={visible}>
                {visible ? "Visible" : row.published ? "Provider unavailable" : "Unpublished"}
              </Badge>
              <h2 className="mt-3 text-lg font-semibold">{row.title}</h2>
              <p className={muted}>
                {businessName} · {categoryLabels[row.category]}
              </p>
              <p className="mt-3 font-semibold text-primary">
                TZS {number.format(row.priceTzs)} · {row.durationMinutes} min
              </p>
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-primary">
                  Description
                </summary>
                <p className={muted}>{row.description}</p>
              </details>
            </article>
          );
        })}
      </div>
      <Pages
        path="/admin/services"
        filters={{ q, state, category: category ?? "" }}
        page={page}
        length={rows.length}
      />
    </section>
  );
}
