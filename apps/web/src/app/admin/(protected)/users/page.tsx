import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { roleSchema } from "@servicehub/shared/auth";
import {
  Badge,
  Heading,
  Filters,
  Pages,
  param,
  paging,
  panel,
  muted,
  date,
  type Search,
} from "../management";
import { AccountControl } from "./account-control";
export default async function Users({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const q = param(params.q);
  const role = roleSchema.safeParse(param(params.role)).data;
  const state = param(params.state);
  const { page, skip, take } = paging(params.page);
  const match = { contains: q, mode: "insensitive" as const };
  const rows = await getDb().user.findMany({
    where: {
      role: role === "CUSTOMER" || role === "PROVIDER" ? role : { not: "ADMIN" },
      ...(state === "enabled"
        ? { deactivatedAt: null }
        : state === "disabled"
          ? { deactivatedAt: { not: null } }
          : {}),
      ...(q && {
        OR: [
          { id: q },
          { name: match },
          { email: match },
          { providerProfile: { businessName: match } },
        ],
      }),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      deactivatedAt: true,
      emailVerifiedAt: true,
      providerProfile: { select: { businessName: true } },
    },
  });
  return (
    <section className="admin-enter space-y-6">
      <Heading title="Users">
        Manage access for customers and providers. Roles are fixed and administrator accounts are
        protected.
      </Heading>
      <Filters
        path="/admin/users"
        q={q}
        label="Name, email or business"
        filters={[
          {
            name: "role",
            title: "Role",
            options: { CUSTOMER: "Customer", PROVIDER: "Provider" },
            value: role ?? "",
          },
          {
            name: "state",
            title: "Access",
            options: { enabled: "Enabled", disabled: "Deactivated" },
            value: state,
          },
        ]}
      />
      <div className="grid gap-4">
        {rows.slice(0, 15).map((row) => (
          <article className={panel} key={row.id}>
            <div className="flex flex-wrap justify-between gap-3">
              <h2 className="font-semibold text-lg">{row.name}</h2>
              <Badge positive={!row.deactivatedAt}>
                {row.deactivatedAt ? "Deactivated" : "Enabled"}
              </Badge>
            </div>
            <p>{row.email}</p>
            <p className={muted}>
              {row.role === "CUSTOMER" ? "Customer" : "Provider"}
              {row.providerProfile?.businessName && " · " + row.providerProfile.businessName} ·{" "}
              {row.emailVerifiedAt ? "Email verified" : "Email unverified"}
            </p>
            <p className={muted}>Joined {date.format(row.createdAt)} EAT</p>
            <AccountControl userId={row.id} name={row.name} disabled={!!row.deactivatedAt} />
          </article>
        ))}
      </div>
      <Pages
        path="/admin/users"
        page={page}
        filters={{ q, state, role: role ?? "" }}
        length={rows.length}
      />
    </section>
  );
}
