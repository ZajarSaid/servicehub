import { healthResponseSchema } from "@servicehub/shared";

export function GET() {
  return Response.json(healthResponseSchema.parse({ status: "ok" }), {
    headers: { "Cache-Control": "no-store" },
  });
}
