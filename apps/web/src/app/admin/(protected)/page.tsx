import { Suspense } from "react";
import { AdminSkeleton } from "./admin-skeleton";
import { requireAdmin } from "@/server/auth/admin";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { ConnectionCheck } from "./connection-check";
import { getDb } from "@/server/db";
import { visibleService } from "@/server/booking";
import { number, panel, muted } from "./management";

export default function AdminHome() {
  return (
    <Suspense fallback={<AdminSkeleton section="overview" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const admin = await requireAdmin();
  const db = getDb();
  const [accounts, pending, services, confirmed] = await Promise.all([
    db.user.count({ where: { deactivatedAt: null, role: { not: "ADMIN" } } }),
    db.providerProfile.count({ where: { status: "PENDING" } }),
    db.service.count({ where: visibleService }),
    db.booking.count({ where: { status: "CONFIRMED" } }),
  ]);
  const metrics = [
    ["Enabled accounts", accounts, "users?state=enabled"],
    ["Pending applications", pending, "providers"],
    ["Visible services", services, "services?state=visible"],
    ["Confirmed bookings", confirmed, "bookings?status=CONFIRMED"],
  ] as const;
  return (
    <div className="admin-enter space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="break-words text-sm leading-relaxed text-muted-foreground">
          Welcome back, {admin.name}.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([label, count, path]) => (
          <Link
            key={label}
            href={"/admin/" + path}
            className={panel + " hover:border-primary focus-visible:outline-primary"}
          >
            <span className={muted}>{label}</span>
            <strong className="mt-2 block text-3xl tabular-nums text-primary">
              {number.format(count)}
            </strong>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="flex flex-col items-start min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <ClipboardCheck aria-hidden size={22} />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">Provider applications</h2>
          <p className="mb-5 mt-1 text-sm leading-relaxed text-muted-foreground">
            Review new applications or revisit previous decisions.
          </p>
          <Link
            href="/admin/providers"
            className="admin-action mt-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
          >
            Review applications <ArrowUpRight aria-hidden size={16} className="shrink-0" />
          </Link>
        </section>
        <ConnectionCheck />
      </div>
    </div>
  );
}
