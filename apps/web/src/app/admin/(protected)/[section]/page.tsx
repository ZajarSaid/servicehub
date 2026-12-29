import { requireAdmin } from "@/server/auth/admin";
import { notFound } from "next/navigation";
import { Heading } from "../management";

export default async function AdminSection({ params }: { params: Promise<{ section: string }> }) {
  await requireAdmin();
  if ((await params).section !== "payments") notFound();
  return (
    <Heading title="Payments">
      Payments are deferred. Customers can confirm bookings without checkout.
    </Heading>
  );
}
