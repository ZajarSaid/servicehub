import { after, type NextRequest, NextResponse } from "next/server";
import { authRequestSchema } from "@servicehub/shared/auth";
import {
  allowAttempt,
  consumeVerification,
  issueVerification,
  readSession,
  register,
  revokeSession,
  sessionAge,
  sessionCookie,
  signIn,
} from "@/server/auth/service";

type Context = { params: Promise<{ action: string }> };

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function credential(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  return authorization
    ? /^Bearer ([a-f0-9]{64})$/.exec(authorization)?.[1]
    : request.cookies.get(sessionCookie)?.value;
}

export async function GET(request: NextRequest, { params }: Context) {
  if ((await params).action !== "session") return reply({ message: "Page not found." }, 404);
  try {
    const user = await readSession(credential(request));
    return user ? reply({ user }) : reply({ message: "Sign in to continue." }, 401);
  } catch {
    return reply({ message: "Sign-in service is temporarily unavailable." }, 503);
  }
}

export async function POST(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const origin = request.headers.get("origin");
  const web = request.headers.get("x-servicehub-client") === "web";
  const configuredOrigin = process.env.APP_ORIGIN;
  const expectedOrigin = configuredOrigin
    ? URL.parse(configuredOrigin)?.origin
    : request.nextUrl.origin;
  if (
    (web || origin || request.cookies.has(sessionCookie)) &&
    (!origin || origin !== expectedOrigin)
  ) {
    return reply({ message: "Request origin is not allowed." }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ message: "Send a JSON request." }, 415);
  }

  try {
    if (action === "logout") {
      await revokeSession(credential(request));
      const response = reply({ ok: true });
      if (web) response.cookies.delete(sessionCookie);
      return response;
    }

    // Set this only to a header overwritten by the hosting ingress.
    const ipHeader = process.env.AUTH_CLIENT_IP_HEADER;
    const source = ipHeader ? request.headers.get(ipHeader)?.split(",")[0]?.trim() : undefined;
    if (!(await allowAttempt("source:" + (source || "local"), source ? 120 : 1000))) {
      return reply({ message: "Too many requests. Try again later." }, 429);
    }

    const raw = await request.text();
    if (raw.length > 4096) return reply({ message: "Request is too large." }, 413);
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      return reply({ message: "Send valid JSON." }, 400);
    }
    const result = authRequestSchema.safeParse({ ...(input as object), action });
    if (!result.success) return reply({ message: result.error.issues[0].message }, 400);
    const data = result.data;
    if (
      "email" in data &&
      !(await allowAttempt(action + ":" + data.email, action === "login" ? 12 : 4))
    ) {
      return reply({ message: "Too many requests. Try again later." }, 429);
    }

    if (data.action === "register") {
      await register({
        name: data.name,
        email: data.email,
        role: data.role,
        password: data.password,
      });
      after(() => issueVerification(data.email, "ACTIVATION"));
    } else if (data.action === "login") {
      const session = await signIn(data.email, data.password, web ? "web" : "mobile");
      if (!session)
        return reply(
          { message: "Check your email and password and make sure your account is activated." },
          401,
        );
      if (!web) return reply(session);
      const response = reply({ user: session.user });
      response.cookies.set(sessionCookie, session.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: sessionAge,
      });
      return response;
    } else if (data.action === "activate") {
      if (!(await consumeVerification(data.token, "ACTIVATION"))) {
        return reply(
          { message: "This activation link is invalid or expired. Request a fresh link." },
          400,
        );
      }
    } else if (data.action === "reset-password") {
      if (!(await consumeVerification(data.token, "RESET", data.password))) {
        return reply(
          { message: "This reset link is invalid or expired. Request a fresh link." },
          400,
        );
      }
    } else if ("email" in data) {
      after(() =>
        issueVerification(data.email, action === "forgot-password" ? "RESET" : "ACTIVATION"),
      );
    }

    return reply({ ok: true });
  } catch {
    return reply(
      { message: "The account service is temporarily unavailable. Please try again." },
      503,
    );
  }
}
