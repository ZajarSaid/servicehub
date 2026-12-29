import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { visibleService } from "@/server/booking";
import { categoryLabels } from "@servicehub/shared/catalog";
import Link from "next/link";
import { Heading, panel, link, muted } from "../management";
export default async function Categories() {
  await requireAdmin();
  const db = getDb();
  const [all, visible] = await Promise.all([
    db.service.groupBy({ by: ["category"], _count: true }),
    db.service.groupBy({ by: ["category"], where: visibleService, _count: true }),
  ]);
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Categories">
        These fixed categories are shared by customers and providers.
      </Heading>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(categoryLabels).map(([key, name]) => (
          <article key={key} className={panel}>
            <h2 className="text-lg font-semibold">{name}</h2>
            <p className={muted}>
              {visible.find((row) => row.category === key)?._count ?? 0} visible ·{" "}
              {all.find((row) => row.category === key)?._count ?? 0} total
            </p>
            <Link className={link} href={"/admin/services?category=" + key}>
              View services<span className="sr-only"> in {name}</span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
