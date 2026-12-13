import { requireAdmin } from "@/server/auth/admin";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { ConnectionCheck } from "./connection-check";

export default async function AdminHome() {
  const admin = await requireAdmin();
  return (
    <div className="admin-enter space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="break-words text-sm leading-relaxed text-muted-foreground">
          Welcome back, {admin.name}.
        </p>
      </header>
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
