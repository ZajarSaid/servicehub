import { availabilitySchema } from "@servicehub/shared/booking";
import { NextResponse as Response } from "next/server";
import { readSession } from "@/server/auth/service";
import { emptySchedule, lockProvider } from "@/server/booking";
import { getDb } from "@/server/db";
import { readBoundedJson } from "@/server/read-bounded-json";

const privateResponse = { headers: { "Cache-Control": "no-store" } };

async function handle(request: Request) {
  try {
    const user = await readSession(
      /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1],
    );
    if (!user || user.role !== "PROVIDER")
      return Response.json({ message: "Sign in as a provider." }, { status: 403 });
    const db = getDb();
    if (request.method === "GET") {
      const profile = await db.providerProfile.findUnique({ where: { userId: user.id } });
      return Response.json(
        {
          approved: profile?.status === "APPROVED",
          schedule: profile?.availability ?? emptySchedule,
        },
        privateResponse,
      );
    }
    const schedule = availabilitySchema.safeParse(await readBoundedJson(request));
    if (!schedule.success)
      return Response.json({ message: schedule.error.issues[0].message }, { status: 400 });
    const saved = await db.$transaction(async (tx) => {
      await lockProvider(tx, user.id);
      return tx.providerProfile.updateMany({
        where: { userId: user.id, status: "APPROVED" },
        data: { availability: schedule.data },
      });
    });
    if (!saved.count)
      return Response.json(
        { message: "Business approval is required to set availability." },
        { status: 403 },
      );
    return Response.json({ approved: true, schedule: schedule.data }, privateResponse);
  } catch {
    return Response.json(
      { message: "Could not update or load availability. Try again." },
      { status: 503 },
    );
  }
}
export const GET = handle;
export const PUT = handle;
