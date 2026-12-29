CREATE TYPE "AdminAction" AS ENUM ('DEACTIVATED', 'REACTIVATED', 'APPROVED', 'REJECTED');
CREATE TABLE "AdminAudit" (
  id TEXT PRIMARY KEY,
  action "AdminAction" NOT NULL,
  "actorId" TEXT REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "targetId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  reason TEXT,
  "profileVersion" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AdminAudit_createdAt_id_idx" ON "AdminAudit" ("createdAt", id);

INSERT INTO "AdminAudit" (id, action, "actorId", "targetId", reason, "profileVersion", "createdAt")
SELECT gen_random_uuid()::text, status::text::"AdminAction", "reviewedById", "userId",
       "reviewReason", version, "reviewedAt"
FROM "ProviderProfile"
WHERE "reviewedAt" IS NOT NULL AND status IN ('APPROVED','REJECTED');
