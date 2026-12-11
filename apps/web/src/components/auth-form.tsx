"use client";

import { Eye, EyeOff, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";

const copy = {
  login: ["Sign in to ServiceHub", "Access the administration dashboard.", "Sign in"],
  activate: [
    "Activate your account",
    "Confirm your email address to finish setting up ServiceHub.",
    "Activate account",
  ],
  "forgot-password": [
    "Reset your password",
    "Enter the email address on your ServiceHub account.",
    "Send reset link",
  ],
  "reset-password": [
    "Choose a new password",
    "Use at least 8 characters. You’ll sign in again after saving.",
    "Save password",
  ],
  "resend-activation": [
    "Get a new activation link",
    "Enter the email address you registered with.",
    "Send activation link",
  ],
} as const;

const subscribeToPage = () => () => {};
const browserReady = () => true;
const serverRendering = () => false;

function ResetPasswordField({ name, label }: { name: string; label: string }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={8}
          maxLength={128}
          className="min-h-12 w-full rounded-xl border border-slate-500 bg-white ps-3 pe-14 text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        />
        <button
          type="button"
          aria-controls={name}
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          className="absolute inset-y-0 end-0 grid min-w-12 place-items-center rounded-e-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({ action }: { action: keyof typeof copy }) {
  const router = useRouter();
  const ready = useSyncExternalStore(subscribeToPage, browserReady, serverRendering);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [title, description, label] = copy[action];
  const login = action === "login";
  const email = login || action === "forgot-password" || action === "resend-activation";
  const resetPassword = action === "reset-password";

  const token =
    ready && !email ? new URLSearchParams(window.location.hash.slice(1)).get("token") : null;
  const missingToken = ready && !email && !/^[a-f0-9]{64}$/.test(token ?? "");

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(""), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending || missingToken) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (resetPassword && fields.password !== fields.confirmPassword) {
      setError("Passwords don't match. Re-enter your new password in both fields.");
      event.currentTarget.querySelector<HTMLInputElement>("#confirmPassword")?.focus();
      return;
    }
    delete fields.confirmPassword;
    if (token) fields.token = token;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ServiceHub-Client": "web" },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message ?? "ServiceHub could not complete the request. Try again.");
      }
      if (action === "login") {
        router.replace("/admin");
        return;
      }
      if (!email) window.history.replaceState(null, "", window.location.pathname);
      setComplete(true);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.name !== "TimeoutError" && !(cause instanceof TypeError)
          ? cause.message
          : "ServiceHub could not connect. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  const input =
    "mt-2 min-h-12 w-full rounded-xl border border-slate-500 bg-white px-3 text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 " +
    (login ? "focus-visible:outline-primary" : "focus-visible:outline-indigo-600");
  return (
    <main
      className={`grid min-h-dvh md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${login ? "admin-theme bg-background" : ""}`}
    >
      {error && (
        <div className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-2 pl-4 text-red-900 shadow-lg sm:left-auto sm:right-6 sm:top-6">
          <p role="alert" className="min-w-0 flex-1 break-words text-sm">
            {error}
          </p>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
            className="min-h-12 min-w-12 shrink-0 rounded-lg text-xl hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-700"
          >
            ×
          </button>
        </div>
      )}
      <aside
        className={`flex items-center px-6 py-8 text-white md:px-12 ${login ? "bg-gradient-to-br from-emerald-900 to-emerald-700" : "bg-indigo-950"}`}
      >
        <div>
          <p className="flex items-center gap-3 text-lg font-semibold">
            {login && (
              <span className="grid size-10 place-items-center rounded-xl bg-amber-200 text-emerald-950">
                <Shield aria-hidden size={20} />
              </span>
            )}
            ServiceHub
          </p>
          {login && (
            <p className="mt-4 max-w-sm text-3xl font-semibold tracking-tight">
              Manage the ServiceHub marketplace.
            </p>
          )}
        </div>
      </aside>
      <section className="flex items-center justify-center px-5 py-8 sm:px-10">
        <div
          className={`w-full max-w-md rounded-2xl p-5 shadow-sm ring-1 sm:p-8 ${login ? "admin-enter bg-card ring-border" : "bg-white ring-slate-200"}`}
        >
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h1>
          <p
            className={`mt-2 text-sm leading-relaxed ${login ? "text-muted-foreground" : "text-slate-600"}`}
          >
            {description}
          </p>
          <noscript>
            <p className="mt-4 text-sm text-slate-700">
              Open this page in your browser with JavaScript enabled to continue.
            </p>
          </noscript>
          {complete ? (
            <div className="mt-6 space-y-4">
              <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
                {email
                  ? "If an eligible account exists, check your inbox for the link."
                  : action === "activate"
                    ? "Your email is verified. You can sign in now."
                    : "Your password was updated. You can sign in again."}
              </p>
              <a
                className="block rounded-xl bg-indigo-700 px-4 py-3 text-center font-semibold text-white"
                href={email ? "/admin/login" : "servicehub://sign-in"}
              >
                {email ? "Back to admin sign-in" : "Open ServiceHub"}
              </a>
              {!email && (
                <p className="text-sm text-slate-600">
                  Using Expo Go? Return to the app manually and sign in.
                </p>
              )}
              {!email && action === "reset-password" && (
                <Link
                  className="inline-flex min-h-12 items-center text-indigo-700 underline"
                  href="/admin/login"
                >
                  Admin sign-in
                </Link>
              )}
            </div>
          ) : missingToken ? (
            <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
              This link is missing its verification code. Open the original link in your browser or
              request a new one below.
            </p>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={submit}>
              {email && (
                <label className="block text-sm font-semibold">
                  Email address
                  <input
                    className={input}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </label>
              )}
              {action === "login" && (
                <label className="block text-sm font-semibold">
                  Password
                  <input
                    className={input}
                    name="password"
                    type="password"
                    required
                    maxLength={128}
                    autoComplete="current-password"
                  />
                </label>
              )}
              {resetPassword && (
                <>
                  <ResetPasswordField name="password" label="New password" />
                  <ResetPasswordField name="confirmPassword" label="Confirm new password" />
                </>
              )}
              <button
                disabled={!ready || pending}
                className={`min-h-12 w-full rounded-xl px-4 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${login ? "admin-action bg-primary hover:bg-emerald-800 focus-visible:outline-primary" : "bg-indigo-700 hover:bg-indigo-800 focus-visible:outline-indigo-700"}`}
                type="submit"
              >
                {!ready
                  ? "Loading page"
                  : pending
                    ? action === "activate"
                      ? "Activating account"
                      : "Please wait"
                    : label}
              </button>
            </form>
          )}
          {!complete && (
            <div
              className={`mt-3 flex flex-wrap gap-x-4 text-sm ${login ? "text-primary" : "text-indigo-700"}`}
            >
              {action === "activate" && (
                <Link
                  className="inline-flex min-h-12 items-center underline"
                  href="/resend-activation"
                >
                  Request a new link
                </Link>
              )}
              {(action === "login" || action === "reset-password") && (
                <Link
                  className="inline-flex min-h-12 items-center underline"
                  href="/forgot-password"
                >
                  Request a password reset
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
