import {
  bookingInput,
  rescheduleInput,
  dateSchema,
  transitionInput,
} from "@servicehub/shared/booking";
import { bookingResponse as reply, bookingSession } from "@/server/booking-access";
import {
  activeBookings,
  expireBookings,
  holdMs,
  localDate,
  lockProvider,
  scheduleSlots,
  visibleService,
} from "@/server/booking";
import { getDb } from "@/server/db";
import { readBoundedJson } from "@/server/read-bounded-json";
import type { Prisma } from "@/generated/prisma/client";

const select = {
  review: { select: { stars: true } },
  id: true,
  serviceId: true,
  serviceName: true,
  priceTzs: true,
  durationMinutes: true,
  startsAt: true,
  endsAt: true,
  expiresAt: true,
  status: true,
  provider: { select: { businessName: true } },
  customer: { select: { name: true } },
} satisfies Prisma.BookingSelect;

function booking(row: Prisma.BookingGetPayload<{ select: typeof select }>, role: string) {
  const { provider, customer, review, ...data } = row;
  return {
    ...data,
    ...(role === "CUSTOMER" && { reviewed: !!review }),
    counterpart: role === "PROVIDER" ? customer.name : provider.businessName,
  };
}
function problem(message: string, status: number) {
  return reply({ message }, status);
}

async function notify(
  tx: Prisma.TransactionClient,
  id: string,
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED",
  customerId: string,
  providerId: string,
  startsAt: Date,
  now: Date,
) {
  const reminder = new Date(startsAt.getTime() - 86400000);
  const events: { kind: string; availableAt: Date }[] = [{ kind: status, availableAt: now }];
  if (status === "CONFIRMED" && reminder > now)
    events.push({ kind: "REMINDER", availableAt: reminder });
  if (status === "CANCELLED")
    await tx.notification.deleteMany({
      where: { bookingId: id, kind: "REMINDER", availableAt: { gt: now } },
    });
  await tx.notification.createMany({
    data: [customerId, providerId].flatMap((recipientId) =>
      events.map((event) => ({ ...event, bookingId: id, recipientId })),
    ),
  });
}

