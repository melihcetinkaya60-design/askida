-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('DONATION_USED', 'POOL_TRANSFER', 'POOL_IN', 'POOL_OUT');

-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('PAID', 'PICKED_UP', 'CANCELLED');

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "poolConsent" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pooledFromId" TEXT,
ADD COLUMN     "pooledRemainderKurus" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "remainingUnits" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "discountMinutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "discountPriceKurus" INTEGER;

-- AlterTable
ALTER TABLE "Redemption" ADD COLUMN     "donationId" TEXT;

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "totalUnits" INTEGER NOT NULL,
    "usedUnits" INTEGER NOT NULL,
    "districts" TEXT[],
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "amountKurus" INTEGER NOT NULL,
    "commissionKurus" INTEGER NOT NULL,
    "pickupCode" TEXT NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'PAID',
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pickedUpAt" TIMESTAMP(3),

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_code_key" ON "Certificate"("code");

-- CreateIndex
CREATE INDEX "Certificate_userId_issuedAt_idx" ON "Certificate"("userId", "issuedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_idempotencyKey_key" ON "Reservation"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Reservation_userId_createdAt_idx" ON "Reservation"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Reservation_businessId_createdAt_idx" ON "Reservation"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "Reservation_listingId_idx" ON "Reservation"("listingId");

-- CreateIndex
CREATE INDEX "Donation_pooledFromId_idx" ON "Donation"("pooledFromId");

-- CreateIndex
CREATE INDEX "Donation_businessId_status_remainingUnits_createdAt_idx" ON "Donation"("businessId", "status", "remainingUnits", "createdAt");

-- CreateIndex
CREATE INDEX "Redemption_donationId_idx" ON "Redemption"("donationId");

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_pooledFromId_fkey" FOREIGN KEY ("pooledFromId") REFERENCES "Donation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Redemption" ADD CONSTRAINT "Redemption_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Veri göçü: mevcut ödenmiş bağışların kalan birimi = units.
-- NOT: Bu göçten önceki kullanımlar (Redemption) bağışa bağlanmamıştı; o yüzden eski bağışlar
-- "hiç kullanılmamış" görünür ve ilk kullanımlar FIFO ile onlara yazılır. Pilot öncesi kabul edildi.
UPDATE "Donation" SET "remainingUnits" = "units" WHERE "status" = 'PAID';

-- Değişmezler (uygulama hatasında bile veritabanı korur).
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_remainingUnits_nonnegative" CHECK ("remainingUnits" >= 0);
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_pooledRemainder_nonnegative" CHECK ("pooledRemainderKurus" >= 0);
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_discountPrice_positive" CHECK ("discountPriceKurus" IS NULL OR "discountPriceKurus" > 0);
