import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";
import { readBoundedJson } from "@/server/read-bounded-json";
import { reviewInput } from "@servicehub/shared/booking";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await bookingSession(request);
    if (user?.role !== "CUSTOMER") return reply({ message: "Sign in as a customer." }, 403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return reply({ message: "Send a JSON request." }, 415);
    const { id } = await params;
    const data = reviewInput.safeParse(await readBoundedJson(request));
    if (!data.success || id.length > 64)
      return reply({ message: "Choose 1 to 5 stars and use up to 1,000 characters." }, 400);
    const db = getDb();
    const row = await db.booking.findFirst({
      where: { id, customerId: user.id },
      select: { status: true },
    });
    if (!row) return reply({ message: "Booking not found." }, 404);
    if (row.status !== "COMPLETED")
      return reply({ message: "Wait until the appointment is completed." }, 409);
    const result = await db.review.createMany({
      data: [{ bookingId: id, stars: data.data.stars, comment: data.data.comment || null }],
      skipDuplicates: true,
    });
    return result.count
      ? reply({ reviewed: true }, 201)
      : reply({ message: "You already reviewed this booking." }, 409);
  } catch {
    return reply({ message: "Could not save your review. Try again." }, 503);
  }
}
