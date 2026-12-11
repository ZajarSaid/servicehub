import { requireAdmin } from "@/server/auth/admin";
import { AdminLogout } from "@/components/admin-logout";
import { AdminNavigation } from "@/components/admin-navigation";
import { Shield } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="admin-theme min-h-dvh bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="bg-emerald-950 px-4 py-5 text-white sm:px-6 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:self-start lg:overflow-y-auto lg:px-5 lg:py-7">
        <Link
          href="/admin"
          className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-amber-200"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-amber-200 text-emerald-950">
            <Shield aria-hidden size={20} />
          </span>
          <span>
            <span className="block font-semibold">ServiceHub</span>
            <span className="block text-xs text-emerald-100">Administration</span>
          </span>
        </Link>
        <AdminNavigation />
        <div className="mt-5 border-t border-white/15 pt-4 lg:mt-10">
          <p className="text-sm font-medium break-words">{admin.name}</p>
          <AdminLogout />
        </div>
      </aside>
      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-10 lg:py-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
