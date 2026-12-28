"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { changeAccess } from "./actions";
export function AccountControl({
  userId,
  name,
  disabled,
}: {
  userId: string;
  name: string;
  disabled: boolean;
}) {
  const [result, action, pending] = useActionState(changeAccess, { error: false, message: "" });
  const label = disabled ? "Reactivate" : "Deactivate";
  return (
    <>
      {result.message && (
        <p
          role={result.error ? "alert" : "status"}
          className={
            "mt-3 rounded-xl p-3 text-sm " +
            (result.error
              ? "bg-warning-subtle text-warning-ink"
              : "bg-success-subtle text-success-ink")
          }
        >
          {result.message}
        </p>
      )}
      <details key={label} className="mt-2">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-primary">
          {label} account<span className="sr-only"> for {name}</span>
        </summary>
        <form action={action} className="grid gap-3">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="action" value={disabled ? "reactivate" : "deactivate"} />
          <p className="text-sm text-muted-foreground">
            {disabled
              ? "The user will need to sign in again."
              : "This signs the user out on all devices. Active holds and confirmed bookings prevent deactivation."}
          </p>
          <label className="grid gap-2 text-sm font-semibold">
            Reason for {disabled ? "reactivation" : "deactivation"}
            <textarea
              name="reason"
              required
              maxLength={500}
              disabled={pending}
              rows={2}
              className="w-full min-w-0 rounded-xl border border-muted-foreground/70 px-3 py-2 text-base font-normal focus-visible:outline-2 focus-visible:outline-primary-dark"
            />
          </label>
          <Button type="submit" disabled={pending} className="justify-self-start">
            {pending ? "Saving…" : disabled ? "Confirm reactivation" : "Confirm deactivation"}
          </Button>
        </form>
      </details>
    </>
  );
}
