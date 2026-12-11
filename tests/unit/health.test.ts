import { describe, expect, it } from "vitest";
import { GET } from "../../apps/web/src/app/api/v1/health/route";

describe("GET /api/v1/health", () => {
  it("returns an uncacheable, versioned health response", async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });
});
