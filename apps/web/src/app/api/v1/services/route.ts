import { readBoundedJson } from "@/server/read-bounded-json";
import { NextResponse } from "next/server";
import { catalogQuery, serviceInput } from "@servicehub/shared/catalog";
import { allowAttempt, readSession } from "@/server/auth/service";
import { getDb } from "@/server/db";
import { ProfileImageError, removeProfileImage, uploadProfileImage } from "@/server/profile-images";

const limit = 12;
const select = {
  providerId:true,
  id: true,
  title: true,
  description: true,
  category: true,
  priceTzs: true,
  durationMinutes: true,
  published: true,
  imageUrl: true,
  provider: { select: { businessName: true, location: true } },
} as const;

function reply<T>(body: T, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function session(request: Request) {
  const token = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  return readSession(token);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = catalogQuery.safeParse(Object.fromEntries(params));
  if (!parsed.success) return reply({ message: "Check your search or category filter." }, 400);
  const { page, search, category, id } = parsed.data;
  try {
    const db = getDb();
    if (params.get("mine") === "1") {
      const user = await session(request);
      if (!user) return reply({ message: "Sign in again to manage services." }, 401);
      if (user.role !== "PROVIDER") return reply({ message: "Provider access is required." }, 403);
      const profile = await db.providerProfile.findUnique({
        where: { userId: user.id },
        select: { status: true },
      });
      const approval = profile?.status ?? "DRAFT";
      const rows =
        approval === "APPROVED"
          ? await db.service.findMany({
              where: { providerId: user.id },
              select,
              take: limit + 1,
              skip: (page - 1) * limit,
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            })
          : [];
      return reply({ approval, services: rows.slice(0, limit), hasNext: rows.length > limit });
    }
    const visibility = {
      published: true,
      provider: {
        status: "APPROVED" as const,
        user: { role: "PROVIDER" as const, deactivatedAt: null, emailVerifiedAt: { not: null } },
      },
    };
    if (id) {
      const service = await db.service.findFirst({ where: { id, ...visibility }, select });
      return service
        ? reply(service)
        : reply({ message: "This service is no longer available." }, 404);
    }
    const rows = await db.service.findMany({
      where: {
        ...visibility,
        category,
        ...(search && {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { provider: { businessName: { contains: search, mode: "insensitive" } } },
          ],
        }),
      },
      select,
      take: limit + 1,
      skip: (page - 1) * limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return reply({ services: rows.slice(0, limit), hasNext: rows.length > limit });
  } catch {
    return reply({ message: "Could not load services. Try again." }, 503);
  }
}

async function save(request: Request) {
  let photo: Awaited<ReturnType<typeof uploadProfileImage>> | undefined;
  try {
    const user = await session(request);
    if (!user) return reply({ message: "Sign in again to manage services." }, 401);
    if (user.role !== "PROVIDER") return reply({ message: "Provider access is required." }, 403);
    const db = getDb();
    const profile = await db.providerProfile.findUnique({ where: { userId: user.id } });
    if (profile?.status !== "APPROVED")
      return reply(
        { message: "Your business must be approved before you can manage services." },
        403,
      );
    const id = new URL(request.url).searchParams.get("id");
    if (request.method === "PATCH" && (!id || id.length > 64))
      return reply({ message: "Choose a service to update." }, 400);
    if (request.method === "POST" && id)
      return reply({ message: "Use PATCH to update a service." }, 400);
    if (
      id &&
      !(await db.service.findFirst({ where: { id, providerId: user.id }, select: { id: true } }))
    ) {
      return reply({ message: "Service not found." }, 404);
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return reply({ message: "Send a JSON request." }, 415);
    const parsed = serviceInput.safeParse(await readBoundedJson(request));
    if (!parsed.success) return reply({ message: parsed.error.issues[0].message }, 400);
    const { image, ...data } = parsed.data;
    if (image) {
      if (!(await allowAttempt("service-photo:" + user.id, 15)))
        return reply({ message: "Too many photo uploads. Try again later." }, 429);
      photo = await uploadProfileImage(image, "services");
    }
    const changes = { ...data, ...photo };
    const saved = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
      await tx.$queryRaw`SELECT "userId" FROM "ProviderProfile" WHERE "userId" = ${user.id} FOR UPDATE`;
      const owner = await tx.providerProfile.findFirst({
        where: {
          userId: user.id,
          status: "APPROVED",
          user: { role: "PROVIDER", deactivatedAt: null, emailVerifiedAt: { not: null } },
        },
      });
      if (!owner) return null;
      const previous = id
        ? await tx.service.findFirst({ where: { id, providerId: user.id } })
        : null;
      if (id && !previous) return null;
      const service = id
        ? await tx.service.update({ where: { id, providerId: user.id }, data: changes, select })
        : await tx.service.create({ data: { ...changes, providerId: user.id }, select });
      return { service, oldImage: previous?.imagePublicId };
    });
    if (!saved) {
      await removeProfileImage(photo?.imagePublicId);
      return reply({ message: "The provider or service changed. Refresh and try again." }, 409);
    }
    if (photo) await removeProfileImage(saved.oldImage);
    return reply(saved.service, id ? 200 : 201);
  } catch (error) {
    await removeProfileImage(photo?.imagePublicId);
    return reply(
      {
        message:
          error instanceof ProfileImageError
            ? error.message
            : "Could not save the service. Try again.",
      },
      503,
    );
  }
}

export const POST = save;
export const PATCH = save;
