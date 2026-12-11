import { readBoundedJson } from "@/server/read-bounded-json";
import { NextResponse } from "next/server";
import { customerProfileInput, providerProfileInput } from "@servicehub/shared/profile";
import { allowAttempt, readSession } from "@/server/auth/service";
import { getDb } from "@/server/db";
import { ProfileImageError, removeProfileImage, uploadProfileImage } from "@/server/profile-images";

const editable = ["DRAFT", "REJECTED"] as const;
const providerFields = {
  businessName: true,
  location: true,
  phone: true,
  description: true,
  imageUrl: true,
  status: true,
  reviewReason: true,
} as const;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function account(request: Request) {
  const token = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  return readSession(token);
}

export async function GET(request: Request) {
  try {
    const user = await account(request);
    if (!user) return reply({ message: "Sign in again to open your profile." }, 401);
    const db = getDb();
    if (user.role === "CUSTOMER") {
      const profile = await db.customerProfile.findUnique({ where: { userId: user.id } });
      return reply({
        name: user.name,
        email: user.email,
        phone: profile?.phone ?? "",
        imageUrl: profile?.imageUrl ?? null,
      });
    }
    if (user.role === "PROVIDER") {
      const profile = await db.providerProfile.findUnique({
        where: { userId: user.id },
        select: providerFields,
      });
      return reply(
        profile ?? {
          businessName: "",
          location: "",
          phone: "",
          description: "",
          imageUrl: null,
          status: "DRAFT",
          reviewReason: null,
        },
      );
    }
    return reply({ message: "This account type has no mobile profile." }, 403);
  } catch {
    return reply({ message: "Could not load your profile. Try again." }, 503);
  }
}

export async function PATCH(request: Request) {
  let photo: Awaited<ReturnType<typeof uploadProfileImage>> | undefined;
  try {
    const user = await account(request);
    if (!user) return reply({ message: "Sign in again to edit your profile." }, 401);
    if (user.role === "ADMIN")
      return reply({ message: "This account type has no mobile profile." }, 403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return reply({ message: "Send a JSON request." }, 415);
    }

    const input = await readBoundedJson(request);
    const parsed = (
      user.role === "CUSTOMER" ? customerProfileInput : providerProfileInput
    ).safeParse(input);
    if (!parsed.success) return reply({ message: parsed.error.issues[0].message }, 400);
    const data = parsed.data;
    const db = getDb();
    if ("businessName" in data) {
      const existing = await db.providerProfile.findUnique({ where: { userId: user.id } });
      if (existing && (existing.status === "PENDING" || existing.status === "APPROVED")) {
        return reply({ message: "This application is locked while in review or approved." }, 409);
      }
    }
    if (data.image) {
      if (!(await allowAttempt("profile-photo:" + user.id, 10))) {
        return reply({ message: "Too many photo updates. Try again later." }, 429);
      }
      photo = await uploadProfileImage(data.image);
    }
    const uploaded = photo;
    const result = await db.$transaction(async (tx) => {
      // Serialize profile submissions from the same account.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
      if ("name" in data) {
        const old = await tx.customerProfile.findUnique({ where: { userId: user.id } });
        await tx.user.update({ where: { id: user.id }, data: { name: data.name } });
        const saved = await tx.customerProfile.upsert({
          where: { userId: user.id },
          create: { userId: user.id, phone: data.phone, ...uploaded },
          update: { phone: data.phone, ...uploaded },
        });
        return {
          value: {
            name: data.name,
            email: user.email,
            phone: saved.phone,
            imageUrl: saved.imageUrl,
          },
          oldImage: old?.imagePublicId,
        };
      }
      const old = await tx.providerProfile.findUnique({ where: { userId: user.id } });
      const fields = {
        businessName: data.businessName,
        location: data.location,
        phone: data.phone,
        description: data.description,
        ...uploaded,
      };
      const submission = data.submit
        ? {
            status: "PENDING" as const,
            submittedAt: new Date(),
            reviewedAt: null,
            reviewedById: null,
            reviewReason: null,
          }
        : {};
      if (old) {
        const update = await tx.providerProfile.updateMany({
          where: { userId: user.id, version: old.version, status: { in: [...editable] } },
          data: { ...fields, ...submission, version: { increment: 1 } },
        });
        if (!update.count) return null;
      } else {
        await tx.providerProfile.create({ data: { userId: user.id, ...fields, ...submission } });
      }
      const value = await tx.providerProfile.findUniqueOrThrow({
        where: { userId: user.id },
        select: providerFields,
      });
      return { value, oldImage: old?.imagePublicId };
    });
    if (!result) {
      await removeProfileImage(photo?.imagePublicId);
      return reply(
        { message: "The application changed. Refresh your profile and try again." },
        409,
      );
    }
    if (photo) await removeProfileImage(result.oldImage);
    return reply(result.value);
  } catch (error) {
    await removeProfileImage(photo?.imagePublicId);
    return reply(
      {
        message:
          error instanceof ProfileImageError
            ? error.message
            : "Could not save your profile. Try again.",
      },
      503,
    );
  }
}