async function handle(request: Request) {
  try {
    const user = await bookingSession(request);
    if (!user || user.role === "ADMIN") return problem("Sign in as a customer or provider.", 403);
    const db = getDb();
    const scope = user.role === "CUSTOMER" ? { customerId: user.id } : { providerId: user.id };
    const params = new URL(request.url).searchParams;

    if (request.method === "GET") {
      const serviceId = params.get("serviceId");
      const now = new Date();
      if (serviceId) {
        if (user.role !== "CUSTOMER")
          return problem("Sign in as a customer to choose a slot.", 403);
        const date = dateSchema.safeParse(params.get("date"));
        if (!date.success || serviceId.length > 64)
          return problem("Choose a valid service and date.", 400);
        const service = await db.service.findFirst({
          where: { id: serviceId, ...visibleService },
          include: { provider: true },
        });
        if (!service) return problem("This service is unavailable.", 404);
        const movingId = params.get("rescheduleId");
        if (movingId !== null && (!movingId || movingId.length > 64))
          return problem("Invalid appointment.", 400);
        const original = movingId
          ? await db.booking.findFirst({
              where: {
                id: movingId,
                customerId: user.id,
                serviceId,
                providerId: service.providerId,
                status: "CONFIRMED",
                startsAt: { gt: now },
              },
              select: { id: true, durationMinutes: true, startsAt: true },
            })
          : null;
        if (movingId && !original) return problem("This appointment cannot be rescheduled.", 409);
        const duration = original?.durationMinutes ?? service.durationMinutes;
        const starts = scheduleSlots(service.provider.availability, date.data, duration, now);
        if (!starts.length) return reply({ starts: [] });
        const durationMs = duration * 60_000;
        const reserved = await db.booking.findMany({
          where: {
            ...(original && { id: { not: original.id } }),
            AND: [
              activeBookings(now),
              { OR: [{ providerId: service.providerId }, { customerId: user.id }] },
            ],
            startsAt: { lt: new Date(starts.at(-1)!.getTime() + durationMs) },
            endsAt: { gt: starts[0] },
          },
          select: { startsAt: true, endsAt: true },
        });
        return reply({
          starts: starts.filter(
            (start) =>
              start.getTime() !== original?.startsAt.getTime() &&
              !reserved.some(
                (row) =>
                  row.startsAt.getTime() < start.getTime() + durationMs && row.endsAt > start,
              ),
          ),
        });
      }
      const page = Math.max(1, Math.min(1000, Number.parseInt(params.get("page") ?? "1", 10) || 1));
      const rows = await db.$transaction(async (tx) => {
        await expireBookings(tx, scope, now);
        return tx.booking.findMany({
          where: scope,
          select,
          orderBy:
            user.role === "CUSTOMER"
              ? [{ createdAt: "desc" }, { id: "desc" }]
              : [{ startsAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * 20,
          take: 21,
        });
      });
      return reply({
        bookings: rows.slice(0, 20).map((row) => booking(row, user.role)),
        hasNext: rows.length > 20,
      });
    }

    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return problem("Send a JSON request.", 415);
    const body = await readBoundedJson(request);
    const move = request.method === "PATCH" ? rescheduleInput.safeParse(body).data : undefined;
    if (request.method === "POST" || move) {
      if (user.role !== "CUSTOMER") return problem("Only customers can book services.", 403);
      const parsed = bookingInput.safeParse(body);
      if (!parsed.success) return problem("Choose a valid appointment time.", 400);
      const { serviceId, startsAt } = parsed.data;
      // Hold request IDs are at most 64 characters. Keep moves in a disjoint namespace.
      const requestId = move
        ? JSON.stringify(["reschedule", move.id, move.requestId]).padEnd(65, ".")
        : parsed.data.requestId;
      const start = new Date(startsAt);
      const key = { customerId_requestId: { customerId: user.id, requestId } };
      function replay(row: Prisma.BookingGetPayload<{ select: typeof select }>) {
        if (row.serviceId !== serviceId || row.startsAt.getTime() !== start.getTime())
          return problem("That request key is already in use.", 409);
        return reply(booking(row, "CUSTOMER"));
      }
      const previous = await db.booking.findUnique({ where: key, select });
      if (previous) {
        await db.$transaction((tx) => expireBookings(tx, { id: previous.id }, new Date()));
        return replay(await db.booking.findUniqueOrThrow({ where: key, select }));
      }
      const serviceOwner = await db.service.findUnique({
        where: { id: serviceId },
        select: { providerId: true },
      });
      if (!serviceOwner) return problem("This service is unavailable.", 404);
      try {
        return await db.$transaction(async (tx) => {
          // All competing bookings for this provider pass through the same row lock.
          // The session could have been revoked while waiting for an account change.
          const customer = await tx.$queryRaw<
            { id: string }[]
          >`SELECT "id" FROM "User" WHERE "id" = ${user.id} AND "deactivatedAt" IS NULL FOR UPDATE`;
          if (!customer.length) return problem("Sign in again to book an appointment.", 403);
          await lockProvider(tx, serviceOwner.providerId);
          const now = new Date();
          await expireBookings(tx, { providerId: serviceOwner.providerId }, now);
          const existing = await tx.booking.findUnique({ where: key, select });
          if (existing) return replay(existing);
          const service = await tx.service.findFirst({
            where: { id: serviceId, ...visibleService },
            include: { provider: true },
          });
          if (!service) return problem("This service is unavailable.", 404);
          const original = move
            ? await tx.booking.findFirst({
                where: {
                  id: move.id,
                  customerId: user.id,
                  providerId: service.providerId,
                  serviceId,
                  status: "CONFIRMED",
                  startsAt: { gt: now },
                },
                select,
              })
            : null;
          if (move && (!original || original.startsAt.getTime() === start.getTime()))
            return problem("This appointment cannot be moved to that time.", 409);
          const duration = original?.durationMinutes ?? service.durationMinutes;
          const valid = scheduleSlots(
            service.provider.availability,
            localDate(start),
            duration,
            now,
          );
          if (!valid.some((slot) => slot.getTime() === start.getTime()))
            return problem("This time is outside the provider's current availability.", 409);
          const end = new Date(start.getTime() + duration * 60_000);
          const clash = await tx.booking.findFirst({
            where: {
              ...(original && { id: { not: original.id } }),
              AND: [
                activeBookings(now),
                { OR: [{ providerId: service.providerId }, { customerId: user.id }] },
              ],
              startsAt: { lt: end },
              endsAt: { gt: start },
            },
          });
          if (clash)
            return problem("Someone already reserved this time. Choose another slot.", 409);
          if (original) {
            await tx.booking.update({
              where: { id: original.id },
              data: {
                status: "CANCELLED",
                history: { create: { status: "CANCELLED", actorId: user.id } },
              },
            });
            await notify(
              tx,
              original.id,
              "CANCELLED",
              user.id,
              service.providerId,
              original.startsAt,
              now,
            );
          }
          const status = original ? "CONFIRMED" : "HELD";
          const row = await tx.booking.create({
            data: {
              customerId: user.id,
              providerId: service.providerId,
              serviceId,
              requestId,
              serviceName: original?.serviceName ?? service.title,
              priceTzs: original?.priceTzs ?? service.priceTzs,
              durationMinutes: duration,
              status,
              startsAt: start,
              endsAt: end,
              expiresAt: original
                ? null
                : new Date(Math.min(start.getTime(), now.getTime() + holdMs)),
              history: { create: { status, actorId: user.id } },
            },
            select,
          });
          if (original)
            await notify(tx, row.id, "CONFIRMED", user.id, service.providerId, start, now);
          return reply(booking(row, user.role), original ? 200 : 201);
        });
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === "P2002"))
          throw error;
        const existing = await db.booking.findUnique({ where: key, select });
        if (!existing) throw error;
        return replay(existing);
      }
    }

    const parsed = transitionInput.safeParse(body);
    if (!parsed.success) return problem("Choose a valid booking action.", 400);
    const { id, action } = parsed.data;
    const target = await db.booking.findFirst({
      where: { id, ...scope },
      select: { providerId: true },
    });
    if (!target) return problem("Booking not found.", 404);
    return await db.$transaction(async (tx) => {
      await lockProvider(tx, target.providerId);
      await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${id} FOR UPDATE`;
      const now = new Date();
      await expireBookings(tx, { id }, now);
      const row = await tx.booking.findUniqueOrThrow({ where: { id }, select });
      const status =
        action === "confirm" ? "CONFIRMED" : action === "cancel" ? "CANCELLED" : "COMPLETED";
      if (row.status === status) return reply(booking(row, user.role));
      const allowed =
        action === "confirm"
          ? user.role === "CUSTOMER" && row.status === "HELD" && row.startsAt > now
          : action === "cancel"
            ? (row.status === "HELD" || row.status === "CONFIRMED") && row.startsAt > now
            : user.role === "PROVIDER" && row.status === "CONFIRMED" && row.endsAt <= now;
      if (!allowed) return problem("This booking can no longer be changed that way.", 409);
      const updated = await tx.booking.update({
        where: { id },
        data: { status, expiresAt: null, history: { create: { status, actorId: user.id } } },
        select: { ...select, customerId: true, providerId: true },
      });
      const { customerId, providerId, ...result } = updated;
      await notify(tx, id, status, customerId, providerId, row.startsAt, now);
      return reply(booking(result, user.role));
    });
  } catch {
    return problem("Could not complete the booking request. Try again.", 503);
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
