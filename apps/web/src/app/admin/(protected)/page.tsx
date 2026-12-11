import { requireAdmin } from "@/server/auth/admin";
import { ArrowUpRight, ClipboardCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ConnectionCheck } from "./connection-check";

export default async function AdminHome() {
  await requireAdmin();
  return (
    <div className="admin-enter space-y-7">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 to-emerald-700 p-6 text-white sm:p-10">
        <ShieldCheck
          aria-hidden
          className="pointer-events-none absolute end-5 top-1/2 -z-10 hidden size-48 -translate-y-1/2 text-white/10 sm:block"
          strokeWidth={1}
        />
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Dashboard</h1>
        <p className="mt-3 max-w-md leading-relaxed text-emerald-100">
          Review provider applications and check whether the ServiceHub API is reachable.
        </p>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="flex flex-col items-start rounded-2xl bg-card p-6 shadow-sm ring-1 ring-slate-950/5">
          <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <ClipboardCheck aria-hidden size={22} />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">Provider applications</h2>
          <p className="mb-5 mt-1 text-sm leading-relaxed text-muted-foreground">
            Review new applications or revisit previous decisions.
          </p>
          <Link
            href="/admin/providers"
            className="admin-action mt-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Review applications <ArrowUpRight aria-hidden size={16} />
          </Link>
        </section>
        <ConnectionCheck />
      </div>
    </div>
  );
}
