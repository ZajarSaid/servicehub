"use server";

import { profileReviewInput } from "@servicehub/shared/profile";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth/admin";
import { sendProviderApprovalEmail } from "@/server/auth/mail";
import { getDb } from "@/server/db";

export async function reviewProvider(userId: string, version: number, form: FormData) {
  const admin = await requireAdmin();
  const result = profileReviewInput.safeParse({
    decision: form.get("decision"),
    reason: form.get("reason"),
  });
  if (!result.success || typeof userId !== "string" || !Number.isInteger(version)) {
    redirect("/admin/providers?notice=invalid");
  }
  const data = result.data;
  const db = getDb();
  const saved = await db.$transaction(async (tx) => {
    const updated = await tx.providerProfile.updateMany({
      where: { userId, version, status: "PENDING" },
      data: {
        status: data.decision,
        reviewedAt: new Date(),
        reviewedById: admin.id,
        reviewReason: data.decision === "REJECTED" ? data.reason : null,
        version: { increment: 1 },
      },
    });
    if (updated.count)
      await tx.adminAudit.create({
        data: {
          actorId: admin.id,
          targetId: userId,
          action: data.decision,
          reason: data.decision === "REJECTED" ? data.reason : null,
          profileVersion: version + 1,
        },
      });
    return updated;
  });
  revalidatePath("/admin/providers");
  revalidatePath("/admin/audit-logs");
  if (!saved.count) redirect("/admin/providers?notice=stale");
  if (data.decision === "REJECTED") redirect("/admin/providers?notice=saved");

  try {
    const provider = await db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });
    await sendProviderApprovalEmail(provider.email, userId, version);
  } catch (error) {
    console.error("Provider approval email failed", error instanceof Error ? error.message : "");
    redirect("/admin/providers?view=history&notice=email-failed");
  }
  redirect("/admin/providers?view=history&notice=approved");
}
