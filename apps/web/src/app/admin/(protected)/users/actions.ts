"use server";
import { accountStatusInput } from "@servicehub/shared/auth";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db";
import { activeBookings, expireBookings, lockProvider } from "@/server/booking";

type Result = { error: boolean; message: string };
export async function changeAccess(_previous: Result, form: FormData): Promise<Result> {
  const admin = await requireAdmin();
  const input = accountStatusInput.safeParse({
    userId: form.get("userId"),
    action: form.get("action"),
    reason: form.get("reason"),
  });
  if (!input.success)
    return {
      error: true,
      message: "Choose a valid action and enter a reason of up to 500 characters.",
    };
  const { userId, action } = input.data;
  const deactivate = action === "deactivate";
  if (userId === admin.id) return { error: true, message: "Administrator accounts are protected." };
  try {
    const result = await getDb().$transaction(async (tx) => {
      // Match the lock order used by sign-in, booking creation and provider edits.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${userId} FOR UPDATE`;
      const target = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true, deactivatedAt: true },
      });
      if (!target || target.role === "ADMIN") return "protected";
      if (Boolean(target.deactivatedAt) === deactivate) return "stale";
      if (deactivate) {
        if (target.role === "PROVIDER") await lockProvider(tx, userId);
        const scope = target.role === "PROVIDER" ? { providerId: userId } : { customerId: userId };
        const now = new Date();
        await expireBookings(tx, scope, now);
        if (
          await tx.booking.findFirst({
            where: { ...scope, ...activeBookings(now) },
            select: { id: true },
          })
        )
          return "busy";
      }
      await tx.user.update({
        where: { id: userId },
        data: { deactivatedAt: deactivate ? new Date() : null },
      });
      await tx.session.deleteMany({ where: { userId } });
      await tx.adminAudit.create({
        data: {
          actorId: admin.id,
          targetId: userId,
          action: deactivate ? "DEACTIVATED" : "REACTIVATED",
          reason: input.data.reason,
        },
      });
      return "saved";
    });
    if (result === "protected")
      return { error: true, message: "Only customer and provider accounts can be changed." };
    if (result === "busy")
      return {
        error: true,
        message:
          "This account has an active hold or confirmed booking. Resolve it before deactivating.",
      };
    revalidatePath("/admin", "layout");
    if (result === "stale")
      return { error: true, message: "Account status already changed. Check the latest status." };
    return {
      error: false,
      message: deactivate
        ? "Account deactivated. All sessions revoked."
        : "Account reactivated. Sign-in is required.",
    };
  } catch {
    return { error: true, message: "Could not update access. Refresh the page and try again." };
  }
}
