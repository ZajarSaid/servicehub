"use client";

import { useState } from "react";
import { healthResponseSchema } from "@servicehub/shared";
import { Button } from "@/components/ui/button";
import { Activity, LoaderCircle } from "lucide-react";

export function ConnectionCheck() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function checkConnection() {
    setPending(true);
    setMessage("Checking connection…");
    try {
      const response = await fetch("/api/v1/health", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Health request failed");
      }
      healthResponseSchema.parse(await response.json());
      setMessage("Connected to ServiceHub.");
    } catch {
      setMessage("Unable to reach the ServiceHub API.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex min-w-0 flex-col items-start rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
        <Activity aria-hidden size={22} />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight">API connection</h2>
      <p className="mb-5 mt-1 text-sm leading-relaxed text-muted-foreground">
        Check whether the admin panel can reach the shared API.
      </p>
      <Button
        className="admin-action mt-auto gap-2"
        disabled={pending}
        aria-busy={pending}
        onClick={checkConnection}
      >
        {pending && <LoaderCircle aria-hidden size={16} className="motion-safe:animate-spin" />}
        {pending ? "Checking connection…" : "Check connection"}
      </Button>
      <p
        role="status"
        className="max-w-full break-words text-sm text-muted-foreground not-empty:mt-3"
      >
        {message}
      </p>
    </section>
  );
}
