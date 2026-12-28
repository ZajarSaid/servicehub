import { notificationPage } from "@servicehub/shared/booking";
import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";

export async function GET(request: Request) {
  try {
    const user = await bookingSession(request);
    if (!user || user.role === "ADMIN")
      return reply({ message: "Sign in to see notifications." }, 403);
    const page = notificationPage.safeParse(
      new URL(request.url).searchParams.get("page") ?? undefined,
    );
    if (!page.success) return reply({ message: "Choose a valid page." }, 400);
    const rows = await getDb().notification.findMany({
      where: { recipientId: user.id, availableAt: { lte: new Date() } },
      select: {
        id: true,
        kind: true,
        availableAt: true,
        read: true,
        booking: { select: { serviceName: true, startsAt: true } },
      },
      orderBy: [{ availableAt: "desc" }, { id: "desc" }],
      skip: (page.data - 1) * 20,
      take: 21,
    });
    return reply({ notifications: rows.slice(0, 20), hasNext: rows.length > 20 });
  } catch {
    return reply({ message: "Could not load notifications. Try again." }, 503);
  }
}
