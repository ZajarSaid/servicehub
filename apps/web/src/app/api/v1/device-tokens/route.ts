import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import { getDb } from "@/server/db";
import { readBoundedJson } from "@/server/read-bounded-json";
import { bookingToken } from "@/server/booking-access";
import { digest } from "@/server/auth/crypto";
import { deviceInput } from "@servicehub/shared/booking";
async function handle(request: Request) {
  try {
    const user = await bookingSession(request);
    if (!user || user.role === "ADMIN")
      return reply({ message: "Sign in to manage notifications." }, 403);
    const sessionHash = digest(bookingToken(request)!);
    const db = getDb();
    if (request.method === "GET")
      return reply({
        device: await db.deviceToken.findUnique({ where: { sessionHash }, select: { id: true } }),
      });
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return reply({ message: "Send a JSON request." }, 415);
    const input = deviceInput.safeParse(await readBoundedJson(request));
    if (!input.success) return reply({ message: "Invalid notification token." }, 400);
    const { token } = input.data;
    const device = await db.$transaction(async (tx) => {
      await tx.deviceToken.deleteMany({ where: { OR: [{ token }, { sessionHash }] } });
      return tx.deviceToken.create({ data: { token, sessionHash }, select: { id: true } });
    });
    return reply({ device }, 201);
  } catch {
    return reply({ message: "Could not update push settings. Try again." }, 503);
  }
}
export const GET = handle;
export const POST = handle;
