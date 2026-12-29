"use client";

import { Eye, EyeOff, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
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

const inputClass =
  "min-h-12 w-full rounded-xl border border-muted-foreground/70 bg-card px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark";

function PasswordField({
  name,
  label,
  current = false,
}: {
  name: string;
  label: string;
  current?: boolean;
}) {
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
          autoComplete={current ? "current-password" : "new-password"}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={current ? undefined : 8}
          maxLength={128}
          className={inputClass + " pe-14"}
        />
        <button
          type="button"
          aria-controls={name}
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          className="absolute inset-y-0 end-0 grid min-w-12 place-items-center rounded-e-xl text-muted-foreground hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-dark"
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
  const passwordUpdated = resetPassword && complete;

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
        if (login) {
          setError(
            response.status === 401
              ? "Check your email and password and make sure your account is activated."
              : response.status === 429
                ? "Too many requests. Try again later."
                : "ServiceHub could not sign you in. Try again later.",
          );
          return;
        }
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
        !login &&
          cause instanceof Error &&
          cause.name !== "TimeoutError" &&
          !(cause instanceof TypeError)
          ? cause.message
          : "ServiceHub could not connect. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-surface md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {error && (
        <div className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-error-ink/30 bg-error-subtle p-2 pl-4 text-error-ink shadow-lg sm:left-auto sm:right-6 sm:top-6">
          <p role="alert" className="min-w-0 flex-1 wrap-anywhere text-sm leading-relaxed">
            {login && <strong className="block">Couldn’t sign in</strong>}
            {error}
          </p>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
            className="grid min-h-12 min-w-12 shrink-0 place-items-center rounded-lg hover:bg-error-ink/10 focus-visible:outline-2 focus-visible:outline-error-ink"
          >
            ×
          </button>
        </div>
      )}
      <div className="dotted-canvas relative isolate flex items-center overflow-hidden border-b border-border px-5 py-5 sm:px-10 md:border-e md:border-b-0 md:px-12 md:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-1/4 -bottom-1/5 -z-10 hidden h-2/5 w-[150%] rotate-[-12deg] rounded-[50%] bg-primary/10 md:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -start-1/3 -bottom-1/4 -z-10 hidden h-2/5 w-[150%] rotate-12 rounded-[50%] bg-primary/15 md:block"
        />
        <div className="mx-auto w-full max-w-sm">
          <p className="flex flex-wrap items-center gap-3 text-lg font-bold text-primary-dark">
            <span className="grid size-10 place-items-center rounded-xl border border-primary/15 bg-card text-primary">
              <Shield aria-hidden size={20} />
            </span>
            ServiceHub
          </p>
          {login && (
            <p className="mt-6 hidden max-w-xs text-3xl font-bold tracking-tight wrap-anywhere text-foreground md:block">
              Manage the ServiceHub marketplace.
            </p>
          )}
        </div>
      </div>
      <section className="flex min-w-0 items-center justify-center px-4 py-6 sm:px-10 sm:py-10">
        <div className="w-full min-w-0 max-w-md rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight wrap-anywhere text-foreground">
            {passwordUpdated ? "Password updated" : title}
          </h1>
          {!passwordUpdated && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
          <noscript>
            <p className="mt-4 text-sm text-muted-foreground">
              Open this page in your browser with JavaScript enabled to continue.
            </p>
          </noscript>
          {complete ? (
            <div className="mt-6 space-y-4">
              {passwordUpdated ? (
                <p role="status" className="text-sm leading-relaxed text-muted-foreground">
                  Sign in with your new password. Customers and providers can sign in through the
                  ServiceHub app.
                </p>
              ) : (
                <p role="status" className="rounded-xl bg-success-subtle p-3 text-success-ink">
                  {email
                    ? "If an eligible account exists, check your inbox for the link."
                    : "Your email is verified. You can sign in now."}
                </p>
              )}
              <a
                className="block rounded-xl bg-primary px-4 py-3 text-center font-semibold text-primary-foreground hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
                href={action === "activate" ? "servicehub://sign-in" : "/admin/login"}
              >
                {passwordUpdated
                  ? "Admin sign-in"
                  : email
                    ? "Back to admin sign-in"
                    : "Open ServiceHub"}
              </a>
              {action === "activate" && (
                <p className="text-sm text-muted-foreground">
                  Using Expo Go? Return to the app manually and sign in.
                </p>
              )}
            </div>
          ) : missingToken ? (
            <p
              role="alert"
              className="mt-6 rounded-xl bg-warning-subtle p-4 text-sm text-warning-ink"
            >
              This link is missing its verification code. Open the original link in your browser or
              request a new one below.
            </p>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={submit}>
              {email && (
                <label className="block text-sm font-semibold">
                  Email address
                  <input
                    className={inputClass + " mt-2"}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </label>
              )}
              {login && <PasswordField name="password" label="Password" current />}
              {resetPassword && (
                <>
                  <PasswordField name="password" label="New password" />
                  <PasswordField name="confirmPassword" label="Confirm new password" />
                </>
              )}
              <Button
                disabled={!ready || pending}
                aria-busy={pending}
                className="w-full"
                type="submit"
              >
                {!ready
                  ? "Loading page"
                  : pending
                    ? action === "activate"
                      ? "Activating account"
                      : "Please wait"
                    : label}
              </Button>
            </form>
          )}
          {!complete && (
            <div className="mt-3 flex flex-wrap gap-x-4 text-sm text-primary">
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
