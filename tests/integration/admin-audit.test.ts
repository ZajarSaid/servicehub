import { expect, it, vi } from "vitest";
import { getDb } from "@/server/db";
import { changeAccess } from "@/app/admin/(protected)/users/actions";
import { reviewProvider } from "@/app/admin/(protected)/providers/actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));
vi.mock("@/server/auth/admin", () => ({ requireAdmin: async () => ({ id: "audit-admin" }) }));
vi.mock("@/server/auth/mail", () => ({
  sendProviderApprovalEmail: vi.fn().mockRejectedValue(new Error("mock failure")),
}));

it("commits only successful actions and keeps earlier reviews through resubmission and mail failure", async () => {
  const url = new URL(process.env.PHASE8_TEST_DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toBe("/servicehub_phase8_test");
  vi.stubEnv("DATABASE_URL", url.href);
  const db = getDb();
  const userId = "audit-provider";
  const form = new FormData();
  form.set("userId", userId);
  form.set("reason", "Check documents");
  form.set("action", "deactivate");
  const access = () => changeAccess({ error: false, message: "" }, form);
  try {
    await db.user.create({
      data: {
        id: userId,
        role: "PROVIDER",
        email: "provider-audit@example.invalid",
        name: "Sample",
        passwordHash: "unused",
      },
    });
    // A missing actor violates the audit FK and must roll back the access write.
    expect((await access()).error).toBe(true);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).deactivatedAt).toBeNull();
    await db.user.create({
      data: {
        id: "audit-admin",
        role: "ADMIN",
        email: "admin-audit@example.invalid",
        name: "Admin",
        passwordHash: "unused",
      },
    });
    expect((await access()).error).toBe(false);
    expect((await access()).error).toBe(true);
    form.set("action", "reactivate");
    expect((await access()).error).toBe(false);
    await db.providerProfile.create({
      data: {
        userId,
        businessName: "Example",
        location: "Test",
        phone: "Test",
        description: "Test",
        status: "PENDING",
      },
    });
    form.set("decision", "REJECTED");
    await expect(reviewProvider(userId, 0, form)).rejects.toThrow("notice=saved");
    await expect(reviewProvider(userId, 0, form)).rejects.toThrow("notice=stale");
    await db.providerProfile.update({
      where: { userId },
      data: { status: "PENDING", version: 2, reviewReason: null },
    });
    form.set("decision", "APPROVED");
    await expect(reviewProvider(userId, 2, form)).rejects.toThrow("notice=email-failed");
    const events = await db.adminAudit.findMany({
      where: { targetId: userId, actorId: "audit-admin" },
    });
    expect(events).toHaveLength(4);
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: "DEACTIVATED", reason: "Check documents" }),
        expect.objectContaining({ action: "REACTIVATED" }),
        expect.objectContaining({
          action: "REJECTED",
          profileVersion: 1,
          reason: "Check documents",
        }),
        expect.objectContaining({ action: "APPROVED", profileVersion: 3, reason: null }),
      ]),
    );
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
  }
});
