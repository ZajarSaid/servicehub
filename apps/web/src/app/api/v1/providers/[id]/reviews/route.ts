import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";
import { notificationPage } from "@servicehub/shared/booking";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await bookingSession(request);
    const { id } = await params;
    if (!user || user.role === "ADMIN" || (user.role === "PROVIDER" && user.id !== id))
      return reply({ message: "Sign in to see reviews for this provider." }, 403);
    const page = notificationPage.safeParse(
      new URL(request.url).searchParams.get("page") ?? undefined,
    );
    if (!page.success || id.length > 64)
      return reply({ message: "Choose a valid provider and page." }, 400);
    const db = getDb();
    if (
      !(await db.providerProfile.findFirst({
        where: {
          userId: id,
          status: "APPROVED",
          user: { role: "PROVIDER", deactivatedAt: null, emailVerifiedAt: { not: null } },
        },
        select: { userId: true },
      }))
    )
      return reply({ message: "Provider unavailable." }, 404);
    const rows = await db.review.findMany({
      where: { booking: { providerId: id, status: "COMPLETED" } },
      select: { stars: true, comment: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { bookingId: "desc" }],
      skip: (page.data - 1) * 20,
      take: 21,
    });
    return reply({ reviews: rows.slice(0, 20), hasNext: rows.length > 20 });
  } catch {
    return reply({ message: "Could not load reviews. Try again." }, 503);
  }
}
