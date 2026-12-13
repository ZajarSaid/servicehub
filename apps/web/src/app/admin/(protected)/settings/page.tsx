import { requireAdmin } from "@/server/auth/admin";
import Link from "next/link";

export default async function AdminSettings() {
  const admin = await requireAdmin();

  return (
    <section className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Admin account</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="font-semibold">Name</dt>
            <dd className="mt-1 break-words text-muted-foreground">{admin.name}</dd>
          </div>
          <div className="min-w-0">
            <dt className="font-semibold">Email address</dt>
            <dd className="mt-1 break-words text-muted-foreground">{admin.email}</dd>
          </div>
        </dl>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
        >
          Request a password reset
        </Link>
      </section>
    </section>
  );
}
