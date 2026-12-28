import { markReadInput } from "@servicehub/shared/booking";
import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";
import { readBoundedJson } from "@/server/read-bounded-json";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await bookingSession(request);
    if (!user || user.role === "ADMIN")
      return reply({ message: "Sign in to update notifications." }, 403);
    const { id } = await params;
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return reply({ message: "Send a JSON request." }, 415);
    if (id.length > 64 || !markReadInput.safeParse(await readBoundedJson(request)).success)
      return reply({ message: "Choose a notification to mark as read." }, 400);
    const result = await getDb().notification.updateMany({
      where: { id, recipientId: user.id, availableAt: { lte: new Date() } },
      data: { read: true },
    });
    return result.count
      ? reply({ read: true })
      : reply({ message: "Notification not found." }, 404);
  } catch {
    return reply({ message: "Could not update this notification. Try again." }, 503);
  }
}
