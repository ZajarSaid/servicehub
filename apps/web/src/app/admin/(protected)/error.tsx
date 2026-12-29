"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">Unable to load admin records</h1>
      <p role="alert">Check your connection and try again.</p>
      <Button onClick={retry}>Try again</Button>
    </section>
  );
}
