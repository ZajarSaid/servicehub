import {
  Users,
  CalendarDays,
  Star,
  BriefcaseBusiness,
  FileClock,
  SearchX,
  ClipboardCheck,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}
export function paging(value: string | string[] | undefined) {
  const page = Math.min(10000, Math.max(1, parseInt(param(value), 10) || 1));
  return { page, skip: (page - 1) * 15, take: 16 };
}
export const date = new Intl.DateTimeFormat("en-TZ", {
  timeZone: "Africa/Dar_es_Salaam",
  dateStyle: "medium",
  timeStyle: "short",
});
export const number = new Intl.NumberFormat("en-TZ");
export const panel =
  "min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm wrap-anywhere sm:p-6";
export const field =
  "min-h-12 min-w-0 w-full rounded-xl border border-muted-foreground/70 bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark";
export const link =
  "inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2";
export const muted = "text-sm leading-relaxed text-muted-foreground";
export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className={muted}>{children}</p>
    </header>
  );
}
export function Badge({ children, positive = false }: { children: ReactNode; positive?: boolean }) {
  return (
    <span
      className={
        "inline-flex items-center self-start rounded-lg px-3 py-1 text-sm font-semibold " +
        (positive ? "bg-success-subtle text-success-ink" : "bg-surface text-muted-foreground")
      }
    >
      {children}
    </span>
  );
}
type Options = Record<string, string>;
export function Filters({
  path,
  q,
  label,
  filters = [],
}: {
  path: string;
  q?: string;
  label?: string;
  filters?: { name: string; title: string; value: string; options: Options }[];
}) {
  return (
    <form action={path} className="flex flex-wrap items-end gap-3">
      {label && (
        <label className="grid min-w-0 flex-[2_1_15rem] gap-2 text-sm font-medium">
          {label}
          <input className={field} name="q" type="search" defaultValue={q} maxLength={100} />
        </label>
      )}
      {filters.map((f) => (
        <label key={f.name} className="grid min-w-0 flex-[1_1_10rem] gap-2 text-sm font-medium">
          {f.title}
          <select name={f.name} defaultValue={f.value} className={field}>
            <option value="">All</option>
            {Object.entries(f.options).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ))}
      <Button type="submit">Apply filters</Button>
      <Link className={link} href={path}>
        Reset
      </Link>
    </form>
  );
}

const emptyViews = {
  "/admin/users": [
    Users,
    "No users yet",
    "Customer and provider accounts appear here after registration.",
  ],
  "/admin/services": [
    BriefcaseBusiness,
    "No services yet",
    "Listings appear here when approved providers add services.",
  ],
  "/admin/reviews": [
    Star,
    "No reviews yet",
    "Customer ratings appear here after completed bookings.",
  ],
  "/admin/bookings": [
    CalendarDays,
    "No bookings yet",
    "Bookings appear here when customers hold a time slot.",
  ],
  "/admin/audit-logs": [
    FileClock,
    "No booking activity yet",
    "Booking status changes will appear here.",
  ],
} as const;
export function EmptyRecords({
  icon: Icon = ClipboardCheck,
  title,
  description,
  href,
  action,
  inline = false,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  href?: string;
  action?: string;
  inline?: boolean;
}) {
  return (
    <div className={(inline ? "pt-6" : panel) + " flex flex-col items-center gap-2 text-center"}>
      <Icon aria-hidden className="text-primary" size={26} />
      <p className="font-semibold">{title}</p>
      <p className={muted}>{description}</p>
      {href && (
        <Link className={link} href={href}>
          {action}
        </Link>
      )}
    </div>
  );
}
export function Pages({
  path,
  page,
  length,
  filters,
}: {
  path: keyof typeof emptyViews;
  page: number;
  length: number;
  filters: Record<string, string>;
}) {
  const [icon, title, description] = emptyViews[path];
  const filtered = Object.entries(filters).some(([key, value]) => key !== "view" && value);
  const url = (n: number) => path + "?" + new URLSearchParams({ ...filters, page: String(n) });
  return (
    <>
      {!length &&
        (page > 1 ? (
          <EmptyRecords
            icon={icon}
            title="No records on this page"
            description="Earlier pages may still have records."
            href={url(1)}
            action="Go to first page"
          />
        ) : filtered ? (
          <EmptyRecords
            icon={SearchX}
            title="No matching records"
            description={
              filters.q
                ? "Try a different search term or clear your filters."
                : "Try another filter combination."
            }
            href={path}
            action="Clear filters"
          />
        ) : filters.view === "actions" ? (
          <EmptyRecords
            icon={FileClock}
            title="No admin actions yet"
            description="Account access changes and provider reviews will appear here."
          />
        ) : filters.view === "providers" ? (
          <EmptyRecords
            icon={FileClock}
            title="No provider decisions yet"
            description="Decisions appear here after an administrator reviews an application."
          />
        ) : (
          <EmptyRecords icon={icon} title={title} description={description} />
        ))}
      {(page > 1 || length > 15) && (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          {page > 1 && (
            <Link href={url(page - 1)} className={link}>
              Previous
            </Link>
          )}
          <span>Page {page}</span>
          {length > 15 && page < 10000 && (
            <Link href={url(page + 1)} className={link}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
export function BookingStatus({ status }: { status: keyof typeof statuses }) {
  return status === "EXPIRED" ? (
    <span className="text-error-ink">{statuses[status]}</span>
  ) : (
    statuses[status]
  );
}
export const statuses = {
  HELD: "Held",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  COMPLETED: "Completed",
};
