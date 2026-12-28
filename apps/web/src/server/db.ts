import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalDb = globalThis as typeof globalThis & { serviceHubDb?: PrismaClient };

export function getDb(): PrismaClient {
  if (globalDb.serviceHubDb) {
    return globalDb.serviceHubDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL before opening a ServiceHub database connection.");
  }

  // Prisma's date parameters must be interpreted as UTC even on a local-time server.
  globalDb.serviceHubDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString, options: "-c timezone=UTC" }),
  });
  return globalDb.serviceHubDb;
}
