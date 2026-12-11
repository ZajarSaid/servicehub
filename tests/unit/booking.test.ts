import { describe, expect, it } from "vitest";
import { availabilitySchema } from "../../packages/shared/src/booking";
import { localDate, scheduleSlots } from "../../apps/web/src/server/booking";

describe("booking availability", () => {
  const schedule = {
    weekly: [{ day: 1, hours: { start: "09:00", end: "12:00" } }],
    exceptions: [],
  };
  const now = new Date("2026-12-20T22:00:00Z");

  it("uses Dar es Salaam dates and fits the full appointment inside business hours", () => {
    expect(localDate(now)).toBe("2026-12-21");
    const starts = scheduleSlots(schedule, "2026-12-21", 90, now).map((slot) => slot.toISOString());
    expect(starts).toEqual([
      "2026-12-21T06:00:00.000Z",
      "2026-12-21T06:30:00.000Z",
      "2026-12-21T07:00:00.000Z",
      "2026-12-21T07:30:00.000Z",
    ]);
  });

  it("applies dated closures and ignores times in the past", () => {
    expect(
      scheduleSlots(
        { ...schedule, exceptions: [{ date: "2026-12-21", hours: null }] },
        "2026-12-21",
        60,
        now,
      ),
    ).toEqual([]);
    expect(scheduleSlots(schedule, "2026-12-21", 60, new Date("2026-12-21T08:00:00Z"))).toEqual([]);
  });

  it("rejects duplicate weekdays and invalid opening windows", () => {
    expect(
      availabilitySchema.safeParse({
        ...schedule,
        weekly: [...schedule.weekly, ...schedule.weekly],
      }).success,
    ).toBe(false);
    expect(
      availabilitySchema.safeParse({
        weekly: [{ day: 2, hours: { start: "17:00", end: "09:00" } }],
        exceptions: [],
      }).success,
    ).toBe(false);
  });
});
