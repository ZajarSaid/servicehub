"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function AdminLogout() {
  const dialog = useRef<HTMLDialogElement>(null);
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
    <div>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() => dialog.current?.showModal()}
        className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-start text-sm font-semibold text-primary transition-colors duration-150 enabled:hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark disabled:opacity-60"
      >
        <LogOut aria-hidden size={16} />
        {pending ? "Signing out…" : "Sign out"}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="logout-title"
        onKeyDown={(event) => event.stopPropagation()}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm overscroll-contain rounded-2xl bg-surface p-6 text-primary-dark shadow-xl backdrop:bg-black/40"
      >
        <h2 id="logout-title" className="text-lg font-semibold">
          Sign out of ServiceHub?
        </h2>
        <p className="mt-2 text-sm">You’ll need to sign in again to access the admin dashboard.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2 text-sm font-semibold">
          <button
            type="button"
            className="min-h-11 rounded-lg border border-border px-4"
            onClick={() => dialog.current?.close()}
          >
            Stay signed in
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg bg-primary-dark px-4 text-white"
            onClick={() => {
              dialog.current?.close();
              void logout();
            }}
          >
            Sign out
          </button>
        </div>
      </dialog>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error-ink">
          Unable to sign out. Try again.
        </p>
      )}
    </div>
  );
}
