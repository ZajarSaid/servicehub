import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";
import { bookingToken } from "@/server/booking-access";
import { digest } from "@/server/auth/crypto";
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await bookingSession(request);
    if (!user || user.role === "ADMIN")
      return reply({ message: "Sign in to manage notifications." }, 403);
    const { id } = await params;
    await getDb().deviceToken.deleteMany({
      where: { id, sessionHash: digest(bookingToken(request)!) },
    });
    return reply({ device: null });
  } catch {
    return reply({ message: "Could not disable push. Try again." }, 503);
  }
}
