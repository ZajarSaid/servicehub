import { availabilitySchema, type Availability } from "@servicehub/shared/booking";
import type { Prisma } from "../generated/prisma/client";

export const holdMs = 15 * 60 * 1000;
const dayMs = 86_400_000;
const offsetMs = 3 * 3_600_000;
export const emptySchedule: Availability = { weekly: [], exceptions: [] };

export function localDate(instant: Date) {
  return new Date(instant.getTime() + offsetMs).toISOString().slice(0, 10);
}

export function scheduleSlots(scheduleValue: unknown, date: string, duration: number, now: Date) {
  const today = localDate(now);
  const last = localDate(new Date(now.getTime() + 30 * dayMs));
  if (date < today || date > last) return [];
  const schedule = availabilitySchema.parse(scheduleValue ?? emptySchedule);
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  const exception = schedule.exceptions.find((entry) => entry.date === date);
  const hours = exception
    ? exception.hours
    : schedule.weekly.find((entry) => entry.day === weekday)?.hours;
  if (!hours) return [];
  const opening = Date.parse(date + "T" + hours.start + ":00+03:00");
  const closing = Date.parse(date + "T" + hours.end + ":00+03:00");
  const appointments: Date[] = [];
  for (let start = opening; start + duration * 60_000 <= closing; start += 30 * 60_000) {
    if (start > now.getTime()) appointments.push(new Date(start));
  }
  return appointments;
}

export const activeBookings = (now: Date) => ({
  OR: [{ status: "CONFIRMED" as const }, { status: "HELD" as const, expiresAt: { gt: now } }],
});

export async function expireBookings(
  tx: Prisma.TransactionClient,
  scope: Prisma.BookingWhereInput,
  now: Date,
) {
  const expired = await tx.booking.updateManyAndReturn({
    where: { ...scope, status: "HELD", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
    select: { id: true },
  });
  if (expired.length)
    await tx.bookingStatusHistory.createMany({
      data: expired.map(({ id }) => ({ bookingId: id, status: "EXPIRED" })),
    });
}

export function lockProvider(tx: Prisma.TransactionClient, providerId: string) {
  return tx.$queryRaw`SELECT "userId" FROM "ProviderProfile" WHERE "userId" = ${providerId} FOR UPDATE`;
}

export const visibleService = {
  published: true,
  provider: {
    status: "APPROVED" as const,
    user: { role: "PROVIDER" as const, deactivatedAt: null, emailVerifiedAt: { not: null } },
  },
};
