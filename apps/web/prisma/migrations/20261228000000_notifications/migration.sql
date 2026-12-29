CREATE TABLE "Notification" (
    "id" TEXT PRIMARY KEY,
    "recipientId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "bookingId" TEXT NOT NULL REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "kind" TEXT NOT NULL,
    "availableAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "queued" BOOLEAN NOT NULL DEFAULT false
);

CREATE UNIQUE INDEX "Notification_recipientId_bookingId_kind_key"
    ON "Notification"("recipientId", "bookingId", "kind");
CREATE INDEX "Notification_recipientId_availableAt_id_idx"
    ON "Notification"("recipientId", "availableAt", "id");
CREATE INDEX "Notification_queued_availableAt_idx" ON "Notification"("queued","availableAt");

CREATE TABLE "Review" (
    "bookingId" TEXT PRIMARY KEY REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "stars" INTEGER NOT NULL CHECK ("stars" BETWEEN 1 AND 5),
    "comment" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "DeviceToken" (
    "id" TEXT PRIMARY KEY,
    "token" TEXT NOT NULL UNIQUE,
    "sessionHash" TEXT NOT NULL UNIQUE REFERENCES "Session"("tokenHash") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "Delivery" (
    "id" TEXT PRIMARY KEY,
    "notificationId" TEXT NOT NULL REFERENCES "Notification"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "deviceId" TEXT REFERENCES "DeviceToken"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "ticket" TEXT,
    "state" TEXT NOT NULL DEFAULT 'pending',
    "nextAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Delivery_state_nextAt_idx" ON "Delivery"("state","nextAt");

-- Include existing appointments only if the reminder time has not passed.
INSERT INTO "Notification" ("id", "recipientId", "bookingId", "kind", "availableAt")
SELECT gen_random_uuid()::text, party.id, b.id, 'REMINDER', b."startsAt" - INTERVAL '24 hours'
FROM "Booking" b
CROSS JOIN LATERAL (VALUES (b."customerId"), (b."providerId")) AS party(id)
WHERE b.status = 'CONFIRMED' AND b."startsAt" > CURRENT_TIMESTAMP + INTERVAL '24 hours'
ON CONFLICT ("recipientId", "bookingId", "kind") DO NOTHING;
