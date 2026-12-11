-- CreateEnum
CREATE TYPE "ServiceCategory" AS ENUM ('HOME', 'REPAIR', 'BEAUTY', 'EVENTS', 'LESSONS', 'OTHER');

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "ServiceCategory" NOT NULL,
    "priceTzs" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT,
    "imagePublicId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Service_providerId_createdAt_id_idx" ON "Service"("providerId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Service_published_category_createdAt_id_idx" ON "Service"("published", "category", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Service_published_createdAt_id_idx" ON "Service"("published", "createdAt", "id");

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderProfile"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

