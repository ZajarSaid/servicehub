"use client";

import {
  CalendarDays,
  CreditCard,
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
  ["Payments", "/admin/payments", CreditCard],
  ["Reports", "/admin/reports", ChartNoAxesColumnIncreasing],
  ["Audit logs", "/admin/audit-logs", FileClock],
] as const;

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Administration"
      className="mt-6 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1"
    >
      {sections.map(([label, href, Icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-emerald-100 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-200 aria-[current=page]:bg-amber-200 aria-[current=page]:text-emerald-950"
        >
          <Icon aria-hidden size={18} className="shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
