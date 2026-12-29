import { requireAdmin } from "@/server/auth/admin";
import { AdminAccountMenu } from "@/components/admin-account-menu";
import { AdminNavigation } from "@/components/admin-navigation";
import { Shield } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="dotted-canvas flex h-dvh flex-col overflow-hidden">
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-20 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3 focus:text-primary"
      >
        Skip to content
      </a>
      <header className="relative z-10 flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2 sm:px-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
        >
          <span className="grid size-10 place-items-center rounded-xl border border-border bg-card text-primary">
            <Shield aria-hidden size={20} />
          </span>
          <span>
            <span className="block font-semibold">ServiceHub</span>
            <span className="block text-xs text-muted-foreground">Administration</span>
          </span>
        </Link>
        <AdminAccountMenu email={admin.email} />
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="border-b border-border bg-surface px-4 py-1 sm:px-6 max-h-[35dvh] shrink-0 overflow-y-auto overscroll-contain lg:max-h-none lg:border-e lg:border-b-0 lg:px-5">
          <AdminNavigation />
        </aside>
        {children}
      </div>
    </div>
  );
}
