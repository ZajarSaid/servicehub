import { readSession } from "./auth/service";

export function bookingToken(request: Request) {
  return /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1];
}
export function bookingSession(request: Request) {
  return readSession(bookingToken(request));
}

export function bookingResponse(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
