import { requireAdmin } from "@/server/auth/admin";
import { notFound } from "next/navigation";

const titles = new Map([
  ["users", "Users"],
  ["categories", "Categories"],
  ["bookings", "Bookings"],
  ["payments", "Payments"],
  ["reports", "Reports"],
  ["audit-logs", "Audit logs"],
]);

export default async function AdminSection({ params }: { params: Promise<{ section: string }> }) {
  await requireAdmin();
  const { section } = await params;
  const title = titles.get(section);
  if (!title) {
    notFound();
  }

  return (
    <section className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="rounded-2xl border border-border bg-card p-5 leading-relaxed text-muted-foreground shadow-sm sm:p-6">
        This area becomes available when its management features are implemented.
      </p>
    </section>
  );
}
