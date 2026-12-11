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
    <>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-muted-foreground">
        This area becomes available when its management features are implemented.
      </p>
    </>
  );
}

