import { profileStatusLabel } from "@servicehub/shared/profile";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { reviewProvider } from "./actions";

const notices = new Map([
  ["saved", "Application reviewed."],
  ["approved", "Provider approved. The approval email was submitted for delivery."],
  ["email-failed", "Provider approved. The approval email could not be submitted for delivery."],
  ["stale", "This application has already changed. Review the latest status below."],
  ["invalid", "Enter a reason of 3 to 500 characters when requesting changes."],
]);

export default async function ProvidersPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; page?: string; view?: string }>;
}) {
  await requireAdmin();
  const { notice, page, view } = await searchParams;
  const history = view === "history";
  const current = Math.min(10000, Math.max(1, Number.parseInt(page ?? "1", 10) || 1));
  const rows = await getDb().providerProfile.findMany({
    where: history ? { status: { in: ["APPROVED", "REJECTED"] } } : { status: "PENDING" },
    orderBy: [{ submittedAt: history ? "desc" : "asc" }, { userId: "asc" }],
    skip: (current - 1) * 20,
    take: 21,
    include: { user: { select: { email: true, name: true } } },
  });
  const href = (n: number) =>
    "/admin/providers?view=" + (history ? "history" : "pending") + "&page=" + n;

  return (
    <section className="admin-enter max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">Provider applications</h1>
        <p className="mt-2 text-slate-600">
          Review business details before granting provider approval.
        </p>
      </header>
      <nav aria-label="Application status" className="flex flex-wrap gap-3">
        <Link
          href="/admin/providers"
          aria-current={history ? undefined : "page"}
          className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold aria-[current=page]:border-emerald-600 aria-[current=page]:bg-emerald-50"
        >
          In review
        </Link>
        <Link
          href="/admin/providers?view=history"
          aria-current={history ? "page" : undefined}
          className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold aria-[current=page]:border-emerald-600 aria-[current=page]:bg-emerald-50"
        >
          Reviewed
        </Link>
      </nav>
      {notice && notices.has(notice) && (
        <p
          role="status"
          className={
            notice === "email-failed"
              ? "rounded-xl bg-amber-100 p-4 text-amber-950"
              : "rounded-xl bg-emerald-50 p-4 text-emerald-950"
          }
        >
          {notices.get(notice)}
        </p>
      )}
      {!rows.length && (
        <div className="rounded-2xl bg-card p-8 text-slate-700 shadow-sm ring-1 ring-slate-950/5">
          <ClipboardCheck aria-hidden size={24} className="mb-3 text-emerald-700" />
          {history
            ? "No reviewed applications on this page."
            : "No applications waiting for review."}
        </div>
      )}
      {rows.slice(0, 20).map((row) => (
        <article
          key={row.userId}
          className="min-w-0 space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold text-slate-950">
                {row.businessName}
              </h2>
              <p className="mt-1 break-words text-sm text-slate-600">
                {row.user.name} · {row.user.email}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-900">
              {profileStatusLabel[row.status]}
            </span>
          </header>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Service area</dt>
              <dd className="break-words text-slate-700">{row.location}</dd>
            </div>
            <div>
              <dt className="font-semibold">Business phone</dt>
              <dd className="break-words text-slate-700">{row.phone}</dd>
            </div>
          </dl>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-700">
            {row.description}
          </p>
          {row.imageUrl && (
            <a
              href={row.imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center text-sm font-semibold text-emerald-700 underline"
            >
              Open business photo in a new tab
            </a>
          )}
          {row.reviewReason && (
            <p className="break-words rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
              {row.reviewReason}
            </p>
          )}
          {row.status === "PENDING" && (
            <form
              action={reviewProvider.bind(null, row.userId, row.version)}
              className="space-y-4 border-t border-slate-200 pt-5"
            >
              <label className="block text-sm font-semibold">
                Reason for requesting changes
                <textarea
                  name="reason"
                  maxLength={500}
                  rows={2}
                  className="mt-2 block w-full rounded-xl border border-slate-500 px-3 py-2 focus-visible:outline-2 focus-visible:outline-emerald-700"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  name="decision"
                  value="APPROVED"
                  className="admin-action min-h-12 rounded-xl bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800"
                >
                  Approve
                </button>
                <button
                  type="submit"
                  name="decision"
                  value="REJECTED"
                  className="admin-action min-h-12 rounded-xl border border-slate-500 px-4 font-semibold hover:bg-slate-50"
                >
                  Request changes
                </button>
              </div>
            </form>
          )}
        </article>
      ))}
      {(current > 1 || rows.length > 20) && (
        <div className="flex flex-wrap gap-4 text-sm font-semibold text-emerald-700">
          {current > 1 && (
            <Link className="inline-flex min-h-12 items-center underline" href={href(current - 1)}>
              Previous page
            </Link>
          )}
          {rows.length > 20 && (
            <Link className="inline-flex min-h-12 items-center underline" href={href(current + 1)}>
              Next page
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
