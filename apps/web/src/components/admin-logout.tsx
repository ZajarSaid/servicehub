"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function AdminLogout() {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    setError(false);
    try {
      const response = await fetch("/api/v1/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ServiceHub-Client": "web" },
      });
      if (!response.ok) throw new Error();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => void logout()}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-3 text-sm font-semibold text-emerald-100 transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-200 disabled:opacity-60"
      >
        <LogOut aria-hidden size={16} />
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-200">
          Unable to sign out. Try again.
        </p>
      )}
    </div>
  );
}
