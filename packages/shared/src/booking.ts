import { z } from "zod";

export const bookingZone = "Africa/Dar_es_Salaam";
export const bookingStatus = z.enum(["HELD", "CONFIRMED", "CANCELLED", "COMPLETED", "EXPIRED"]);
export const dateSchema = z.iso.date();
const clock = z.string().regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/, "Enter a time like 09:00.");
const hours = z
  .object({ start: clock, end: clock })
  .refine((value) => value.start < value.end, "Closing time must be after opening time.");
export const availabilitySchema = z
  .object({
    weekly: z.array(z.object({ day: z.number().int().min(0).max(6), hours })).max(7),
    exceptions: z.array(z.object({ date: dateSchema, hours: hours.nullable() })).max(40),
  })
  .refine(
    (schedule) =>
      new Set(schedule.weekly.map((day) => day.day)).size === schedule.weekly.length &&
      new Set(schedule.exceptions.map((day) => day.date)).size === schedule.exceptions.length,
    "Each day can appear only once.",
  );
export type Availability = z.infer<typeof availabilitySchema>;

const id = z.string().min(1).max(64);
export const bookingInput = z.object({
  serviceId: id,
  startsAt: z.iso.datetime(),
  requestId: id,
});
export const transitionInput = z.object({
  id,
  action: z.enum(["confirm", "cancel", "complete"]),
});
export const slotsSchema = z.object({ starts: z.array(z.iso.datetime()) });
export const bookingSchema = z.object({
  id,
  serviceName: z.string(),
  priceTzs: z.number(),
  durationMinutes: z.number(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  status: bookingStatus,
  counterpart: z.string(),
});
export const bookingListSchema = z.object({
  bookings: z.array(bookingSchema),
  hasNext: z.boolean(),
});
export type Booking = z.infer<typeof bookingSchema>;
