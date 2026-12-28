import { profileStatusLabel } from "@servicehub/shared/profile";
import Link from "next/link";
import { EmptyRecords } from "../management";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { reviewProvider } from "./actions";

const statusTones = {
  DRAFT: "bg-surface text-muted-foreground",
  PENDING: "bg-warning-subtle text-warning-ink",
  APPROVED: "bg-success-subtle text-success-ink",
  REJECTED: "bg-warning-subtle text-warning-ink",
};

const filterClass =
  "inline-flex min-h-12 items-center rounded-xl border border-primary/60 bg-card px-4 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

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
  const noticeTone =
    notice === "invalid"
      ? "bg-error-subtle text-error-ink"
      : notice === "stale" || notice === "email-failed"
        ? "bg-warning-subtle text-warning-ink"
        : "bg-success-subtle text-success-ink";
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
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Provider applications</h1>
        <p className="mt-2 text-muted-foreground">
          Review business details before granting provider approval.
        </p>
      </header>
      <nav aria-label="Application status" className="flex flex-wrap gap-3">
        <Link
          href="/admin/providers"
          aria-current={history ? undefined : "page"}
          className={filterClass}
        >
          In review
        </Link>
        <Link
          href="/admin/providers?view=history"
          aria-current={history ? "page" : undefined}
          className={filterClass}
        >
          Reviewed
        </Link>
      </nav>
      {notice && notices.has(notice) && (
        <p role="status" className={`rounded-xl p-4 ${noticeTone}`}>
          {notices.get(notice)}
        </p>
      )}
      {!rows.length && (
        <EmptyRecords
          title={
            current > 1
              ? "No applications on this page"
              : history
                ? "No reviewed applications yet"
                : "No applications waiting for review"
          }
          description={
            current > 1
              ? "Check earlier pages for applications."
              : history
                ? "Approved and returned applications will appear here."
                : "New submissions will appear here when providers apply."
          }
          href={
            current > 1
              ? "/admin/providers?view=" + (history ? "history" : "pending")
              : history
                ? "/admin/providers"
                : "/admin/providers?view=history"
          }
          action={
            current > 1
              ? "Go to first page"
              : history
                ? "View pending applications"
                : "View review history"
          }
        />
      )}
      {rows.slice(0, 20).map((row) => (
        <article
          key={row.userId}
          className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold text-foreground">
                {row.businessName}
              </h2>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {row.user.name} · {row.user.email}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${statusTones[row.status]}`}
            >
              {profileStatusLabel[row.status]}
            </span>
          </header>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Service area</dt>
              <dd className="break-words text-muted-foreground">{row.location}</dd>
            </div>
            <div>
              <dt className="font-semibold">Business phone</dt>
              <dd className="break-words text-muted-foreground">{row.phone}</dd>
            </div>
          </dl>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {row.description}
          </p>
          {row.imageUrl && (
            <a
              href={row.imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center text-sm font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
            >
              Open business photo in a new tab
            </a>
          )}
          {row.reviewReason && (
            <p className="break-words rounded-xl bg-warning-subtle p-3 text-sm text-warning-ink">
              {row.reviewReason}
            </p>
          )}
          {row.status === "PENDING" && (
            <form
              action={reviewProvider.bind(null, row.userId, row.version)}
              className="space-y-4 border-t border-border pt-5"
            >
              <label className="block text-sm font-semibold">
                Reason for requesting changes
                <textarea
                  name="reason"
                  maxLength={500}
                  rows={2}
                  className="mt-2 block w-full rounded-xl border border-muted-foreground/70 bg-card px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" name="decision" value="APPROVED">
                  Approve
                </Button>
                <Button
                  type="submit"
                  name="decision"
                  value="REJECTED"
                  className="border border-primary/60 bg-card text-primary enabled:hover:bg-primary/10 enabled:active:bg-primary/15"
                >
                  Request changes
                </Button>
              </div>
            </form>
          )}
        </article>
      ))}
      {(current > 1 || rows.length > 20) && (
        <nav
          aria-label="Application pages"
          className="flex flex-wrap gap-4 text-sm font-semibold text-primary"
        >
          {current > 1 && (
            <Link
              className="inline-flex min-h-12 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
              href={href(current - 1)}
            >
              Previous page
            </Link>
          )}
          {rows.length > 20 && (
            <Link
              className="inline-flex min-h-12 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
              href={href(current + 1)}
            >
              Next page
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
