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
    <section className="rounded-2xl bg-card p-6 shadow-sm ring-1 ring-slate-950/5">
      <span className="grid size-11 place-items-center rounded-xl bg-amber-100 text-amber-900">
        <Activity aria-hidden size={22} />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight">API connection</h2>
      <p className="mb-5 mt-1 text-sm leading-relaxed text-muted-foreground">
        Check whether the admin panel can reach the shared API.
      </p>
      <Button className="admin-action gap-2" disabled={pending} onClick={checkConnection}>
        {pending && <LoaderCircle aria-hidden size={16} className="motion-safe:animate-spin" />}
        {pending ? "Checking connection…" : "Check connection"}
      </Button>
      <p role="status" className="text-sm text-muted-foreground not-empty:mt-3">
        {message}
      </p>
    </section>
  );
}
