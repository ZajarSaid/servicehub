import { describe, expect, it } from "vitest";
import { catalogQuery, serviceInput } from "../../packages/shared/src/catalog";

describe("service catalog validation", () => {
  const listing = {
    title: "Appliance repair",
    description: "Inspection and repair of household appliances.",
    category: "REPAIR",
    priceTzs: 25000,
    durationMinutes: 60,
    published: false,
  };

  it("accepts whole-shilling prices and rejects invalid service details", () => {
    expect(serviceInput.safeParse(listing).success).toBe(true);
    expect(serviceInput.safeParse({ ...listing, priceTzs: 0.5 }).success).toBe(false);
    expect(serviceInput.safeParse({ ...listing, durationMinutes: 0 }).success).toBe(false);
  });

  it("validates category filters and caps pagination", () => {
    expect(catalogQuery.parse({ page: "2", category: "HOME" })).toMatchObject({
      page: 2,
      category: "HOME",
    });
    expect(catalogQuery.safeParse({ category: "unknown" }).success).toBe(false);
    expect(catalogQuery.safeParse({ page: "1001" }).success).toBe(false);
  });
});
