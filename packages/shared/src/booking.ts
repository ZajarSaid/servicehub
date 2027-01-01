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
export const rescheduleInput = bookingInput.extend({ action: z.literal("reschedule"), id });
export const transitionInput = z.object({
  id,
  action: z.enum(["confirm", "cancel", "complete"]),
});
export const slotsSchema = z.object({ starts: z.array(z.iso.datetime()) });
export const bookingSchema = z.object({
  serviceId: id.optional(),
  reviewed: z.boolean().optional(),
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

export const notificationPage = z.coerce.number().int().min(1).max(1000).default(1);
export const reviewInput = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});
export const reviewsSchema = z.object({
  reviews: z.array(
    reviewInput.extend({ comment: z.string().nullable(), createdAt: z.iso.datetime() }),
  ),
  hasNext: z.boolean(),
});
export const deviceInput = z.object({
  token: z
    .string()
    .max(256)
    .regex(/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/),
});
export const markReadInput = z.object({ read: z.literal(true) });
export const deviceResponse = z.object({ device: z.object({ id }).nullable() });
export const inboxSchema = z.object({
  notifications: z.array(
    z.object({
      id,
      kind: z.string(),
      availableAt: z.iso.datetime(),
      read: z.boolean(),
      booking: bookingSchema.pick({ serviceName: true, startsAt: true }),
    }),
  ),
  hasNext: z.boolean(),
});
