import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { hashPassword } from "../src/server/auth/crypto.ts";

const { DATABASE_URL, SERVICEHUB_ADMIN_EMAIL, SERVICEHUB_ADMIN_PASSWORD } = process.env;
const email = SERVICEHUB_ADMIN_EMAIL?.trim().toLowerCase();
if (!DATABASE_URL || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !SERVICEHUB_ADMIN_PASSWORD || SERVICEHUB_ADMIN_PASSWORD.length < 8 || SERVICEHUB_ADMIN_PASSWORD.length > 128) {
  console.error("Provide DATABASE_URL, a valid SERVICEHUB_ADMIN_EMAIL and a password of 8 to 128 characters.");
  process.exit(1);
}

const client = new Client({ connectionString: DATABASE_URL });
await client.connect();
try {
  const result = await client.query(
    'INSERT INTO "User" ("id", "email", "name", "passwordHash", "role", "emailVerifiedAt") VALUES ($1, $2, $3, $4, $5, NOW()) ON CONFLICT ("email") DO NOTHING',
    [randomUUID(), email, "ServiceHub administrator", await hashPassword(SERVICEHUB_ADMIN_PASSWORD), "ADMIN"],
  );
  if (result.rowCount) console.log("Administrator created.");
  else {
    console.error("That email is already in use. Choose a new administrator email.");
    process.exitCode = 1;
  }
} finally {
  await client.end();
}
