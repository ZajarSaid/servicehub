import "server-only";
import { getDb } from "../db";
import { digest, hashPassword, newToken, verifyPassword } from "./crypto";
import { sendAuthEmail } from "./mail";

const hour = 60 * 60 * 1000;
export const sessionAge = 7 * 24 * 60 * 60;
const publicUser = { id: true, email: true, name: true, role: true } as const;
export const sessionCookie = "servicehub_session";

export async function allowAttempt(key: string, limit: number) {
  const now = Date.now();
  const windowEnd = (Math.floor(now / hour) + 1) * hour;
  const db = getDb();
  await db.authRateLimit.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
  const bucket = await db.authRateLimit.upsert({
    where: { key: digest(key + ":" + windowEnd) },
    create: { key: digest(key + ":" + windowEnd), count: 1, expiresAt: new Date(windowEnd) },
    update: { count: { increment: 1 } },
  });
  return bucket.count <= limit;
}

export async function issueVerification(email: string, purpose: "ACTIVATION" | "RESET") {
  const db = getDb();
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.deactivatedAt || (purpose === "ACTIVATION") === Boolean(user.emailVerifiedAt))
    return;

  const token = newToken();
  const tokenHash = digest(token);
  await db.verificationToken.create({
    data: {
      userId: user.id,
      tokenHash,
      purpose,
      expiresAt: new Date(Date.now() + (purpose === "ACTIVATION" ? 24 : 1) * hour),
    },
  });
  try {
    await sendAuthEmail(email, token, purpose);
  } catch {
    await db.verificationToken.deleteMany({ where: { tokenHash } });
    // Keep the HTTP response identical for known and unknown addresses.
    console.error("ServiceHub could not send authentication mail.");
  }
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
  role: "CUSTOMER" | "PROVIDER";
}) {
  const { password, ...account } = input;
  const passwordHash = await hashPassword(password);
  await getDb().user.createMany({ data: { ...account, passwordHash }, skipDuplicates: true });
}

export async function consumeVerification(
  token: string,
  purpose: "ACTIVATION" | "RESET",
  password?: string,
) {
  const db = getDb();
  const tokenHash = digest(token);
  const record = await db.verificationToken.findUnique({ where: { tokenHash, purpose } });
  if (!record || record.expiresAt <= new Date()) return false;

  const passwordHash = password === undefined ? undefined : await hashPassword(password);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${record.userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: record.userId } });
    if (!user || user.deactivatedAt || (purpose === "ACTIVATION") === Boolean(user.emailVerifiedAt))
      return false;
    const used = await tx.verificationToken.deleteMany({
      where: { tokenHash, purpose, expiresAt: { gt: new Date() } },
    });
    if (!used.count) return false;

    await tx.user.update({
      where: { id: user.id },
      data: purpose === "ACTIVATION" ? { emailVerifiedAt: new Date() } : { passwordHash },
    });
    await tx.verificationToken.deleteMany({ where: { userId: user.id, purpose } });
    if (purpose === "RESET") await tx.session.deleteMany({ where: { userId: user.id } });
    return true;
  });
}

export async function signIn(email: string, password: string, client: "web" | "mobile") {
  const db = getDb();
  const user = await db.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid || !user.emailVerifiedAt || user.deactivatedAt) return null;

  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
    const current = await tx.user.findUnique({
      where: {
        id: user.id,
        passwordHash: user.passwordHash,
        deactivatedAt: null,
        emailVerifiedAt: { not: null },
      },
      select: publicUser,
    });
    if (!current || (current.role === "ADMIN") !== (client === "web")) return null;

    const token = newToken();
    await tx.session.create({
      data: {
        tokenHash: digest(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + sessionAge * 1000),
      },
    });
    return { token, user: current };
  });
}

export async function readSession(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await getDb().session.findFirst({
    where: {
      tokenHash: digest(token),
      expiresAt: { gt: new Date() },
      user: { deactivatedAt: null, emailVerifiedAt: { not: null } },
    },
    select: { user: { select: publicUser } },
  });
  return session?.user ?? null;
}

export async function revokeSession(token?: string) {
  if (token) await getDb().session.deleteMany({ where: { tokenHash: digest(token) } });
}
