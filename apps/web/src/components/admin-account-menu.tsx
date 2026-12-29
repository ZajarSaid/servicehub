"use client";

import { ChevronDown, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { AdminLogout } from "./admin-logout";

export function AdminAccountMenu({ email }: { email: string }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const details = menu.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);

  return (
    <details
      ref={menu}
      className="relative min-w-0"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menu.current?.open) return;
        menu.current.open = false;
        trigger.current?.focus();
      }}
    >
      <summary
        ref={trigger}
        aria-label="Admin account"
        aria-description={email}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary-dark hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark [&::-webkit-details-marker]:hidden"
      >
        <UserRound aria-hidden size={18} className="hidden shrink-0 sm:block" />
        <span dir="ltr" className="max-w-80 truncate">
          {email}
        </span>
        <ChevronDown aria-hidden size={16} className="shrink-0" />
      </summary>
      <ul className="absolute end-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-1 rounded-xl border border-border bg-card p-2 shadow-lg">
        <li className="border-b border-border px-3 py-2 text-sm font-medium wrap-anywhere">
          <bdi dir="ltr">{email}</bdi>
        </li>
        <li>
          <Link
            href="/admin/settings"
            onClick={() => {
              if (menu.current) menu.current.open = false;
            }}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
          >
            <Settings aria-hidden size={16} />
            Settings
          </Link>
        </li>
        <li>
          <AdminLogout />
        </li>
      </ul>
    </details>
  );
}
