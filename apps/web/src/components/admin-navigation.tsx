"use client";

import {
  CalendarDays,
  BriefcaseBusiness,
  Star,
  FileClock,
  LayoutDashboard,
  ListTree,
  ShieldCheck,
  Users,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  ["Overview", "/admin", LayoutDashboard],
  ["Users", "/admin/users", Users],
  ["Providers", "/admin/providers", ShieldCheck],
  ["Categories", "/admin/categories", ListTree],
  ["Bookings", "/admin/bookings", CalendarDays],
  ["Services", "/admin/services", BriefcaseBusiness],
  ["Reviews", "/admin/reviews", Star],
  ["Reports", "/admin/reports", ChartNoAxesColumnIncreasing],
  ["Audit logs", "/admin/audit-logs", FileClock],
] as const;

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Administration"
      className="mt-5 mb-5 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1"
    >
      {sections.map(([label, href, Icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-primary/10 hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary-foreground"
        >
          <Icon aria-hidden size={18} className="shrink-0" />
          <span className="min-w-0 break-words">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
